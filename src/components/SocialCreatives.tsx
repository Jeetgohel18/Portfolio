import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { behanceProjects, ppsuCreatives, type SocialImg } from '../data/social';
import { asset } from '../lib/assets';
import { Img } from './Art';
import { Lightbox, PreviewImage } from './Lightbox';
import { Reveal } from './Reveal';
import { SectionTitle } from './SectionTitle';

type Group = { id: string; caption: string; items: SocialImg[]; link?: { href: string; label: string } };
const GROUPS: Group[] = [
  { id: 'ppsu', caption: 'P P Savani University — social creatives', items: ppsuCreatives },
  ...behanceProjects.map((p) => ({ id: p.id, caption: p.title, items: p.images, link: { href: p.url, label: 'View on Behance' } })),
];

/** 4 / 3 / 2 columns depending on the viewport (staggered editorial columns). */
function useCols() {
  const get = () => (window.innerWidth >= 1100 ? 4 : window.innerWidth >= 700 ? 3 : 2);
  const [n, setN] = useState(get);
  useEffect(() => { const f = () => setN(get()); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  return n;
}

export function SocialCreatives() {
  const [open, setOpen] = useState<{ g: string; i: number } | null>(null);
  const cols = useCols();
  const group = open ? GROUPS.find((g) => g.id === open.g)! : null;
  const cur = group && open ? group.items[open.i] : null;
  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((d: number) => setOpen((o) => { if (!o) return o; const n = GROUPS.find((g) => g.id === o.g)!.items.length; return { ...o, i: (o.i + d + n) % n }; }), []);

  useEffect(() => {                     // warm the neighbours so prev/next feels instant
    if (!group || !open) return;
    [group.items[(open.i + 1) % group.items.length], group.items[(open.i - 1 + group.items.length) % group.items.length]].forEach((n) => { if (n) new Image().src = asset(n.src); });
  }, [group, open]);

  const columns = useMemo(() => {
    const c: { img: SocialImg; i: number }[][] = Array.from({ length: cols }, () => []);
    ppsuCreatives.forEach((img, i) => c[i % cols].push({ img, i }));
    return c;
  }, [cols]);

  return (
    <section id="social" className="section stack-top social">
      <div className="wrap">
        <Reveal className="sec-head">
          <p className="eyebrow">04 — Social media creatives</p>
          <SectionTitle text="Social media *creatives*" />
          <p className="sec-note">Posters and post designs made for social channels. Select any piece to view it larger — the Behance projects open in a new tab.</p>
        </Reveal>

        <div className="soc-label"><b>P P Savani University</b><span>Social creatives · {ppsuCreatives.length} pieces</span></div>
        <div className="soc-cols" style={{ '--cols': cols } as React.CSSProperties}>
          {columns.map((col, ci) => (
            <div key={ci} className="soc-col" style={{ '--off': `${(ci % 2) * 7}%` } as React.CSSProperties}>
              {col.map(({ img, i }) => (
                <button key={img.src} type="button" className="soc-tile" data-cursor="Open" style={{ aspectRatio: `${img.w} / ${img.h}` }} onClick={() => setOpen({ g: 'ppsu', i })} aria-label={`Open: ${img.alt}`}>
                  <Img src={img.src} alt={img.alt} className="cover-img" width={img.w} height={img.h} />
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="soc-label soc-label-bh"><b>More on Behance</b><span>Three projects · opens in a new tab</span></div>
        <div className="bh-list">
          {behanceProjects.map((p, pi) => (
            <Reveal key={p.id} className={`bh-row bh-${pi % 3}`}>
              <div className="bh-head">
                <span className="bh-no" aria-hidden="true">{String(pi + 1).padStart(2, '0')}</span>
                <h3>{p.title}</h3>
                <ul className="bh-tags" aria-label="Creative fields">{p.fields.map((f) => <li key={f}>{f}</li>)}</ul>
                <a className="btn-solid bh-link" href={p.url} target="_blank" rel="noopener noreferrer" aria-label={`${p.title} on Behance (opens in a new tab)`}>View on Behance <ArrowUpRight aria-hidden="true" /></a>
              </div>
              <ul className="bh-strip" aria-label={`${p.title} preview`}>
                {p.images.map((img, i) => (
                  <li key={img.src}>
                    <button type="button" className="bh-tile" data-cursor="Open" style={{ aspectRatio: `${img.w} / ${img.h}` }} onClick={() => setOpen({ g: p.id, i })} aria-label={`Open: ${img.alt}`}>
                      <Img src={img.src} alt={img.alt} className="cover-img" width={img.w} height={img.h} />
                    </button>
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>

      <Lightbox open={!!cur} onClose={close} onPrev={group && group.items.length > 1 ? () => step(-1) : undefined} onNext={group && group.items.length > 1 ? () => step(1) : undefined}
        title={cur?.alt ?? ''} caption={group?.caption ?? ''}
        counter={cur && group && open ? `${String(open.i + 1).padStart(2, '0')} / ${String(group.items.length).padStart(2, '0')}` : undefined}
        action={group?.link && <a className="lb-link" href={group.link.href} target="_blank" rel="noopener noreferrer">{group.link.label} <ArrowUpRight size={16} aria-hidden="true" /></a>}>
        {cur && <PreviewImage key={cur.src} src={cur.src} alt={cur.alt} />}
      </Lightbox>
    </section>
  );
}
