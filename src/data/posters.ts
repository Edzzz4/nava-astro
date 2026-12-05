/* ─────────────────────────────────────────────────────────────
   Nava posters shown on /<lang>/poster/.
   Web images (800 × 1200 WebP) live in public/posters/<file>.webp.
   The print originals stay out of this repo (it is public): they are
   in nava-libri/poster/originali/.
   ───────────────────────────────────────────────────────────── */

import type { Lang } from '../i18n';

export interface Poster {
  /** Base name of public/posters/<file>.webp */
  file: string;
  title: Record<Lang, string>;
}

export const POSTERS: Poster[] = [
  { file: '01_costruttivista', title: { it: 'Costruttivista', en: 'Constructivist' } },
  { file: '02_tramonto', title: { it: 'Tramonto', en: 'Sunset' } },
  { file: '03_salvia', title: { it: 'Salvia', en: 'Sage' } },
  { file: '04_raggi', title: { it: 'Raggi', en: 'Rays' } },
  { file: '05_finestre-terra', title: { it: 'Finestre, terra', en: 'Windows, earth' } },
  { file: '06_alba-marina', title: { it: 'Alba marina', en: 'Sea dawn' } },
  { file: '07_arco-blu', title: { it: 'Arco blu', en: 'Blue arch' } },
  { file: '08_pastelli', title: { it: 'Pastelli', en: 'Pastels' } },
  { file: '09_arcobaleno', title: { it: 'Arcobaleno', en: 'Rainbow' } },
  { file: '10_finestre-verdi', title: { it: 'Finestre, verde', en: 'Windows, green' } },
  { file: '11_archi', title: { it: 'Archi', en: 'Arches' } },
  { file: '12_progetto', title: { it: 'Progetto', en: 'Blueprint' } },
  { file: '13_brutalista', title: { it: 'Brutalista', en: 'Brutalist' } },
  { file: '14_ziggurat', title: { it: 'Ziggurat', en: 'Ziggurat' } },
  { file: '15_facciata', title: { it: 'Facciata', en: 'Glass facade' } },
];
