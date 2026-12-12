import type { CanvasItem } from '../data/canvas';

/** Deterministic, irregular editorial layout for the canvas (logical px at scale 1). */
export type Placed = { x: number; y: number; w: number; h: number; imgW: number; imgH: number; rot: number };
export const FRAME = 24;            // padding + border around the artwork
export const CAPTION = 58;

function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function cardSize(it: Pick<CanvasItem, 'w' | 'h' | 'size'>) {
  const ar = it.w / it.h, big = it.size === 'l';
  const w = ar > 1.25 ? (big ? 470 : 360) : ar < 0.9 ? (big ? 330 : 250) : (big ? 320 : 240);
  const imgW = w - FRAME, imgH = imgW / ar;
  return { w, h: imgH + FRAME + CAPTION, imgW, imgH };
}

export function layoutCanvas(items: CanvasItem[]): { cards: Placed[]; width: number; height: number } {
  const r = rng(20260);
  const sizes = items.map(cardSize);
  const colW = 360, gapX = 30;
  const area = sizes.reduce((a, s) => a + (s.w + 40) * (s.h + 40), 0);
  const ncol = Math.max(5, Math.round(Math.sqrt(area * 1.75) / (colW + gapX)));
  const heads = Array.from({ length: ncol }, (_, c) => 40 + ((c * 97) % 5) * 52 + r() * 40);   // staggered column starts
  const cards: Placed[] = [];
  items.forEach((_, i) => {
    let c = 0; for (let k = 1; k < ncol; k++) if (heads[k] < heads[c]) c = k;
    const s = sizes[i], slack = colW - s.w;
    const x = c * (colW + gapX) + 60 + (slack > 0 ? r() * slack : r() * 30 - 15);
    const y = heads[c];
    cards.push({ x, y, ...s, rot: +((r() - 0.5) * 3.2).toFixed(2) });
    heads[c] += s.h + 34 + r() * 40;
  });
  return { cards, width: ncol * (colW + gapX) + 140, height: Math.max(...heads) + 60 };
}
