import { gallery } from './gallery';
import { projects } from './projects';
import { behanceProjects, ppsuCreatives } from './social';

/**
 * THE CREATIVE CANVAS — one entry per piece of real artwork (no duplicates).
 * It merges the former "Visual design" gallery and "Social media creatives" sections:
 *  – brand artwork from the case studies  → opens a lightbox, with a link back to the project
 *  – P P Savani University social creatives → opens a lightbox
 *  – Behance projects → the lead piece opens the Behance project; the project's other pieces open in the lightbox
 *  – Red Door Club → opens its case study
 * Thumbnails live in public/images/canvas/ (same artwork, resized for the canvas); full-size files are unchanged.
 */
export type CanvasLink = { kind: 'project'; to: string; label: string } | { kind: 'external'; href: string; label: string };
export type CanvasItem = {
  id: string; title: string; category: string;
  src: string; thumb: string; w: number; h: number; alt: string;
  size: 'm' | 'l'; link?: CanvasLink;
  /** true → opens the large preview; false → follows `link`. */
  lightbox: boolean;
};

const thumb = (src: string) => `images/canvas/${src.replace(/^images\//, '').replace(/\//g, '__')}`;
const BIG_PPSU = new Set(['phase-3-closing-soon', 'navo-aarambh']);

const rdc = projects.find((p) => p.slug === 'red-door-club')!;
const rdcItem: CanvasItem = { id: 'red-door-club', title: rdc.title, category: 'Brand identity · case study', src: rdc.cover.src, thumb: thumb(rdc.cover.src), w: rdc.cover.w, h: rdc.cover.h, alt: rdc.cover.alt, size: 'l', link: { kind: 'project', to: `/work/${rdc.slug}`, label: 'View case study' }, lightbox: false };

const brand: CanvasItem[] = gallery.map((g) => ({
  id: g.id, title: g.title, category: g.project, src: g.src, thumb: thumb(g.src), w: g.w, h: g.h, alt: g.alt,
  size: g.id === 'g1' ? 'l' : 'm', link: { kind: 'project', to: `/work/${g.slug}`, label: 'View project' }, lightbox: true,
}));

const social: CanvasItem[] = ppsuCreatives.map((c) => {
  const key = c.src.split('/').pop()!.replace('.webp', '');
  return { id: `ppsu-${key}`, title: c.alt.split(' — ')[0], category: 'P P Savani University', src: c.src, thumb: thumb(c.src), w: c.w, h: c.h, alt: c.alt, size: BIG_PPSU.has(key) ? 'l' : 'm', lightbox: true };
});

const leads: CanvasItem[] = [];
const more: CanvasItem[] = [];
for (const p of behanceProjects) {
  p.images.forEach((im, i) => {
    const base = { id: `bh-${p.id}-${i + 1}`, title: p.title, category: 'Behance', src: im.src, thumb: thumb(im.src), w: im.w, h: im.h, alt: im.alt, link: { kind: 'external', href: p.url, label: 'View on Behance' } as CanvasLink };
    if (i === 0) leads.push({ ...base, size: 'l', lightbox: false }); else more.push({ ...base, size: 'm', lightbox: true });
  });
}

/** Interleave the groups so every part of the canvas mixes branding, posters and posts; showcase pieces are spread out. */
function interleave(): CanvasItem[] {
  const seq: CanvasItem[] = [];
  const n = Math.max(social.length, brand.length, more.length);
  for (let i = 0; i < n; i++) for (const g of [social, brand, more]) if (g[i]) seq.push(g[i]);
  [[0, rdcItem], [5, leads[0]], [14, leads[1]], [23, leads[2]]].forEach(([at, it]) => seq.splice(at as number, 0, it as CanvasItem));
  return seq;
}
export const canvasItems: CanvasItem[] = interleave();
export const lightboxItems = canvasItems.filter((c) => c.lightbox);
