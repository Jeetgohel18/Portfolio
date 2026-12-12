/**
 * Social media creatives. Everything here comes from supplied sources only:
 *  – the P P Savani University creatives (PDF + image files) — alt text uses the wording visible on each poster;
 *  – three Behance projects (title, link and creative fields as shown on Behance; images are the project's own).
 */
export type SocialImg = { src: string; w: number; h: number; alt: string };
const ppsu = (name: string, w: number, h: number, alt: string): SocialImg => ({ src: `images/social/ppsu/${name}.webp`, w, h, alt });
const bh = (dir: string, n: number, w: number, h: number, alt: string): SocialImg => ({ src: `images/social/behance/${dir}/0${n}.webp`, w, h, alt });

/** P P Savani University social creatives, ordered for visual rhythm (colour / light / dark alternating). */
export const ppsuCreatives: SocialImg[] = [
  ppsu('phase-3-closing-soon', 1080, 1350, 'Phase 3 closing soon — admissions last date 10 July 2026'),
  ppsu('convocation-international-students', 1600, 2000, 'Convocation for International Students 2026 — chief guest announcement'),
  ppsu('krishna-janmashtami', 1600, 2000, 'Krishna Janmashtami greeting — child Krishna on a swing'),
  ppsu('navo-aarambh', 1600, 2000, 'Navo Aarambh reporting session, academic year 2026–27'),
  ppsu('world-first-aid-day', 1600, 2000, 'World First Aid Day, 12 September — first-aid kit and stethoscope'),
  ppsu('admissions-extended', 1080, 1350, 'Admissions extended till 31st July 2026 — “Your opportunity just got bigger”'),
  ppsu('grandparents-day', 1600, 2000, 'Happy Grandparents Day — a grandfather and two children on a hill'),
  ppsu('linkedin-learning-session', 1080, 1350, 'LinkedIn Learning session on 4 August 2026, online via Zoom'),
  ppsu('ganesh-chaturthi', 1600, 2000, 'Ganesh Chaturthi greeting — blue Ganesha'),
  ppsu('devops-expert-talk', 1080, 1350, 'Expert talk on DevOps and Agile Foundation, 8 August 2026'),
  ppsu('engineers-day', 1600, 2000, 'Happy Engineer’s Day — engineers blended with construction and technology'),
  ppsu('teachers-day-campus', 1600, 2000, 'Happy Teachers’ Day — students walking towards the campus gate'),
  ppsu('teachers-day-path', 1600, 2000, 'Happy Teachers’ Day — chalk path with teacher silhouettes'),
];

export type BehanceProject = { id: string; title: string; url: string; fields: string[]; images: SocialImg[] };
export const behanceProjects: BehanceProject[] = [
  { id: 'sports', title: 'Sports Poster Design', url: 'https://www.behance.net/gallery/230616953/Sports-Poster-Design', fields: ['Graphic Design', 'UI/UX', 'Branding', 'Figma', 'Adobe Photoshop'], images: [
    bh('sports', 1, 1400, 1750, 'Sports poster — Neymar, number 10, Paris Saint-Germain'),
    bh('sports', 2, 1400, 1750, 'Sports poster — India vs England, Battle of Titans'),
    bh('sports', 3, 1400, 1750, 'Sports poster — Jasprit Bumrah, “GOAT”'),
    bh('sports', 4, 1400, 1750, 'Sports poster — LeBron James, Lakers'),
    bh('sports', 5, 1080, 1350, 'Sports poster — Virat Kohli, “King”'),
    bh('sports', 6, 1080, 1350, 'Sports poster — Lionel Messi, Argentina, number 10'),
    bh('sports', 7, 1080, 1350, 'Sports poster — Rohit Sharma, number 45'),
    bh('sports', 8, 1080, 1350, 'Sports poster — Jude Bellingham, Real Madrid'),
    bh('sports', 9, 1080, 1350, 'Sports poster — Virat Kohli, “Run-Machine”'),
  ] },
  { id: 'movie', title: 'Movie Posters', url: 'https://www.behance.net/gallery/227646411/MOVIE_POSTERS', fields: ['Graphic Design', 'UI/UX', 'Branding'], images: [
    bh('movie', 1, 1400, 1741, 'Movie poster — Broken'),
    bh('movie', 2, 1400, 2488, 'Movie poster — King'),
    bh('movie', 3, 1400, 1741, 'Movie poster — Hulk vs Kong, an ultimate fight'),
    bh('movie', 4, 1400, 1741, 'Movie poster — Red Forest'),
    bh('movie', 5, 1400, 1741, 'Movie poster — The Kong'),
  ] },
  { id: 'social', title: 'Social Media Post Designs', url: 'https://www.behance.net/gallery/210622243/Social-Media-Post-Designs', fields: ['Graphic Design', 'Branding', 'UI/UX', 'Figma'], images: [
    bh('social', 1, 1400, 1400, 'Social post — Porsche 911, Rentalhub car dealer'),
    bh('social', 2, 1400, 1400, 'Social post — Hanuman'),
    bh('social', 3, 1400, 1400, 'Social post — “We craft your designs”, enrol now'),
    bh('social', 4, 1400, 1400, 'Social post — Nike new arrival sneakers'),
    bh('social', 5, 1400, 1400, 'Social post — Airpods Pro 2, 50 hrs playback'),
  ] },
];
