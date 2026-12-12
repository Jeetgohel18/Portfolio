import type { CanvasItem } from '../data/canvas';

/** Canvas layout (logical px at scale 1). */
export type Placed = { x: number; y: number; w: number; h: number; imgW: number; imgH: number; rot: number };
export const FRAME = 24;            // padding + border around the artwork
export const CAPTION = 58;

export const CARD_W = 300;
export const GAP = 28;           // even gap between cards, both axes
const PAD = 60;                  // breathing room around the grid
const ART_RATIO = 4 / 5;         // every artwork cell is the same size; art is fitted inside, never cropped

export function cardSize(_it?: Pick<CanvasItem, 'w' | 'h' | 'size'>) {
  const imgW = CARD_W - FRAME, imgH = imgW / ART_RATIO;
  return { w: CARD_W, h: imgH + FRAME + CAPTION, imgW, imgH };
}

/** Perfect, evenly spaced grid (every cell identical). */
export function layoutCanvas(items: CanvasItem[]): { cards: Placed[]; width: number; height: number } {
  const n = items.length;
  const ncol = Math.max(1, Math.ceil(Math.sqrt(n * 1.8)));
  const nrow = Math.ceil(n / ncol);
  const s = cardSize();
  const cards: Placed[] = items.map((_, i) => ({ x: PAD + (i % ncol) * (s.w + GAP), y: PAD + Math.floor(i / ncol) * (s.h + GAP), ...s, rot: 0 }));
  return { cards, width: PAD * 2 + ncol * s.w + (ncol - 1) * GAP, height: PAD * 2 + nrow * s.h + (nrow - 1) * GAP };
}
