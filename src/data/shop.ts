/* ─────────────────────────────────────────────────────────────
   Everything the site sells, behind one shape (Sellable), for the
   checkout, webhook and download functions and the Stripe scripts.
   - ebook:      one record per language edition (books.ts)
   - poster:     one print file (posters.ts)
   - poster-set: a collection of posters (posters.ts)
   Stripe ids follow one rule for all: Product id = id, Price lookup
   keys = <id>_eur / <id>_usd.
   ───────────────────────────────────────────────────────────── */

import type { Lang } from '../i18n';
import { CURRENCIES, STRIPE_TAX_CODE, products, type Currency, type Product } from './books.ts';
import {
  POSTERS,
  POSTER_PRICES,
  POSTER_SETS,
  POSTER_TAX_CODE,
  PRINT_GUIDE,
  posterBlob,
  posterById,
  posterOnSale,
  setOnSale,
  type Poster,
  type PosterSet,
} from './posters.ts';

export type Kind = 'ebook' | 'poster' | 'poster-set';

export interface DeliveryFile {
  /** Key in the order (download counter + form field). */
  key: string;
  /** Key in the private Netlify Blobs store "books". */
  blob: string;
  label: Record<Lang, string>;
  /** Path of the original under ~/Desktop/nava-libri (never in this repo). */
  source: string;
}

export interface Sellable {
  id: string;
  kind: Kind;
  /** Ebooks exist in one language; posters are sold in both. */
  lang?: Lang;
  title: Record<Lang, string>;
  /** Stripe Product name and description (shown in Checkout and receipts). */
  stripeName: string;
  stripeDescription: string;
  prices: Record<Currency, number>;
  stripe: { product: string; lookupKeys: Record<Currency, string> };
  taxCode: string;
  onSale: boolean;
  /** Product page path, without the language prefix. */
  path: string;
  /** Files delivered after purchase, in the buyer's language. */
  files(lang: Lang): DeliveryFile[];
}

export const lookupKeys = (id: string): Record<Currency, string> =>
  Object.fromEntries(CURRENCIES.map((c) => [c, `${id}_${c.toLowerCase()}`])) as Record<Currency, string>;

const both = (s: string): Record<Lang, string> => ({ it: s, en: s });
const bilingual = (it: string, en: string): string => (it === en ? it : `${it} / ${en}`);
const POSTER_DESCRIPTION = 'JPG 3000 × 4500 px, 300 dpi + PDF print guide / guida alla stampa';

function guide(lang: Lang): DeliveryFile {
  return {
    key: 'guide',
    blob: PRINT_GUIDE[lang],
    label: { it: 'Guida alla stampa (PDF)', en: 'Print guide (PDF)' },
    source: `poster/guida/${PRINT_GUIDE[lang]}`,
  };
}

function posterFile(p: Poster): DeliveryFile {
  return {
    key: p.file.slice(0, 2), // "01" … "15"
    blob: posterBlob(p),
    label: { it: `${p.title.it} (JPG)`, en: `${p.title.en} (JPG)` },
    source: `poster/originali/${p.file}.jpg`,
  };
}

function fromBook(p: Product): Sellable {
  return {
    id: p.id,
    kind: 'ebook',
    lang: p.lang,
    title: both(p.title),
    stripeName: p.title,
    stripeDescription: p.subtitle,
    prices: p.prices,
    stripe: p.stripe,
    taxCode: STRIPE_TAX_CODE,
    onSale: true,
    path: `catalogo/${p.id}/`,
    files: () => [
      { key: 'pdf', blob: p.files.pdf, label: { it: 'PDF', en: 'PDF' }, source: `releases/${p.files.version}/${p.files.pdf}` },
      { key: 'epub', blob: p.files.epub, label: { it: 'EPUB', en: 'EPUB' }, source: `releases/${p.files.version}/${p.files.epub}` },
    ],
  };
}

function fromPoster(p: Poster): Sellable {
  return {
    id: p.id,
    kind: 'poster',
    title: { it: `Poster ${p.title.it}`, en: `${p.title.en} poster` },
    stripeName: bilingual(`Poster ${p.title.it}`, `${p.title.en} poster`),
    stripeDescription: POSTER_DESCRIPTION,
    prices: POSTER_PRICES,
    stripe: { product: p.id, lookupKeys: lookupKeys(p.id) },
    taxCode: POSTER_TAX_CODE,
    onSale: posterOnSale(p),
    path: `poster/${p.id}/`,
    files: (lang) => [posterFile(p), guide(lang)],
  };
}

function fromSet(s: PosterSet): Sellable {
  return {
    id: s.id,
    kind: 'poster-set',
    title: s.title,
    stripeName: bilingual(s.title.it, s.title.en),
    stripeDescription: `${s.posters.length} × ${POSTER_DESCRIPTION}`,
    prices: s.prices,
    stripe: { product: s.id, lookupKeys: lookupKeys(s.id) },
    taxCode: POSTER_TAX_CODE,
    onSale: setOnSale(s),
    path: `poster/${s.id}/`,
    files: (lang) => [...s.posters.map((id) => posterFile(posterById(id)!)), guide(lang)],
  };
}

export const SELLABLES: Sellable[] = [
  ...products.map(fromBook),
  ...POSTERS.map(fromPoster),
  ...POSTER_SETS.map(fromSet),
];

export const sellableById = (id: string): Sellable | undefined => SELLABLES.find((s) => s.id === id);

/** Every file that can be delivered (both languages), unique by blob key. */
export function allDeliveryFiles(onlyOnSale = true): DeliveryFile[] {
  const seen = new Map<string, DeliveryFile>();
  for (const item of SELLABLES) {
    if (onlyOnSale && !item.onSale) continue;
    for (const lang of ['it', 'en'] as const) for (const f of item.files(lang)) seen.set(f.blob, f);
  }
  return [...seen.values()];
}
