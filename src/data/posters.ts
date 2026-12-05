/* ─────────────────────────────────────────────────────────────
   Nava posters: digital high-resolution downloads, sold one by one
   or as collections. Shown on /<lang>/poster/ and /<lang>/poster/<id>/.

   Web images (800 × 1200 WebP) live in public/posters/<file>.webp.
   The print files stay OUT of this repo (it is public): they are in
   nava-libri/poster/originali/ and are uploaded to the private Netlify
   Blobs store "books" by scripts/upload-books.mjs.

   A poster is on sale only if its print file is at least
   PRINT_MIN (3000 × 4500 px, 300 dpi): the product page promises that
   size. A collection is on sale only if all its posters are.
   ───────────────────────────────────────────────────────────── */

import type { Lang } from '../i18n';
import type { Currency } from './books';

/** Stripe Tax code: "Digital Finished Artwork - downloaded - non subscription - with permanent rights". */
export const POSTER_TAX_CODE = 'txcd_10505001';

/** Minimum print file promised on the site: 25.4 × 38.1 cm at 300 dpi. */
export const PRINT_MIN = { w: 3000, h: 4500, dpi: 300 } as const;

export interface Poster {
  /** URL slug = Stripe Product id. */
  id: string;
  /** Base name of public/posters/<file>.webp and of the print file. */
  file: string;
  title: Record<Lang, string>;
  /** Pixel size of the print original we have (nava-libri/poster/originali). */
  master: { w: number; h: number };
}

export interface PosterSet {
  id: string;
  title: Record<Lang, string>;
  lead: Record<Lang, string>;
  /** Poster ids, in display order. */
  posters: string[];
  prices: Record<Currency, number>;
}

/** Print guide delivered with every purchase (one per language). */
export const PRINT_GUIDE: Record<Lang, string> = {
  it: 'poster_guida-stampa_IT.pdf',
  en: 'poster_print-guide_EN.pdf',
};

export const POSTER_PRICES: Record<Currency, number> = { EUR: 14.9, USD: 16.9 };

const HI = { w: 3000, h: 4500 };
const LO = { w: 1333, h: 2000 }; // high-res original not yet supplied

export const POSTERS: Poster[] = [
  { id: 'poster-costruttivista', file: '01_costruttivista', title: { it: 'Costruttivista', en: 'Constructivist' }, master: LO },
  { id: 'poster-tramonto', file: '02_tramonto', title: { it: 'Tramonto', en: 'Sunset' }, master: LO },
  { id: 'poster-salvia', file: '03_salvia', title: { it: 'Salvia', en: 'Sage' }, master: LO },
  { id: 'poster-raggi', file: '04_raggi', title: { it: 'Raggi', en: 'Rays' }, master: LO },
  { id: 'poster-finestre-terra', file: '05_finestre-terra', title: { it: 'Finestre, terra', en: 'Windows, earth' }, master: LO },
  { id: 'poster-alba-marina', file: '06_alba-marina', title: { it: 'Alba marina', en: 'Sea dawn' }, master: LO },
  { id: 'poster-arco-blu', file: '07_arco-blu', title: { it: 'Arco blu', en: 'Blue arch' }, master: LO },
  { id: 'poster-pastelli', file: '08_pastelli', title: { it: 'Pastelli', en: 'Pastels' }, master: LO },
  { id: 'poster-arcobaleno', file: '09_arcobaleno', title: { it: 'Arcobaleno', en: 'Rainbow' }, master: LO },
  { id: 'poster-finestre-verdi', file: '10_finestre-verdi', title: { it: 'Finestre, verde', en: 'Windows, green' }, master: LO },
  { id: 'poster-archi', file: '11_archi', title: { it: 'Archi', en: 'Arches' }, master: HI },
  { id: 'poster-progetto', file: '12_progetto', title: { it: 'Progetto', en: 'Blueprint' }, master: HI },
  { id: 'poster-brutalista', file: '13_brutalista', title: { it: 'Brutalista', en: 'Brutalist' }, master: HI },
  { id: 'poster-ziggurat', file: '14_ziggurat', title: { it: 'Ziggurat', en: 'Ziggurat' }, master: HI },
  { id: 'poster-facciata', file: '15_facciata', title: { it: 'Facciata', en: 'Glass facade' }, master: HI },
];

export const POSTER_SETS: PosterSet[] = [
  {
    id: 'poster-collezione-architetture',
    title: { it: 'Collezione Architetture', en: 'Architecture Collection' },
    lead: {
      it: 'Archi, Progetto, Brutalista, Ziggurat e Facciata: i cinque poster di architettura insieme.',
      en: 'Arches, Blueprint, Brutalist, Ziggurat and Glass facade: the five architecture posters together.',
    },
    posters: ['poster-archi', 'poster-progetto', 'poster-brutalista', 'poster-ziggurat', 'poster-facciata'],
    prices: { EUR: 49, USD: 55 },
  },
  {
    id: 'poster-collezione-completa',
    title: { it: 'Collezione completa', en: 'Complete Collection' },
    lead: {
      it: 'Tutti i quindici poster di Nava Editore in un solo acquisto.',
      en: 'All fifteen Nava Editore posters in a single purchase.',
    },
    posters: POSTERS.map((p) => p.id),
    prices: { EUR: 119, USD: 135 },
  },
];

/** Blob key of a poster's print file in the private "books" store. */
export const posterBlob = (p: Poster): string => `poster_${p.file}.jpg`;

export const posterById = (id: string): Poster | undefined => POSTERS.find((p) => p.id === id);
export const posterSetById = (id: string): PosterSet | undefined => POSTER_SETS.find((s) => s.id === id);

export const posterOnSale = (p: Poster): boolean => p.master.w >= PRINT_MIN.w && p.master.h >= PRINT_MIN.h;
export const setOnSale = (s: PosterSet): boolean =>
  s.posters.every((id) => {
    const p = posterById(id);
    return !!p && posterOnSale(p);
  });

/** Sets that include a poster (shown on its page). */
export const setsWith = (id: string): PosterSet[] => POSTER_SETS.filter((s) => s.posters.includes(id));

/** Sum of the single prices, for "you save" on collections. */
export const singlesTotal = (s: PosterSet, c: Currency): number =>
  Math.round(s.posters.length * POSTER_PRICES[c] * 100) / 100;
