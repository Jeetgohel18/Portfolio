import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as RKE, MouseEvent as RME, PointerEvent as RPE } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Crosshair, X } from 'lucide-react';
import { canvasItems, lightboxItems } from '../data/canvas';
import type { CanvasItem } from '../data/canvas';
import { layoutCanvas } from '../lib/canvasLayout';
import { asset } from '../lib/assets';
import { Lightbox, PreviewImage } from './Lightbox';
import { Reveal } from './Reveal';
import { SectionTitle } from './SectionTitle';

const FRAMES = ['#ffd75e', '#bfe6cf', '#fffaf1', '#ff8a6a', '#cdbdff', '#ffb3c7'];
const MARGIN = 90;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const Card = memo(function Card({ it, p, i, onOpen }: { it: CanvasItem; p: ReturnType<typeof layoutCanvas>['cards'][number]; i: number; onOpen: (it: CanvasItem) => void }) {
  const style = { left: p.x, top: p.y, width: p.w, '--rot': `${p.rot}deg`, '--fr': FRAMES[i % FRAMES.length], zIndex: it.size === 'l' ? 2 : 1 } as CSSProperties;
  const inner = (
    <>
      <span className="cv-art" style={{ aspectRatio: `${it.w} / ${it.h}` }}>
        <img src={asset(it.thumb)} alt={it.alt} width={Math.round(p.imgW)} height={Math.round(p.imgH)} loading="lazy" decoding="async" draggable={false} />
      </span>
      <span className="cv-cap"><b>{it.title}</b><i>{it.category}</i>{it.link && !it.lightbox && <ArrowUpRight className="cv-go" aria-hidden="true" />}</span>
    </>
  );
  if (!it.lightbox && it.link?.kind === 'project') return <Link to={it.link.to} className="cv-card" style={style} data-card={it.id} draggable={false} aria-label={`${it.title} — ${it.link.label}`}>{inner}</Link>;
  if (!it.lightbox && it.link?.kind === 'external') return <a href={it.link.href} target="_blank" rel="noopener noreferrer" className="cv-card" style={style} data-card={it.id} draggable={false} aria-label={`${it.title} on Behance (opens in a new tab)`}>{inner}</a>;
  return <button type="button" className="cv-card" style={style} data-card={it.id} onClick={() => onOpen(it)} aria-label={`Open: ${it.alt}`}>{inner}</button>;
});

export function CreativeCanvas() {
  const layout = useMemo(() => layoutCanvas(canvasItems), []);
  const view = useRef<HTMLDivElement>(null), world = useRef<HTMLDivElement>(null);
  const st = useRef({ x: 0, y: 0, vx: 0, vy: 0, s: 1, vw: 0, vh: 0, drag: false, moved: false, raf: 0, last: 0, target: null as null | { x: number; y: number }, reduced: false });
  const [coarse, setCoarse] = useState(false);
  const [explore, setExplore] = useState(true);
  const [hint, setHint] = useState(true);
  const [open, setOpen] = useState<number | null>(null);
  const exploreRef = useRef(true); exploreRef.current = explore;

  /* ------------------------------ pan engine (no React renders while moving) ------------------------------ */
  const bounds = useCallback(() => {
    const s = st.current, W = layout.width * s.s, H = layout.height * s.s;
    const minX = Math.min(MARGIN, s.vw - W - MARGIN), maxX = MARGIN, minY = Math.min(MARGIN, s.vh - H - MARGIN), maxY = MARGIN;
    return { minX: W + 2 * MARGIN < s.vw ? (s.vw - W) / 2 : minX, maxX: W + 2 * MARGIN < s.vw ? (s.vw - W) / 2 : maxX, minY: H + 2 * MARGIN < s.vh ? (s.vh - H) / 2 : minY, maxY: H + 2 * MARGIN < s.vh ? (s.vh - H) / 2 : maxY };
  }, [layout]);
  const apply = useCallback(() => { const s = st.current; if (world.current) world.current.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) scale(${s.s})`; }, []);
  const tick = useCallback((t: number) => {
    const s = st.current, dt = Math.min(0.05, (t - (s.last || t)) / 1000) || 0.016; s.last = t;
    const b = bounds();
    if (s.target) {                                         // joystick / keyboard glide
      s.x += (s.target.x - s.x) * Math.min(1, dt * 9); s.y += (s.target.y - s.y) * Math.min(1, dt * 9);
      if (Math.abs(s.target.x - s.x) < 0.4 && Math.abs(s.target.y - s.y) < 0.4) { s.x = s.target.x; s.y = s.target.y; s.target = null; }
    } else if (!s.drag) {                                   // inertia + soft boundary
      const f = Math.exp(-dt * 4.4); s.vx *= f; s.vy *= f; s.x += s.vx * dt; s.y += s.vy * dt;
      const cx = clamp(s.x, b.minX, b.maxX), cy = clamp(s.y, b.minY, b.maxY);
      if (cx !== s.x) { s.x += (cx - s.x) * Math.min(1, dt * 10); s.vx *= 0.8; }
      if (cy !== s.y) { s.y += (cy - s.y) * Math.min(1, dt * 10); s.vy *= 0.8; }
    }
    apply();
    const moving = s.drag || s.target || Math.abs(s.vx) > 6 || Math.abs(s.vy) > 6 || Math.abs(s.x - clamp(s.x, b.minX, b.maxX)) > 0.5 || Math.abs(s.y - clamp(s.y, b.minY, b.maxY)) > 0.5;
    if (moving) s.raf = requestAnimationFrame(tick); else { s.raf = 0; s.last = 0; }
  }, [apply, bounds]);
  const wake = useCallback(() => { const s = st.current; if (!s.raf) { s.last = 0; s.raf = requestAnimationFrame(tick); } }, [tick]);

  const recenter = useCallback((instant = false) => {
    const s = st.current, b = bounds(), tx = clamp((s.vw - layout.width * s.s) / 2, b.minX, b.maxX), ty = clamp(s.vh * 0.04 - 20, b.minY, b.maxY);
    s.vx = s.vy = 0;
    if (instant || s.reduced) { s.x = tx; s.y = ty; apply(); } else { s.target = { x: tx, y: ty }; wake(); }
  }, [apply, bounds, layout.width, wake]);
  const panBy = useCallback((dx: number, dy: number) => {
    const s = st.current, b = bounds(), base = s.target ?? { x: s.x, y: s.y };
    const t = { x: clamp(base.x + dx, b.minX, b.maxX), y: clamp(base.y + dy, b.minY, b.maxY) };
    s.vx = s.vy = 0; if (s.reduced) { s.x = t.x; s.y = t.y; apply(); } else { s.target = t; wake(); }
    setHint(false);
  }, [apply, bounds, wake]);

  useEffect(() => {
    const el = view.current; if (!el) return;
    const s = st.current;
    s.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mq = window.matchMedia('(pointer: coarse)'); setCoarse(mq.matches); setExplore(!mq.matches);
    const onMq = () => { setCoarse(mq.matches); setExplore(!mq.matches); }; mq.addEventListener('change', onMq);
    let first = true;
    const measure = () => {
      const r = el.getBoundingClientRect(); s.vw = r.width; s.vh = r.height; s.s = clamp(r.width / 1500, 0.74, 1);
      if (first) { first = false; recenter(true); } else { const b = bounds(); s.x = clamp(s.x, b.minX, b.maxX); s.y = clamp(s.y, b.minY, b.maxY); apply(); }
    };
    measure(); const ro = new ResizeObserver(measure); ro.observe(el);
    return () => { ro.disconnect(); mq.removeEventListener('change', onMq); cancelAnimationFrame(s.raf); };
  }, [apply, bounds, recenter]);

  /* ------------------------------ pointer drag ------------------------------ */
  const down = useRef<{ id: number; x: number; y: number; sx: number; sy: number; hist: { x: number; y: number; t: number }[] } | null>(null);
  const onDown = (e: RPE<HTMLDivElement>) => {
    if (!exploreRef.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if ((e.target as Element).closest('.cv-joy, .cv-pill')) return;
    const s = st.current; s.drag = false; s.moved = false; s.vx = s.vy = 0; s.target = null;
    down.current = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: s.x, sy: s.y, hist: [{ x: e.clientX, y: e.clientY, t: performance.now() }] };
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
  };
  const onMove = useCallback((e: PointerEvent) => {
    const d = down.current, s = st.current; if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!s.moved) { if (Math.hypot(dx, dy) < 6) return; s.moved = true; s.drag = true; view.current?.classList.add('is-grabbing'); setHint(false); }
    const b = bounds(); let nx = d.sx + dx, ny = d.sy + dy;
    if (nx > b.maxX) nx = b.maxX + (nx - b.maxX) * 0.35; else if (nx < b.minX) nx = b.minX + (nx - b.minX) * 0.35;
    if (ny > b.maxY) ny = b.maxY + (ny - b.maxY) * 0.35; else if (ny < b.minY) ny = b.minY + (ny - b.minY) * 0.35;
    s.x = nx; s.y = ny; d.hist.push({ x: e.clientX, y: e.clientY, t: performance.now() }); if (d.hist.length > 6) d.hist.shift();
    apply();
  }, [apply, bounds]);
  const onUp = useCallback((e: PointerEvent) => {
    const d = down.current, s = st.current; if (!d || e.pointerId !== d.id) return;
    window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
    view.current?.classList.remove('is-grabbing'); down.current = null;
    if (s.moved) {
      const h = d.hist, a = h[0], z = h[h.length - 1], dtm = Math.max(16, z.t - a.t);
      const fresh = performance.now() - z.t < 90;
      s.vx = fresh && !s.reduced ? ((z.x - a.x) / dtm) * 1000 : 0; s.vy = fresh && !s.reduced ? ((z.y - a.y) / dtm) * 1000 : 0;
      s.drag = false; wake(); window.setTimeout(() => { s.moved = false; }, 0);
    }
  }, [onMove, wake]);
  useEffect(() => () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); }, [onMove, onUp]);

  /** A drag must never count as a click on a card. */
  const swallowClick = (e: RME<HTMLDivElement>) => { if (st.current.moved) { e.preventDefault(); e.stopPropagation(); } };

  /* ------------------------------ keyboard + focus ------------------------------ */
  const onKey = (e: RKE<HTMLDivElement>) => {
    const k = { ArrowLeft: [260, 0], ArrowRight: [-260, 0], ArrowUp: [0, 220], ArrowDown: [0, -220] }[e.key as 'ArrowLeft'];
    if (k && (e.target as Element) === view.current) { e.preventDefault(); panBy(k[0], k[1]); }
    else if (e.key === 'Home' && (e.target as Element) === view.current) { e.preventDefault(); recenter(); }
  };
  const onFocus = (e: React.FocusEvent<HTMLDivElement>) => {   // keep a focused card in view
    const c = (e.target as Element).closest<HTMLElement>('[data-card]'); if (!c || !view.current) return;
    const s = st.current, vr = view.current.getBoundingClientRect(), cr = c.getBoundingClientRect();
    let dx = 0, dy = 0; const pad = 40;
    if (cr.left < vr.left + pad) dx = vr.left + pad - cr.left; else if (cr.right > vr.right - pad) dx = vr.right - pad - cr.right;
    if (cr.top < vr.top + pad) dy = vr.top + pad - cr.top; else if (cr.bottom > vr.bottom - pad) dy = vr.bottom - pad - cr.bottom;
    if (dx || dy) { s.vx = s.vy = 0; const b = bounds(); s.x = clamp(s.x + dx, b.minX, b.maxX); s.y = clamp(s.y + dy, b.minY, b.maxY); apply(); }
  };

  /* ------------------------------ preview ------------------------------ */
  const idxOf = useMemo(() => new Map(lightboxItems.map((c, i) => [c.id, i])), []);
  const openItem = useCallback((it: CanvasItem) => setOpen(idxOf.get(it.id) ?? null), [idxOf]);
  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + lightboxItems.length) % lightboxItems.length)), []);
  const cur = open !== null ? lightboxItems[open] : null;
  useEffect(() => {
    if (open === null) return;
    [lightboxItems[(open + 1) % lightboxItems.length], lightboxItems[(open - 1 + lightboxItems.length) % lightboxItems.length]].forEach((n) => { if (n) new Image().src = asset(n.src); });
  }, [open]);

  return (
    <section id="canvas" className="section stack-top canvas-sec" aria-labelledby="canvas-h">
      <div className="wrap">
        <Reveal className="sec-head cv-head">
          <div><p className="eyebrow">03 — The Creative Canvas</p><SectionTitle text="The Creative *Canvas*" /></div>
          <p className="sec-note" id="canvas-h">A collection of visual experiments, brand worlds and creative work.</p>
        </Reveal>
        <a className="cv-skip" href="#about-teaser">Skip the creative canvas</a>
      </div>

      <div ref={view} className={`cv-view ${explore ? 'is-explore' : ''}`} onPointerDown={onDown} onClickCapture={swallowClick} onKeyDown={onKey} onFocusCapture={onFocus} onDragStart={(e) => e.preventDefault()}
        tabIndex={0} role="region" aria-label="Creative canvas. Drag to pan, or use the arrow keys. Tab moves between the pieces.">
        <div ref={world} className="cv-world" style={{ width: layout.width, height: layout.height }}>
          {canvasItems.map((it, i) => <Card key={it.id} it={it} p={layout.cards[i]} i={i} onOpen={openItem} />)}
        </div>

        {hint && explore && <p className="cv-hint" aria-hidden="true">Drag to explore ↗</p>}

        {coarse && !explore && <button type="button" className="cv-pill cv-start" onClick={() => { setExplore(true); setHint(true); }}>Tap to explore the canvas</button>}
        {coarse && explore && <button type="button" className="cv-pill cv-done" onClick={() => setExplore(false)}><X size={15} aria-hidden="true" /> Done — back to scrolling</button>}

        <div className="cv-joy" role="group" aria-label="Pan the canvas">
          <button type="button" className="u" onClick={() => panBy(0, 240)} aria-label="Pan up"><ChevronUp size={16} /></button>
          <button type="button" className="l" onClick={() => panBy(280, 0)} aria-label="Pan left"><ChevronLeft size={16} /></button>
          <button type="button" className="c" onClick={() => recenter()} aria-label="Recentre the canvas"><Crosshair size={16} /></button>
          <button type="button" className="r" onClick={() => panBy(-280, 0)} aria-label="Pan right"><ChevronRight size={16} /></button>
          <button type="button" className="d" onClick={() => panBy(0, -240)} aria-label="Pan down"><ChevronDown size={16} /></button>
        </div>
      </div>

      <Lightbox open={!!cur} onClose={close} onPrev={lightboxItems.length > 1 ? () => step(-1) : undefined} onNext={lightboxItems.length > 1 ? () => step(1) : undefined}
        title={cur?.title ?? ''} caption={cur ? `${cur.title} · ${cur.category}` : ''} counter={cur && open !== null ? `${String(open + 1).padStart(2, '0')} / ${String(lightboxItems.length).padStart(2, '0')}` : undefined}
        action={cur?.link && (cur.link.kind === 'project'
          ? <Link to={cur.link.to} className="lb-link" onClick={close}>{cur.link.label} <ArrowUpRight size={16} aria-hidden="true" /></Link>
          : <a className="lb-link" href={cur.link.href} target="_blank" rel="noopener noreferrer">{cur.link.label} <ArrowUpRight size={16} aria-hidden="true" /></a>)}>
        {cur && <PreviewImage key={cur.id} src={cur.src} alt={cur.alt} />}
      </Lightbox>
    </section>
  );
}
