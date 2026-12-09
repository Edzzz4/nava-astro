/* POST /.netlify/functions/checkout  { product, currency, lang }
   Creates a Stripe Checkout Session for one item (ebook edition, poster
   or poster collection: src/data/shop.ts) and returns { url }. The price
   is resolved by lookup key (same in test and live) and must match the
   price shown on the site. `lang` is used for posters (sold in both
   languages); an ebook always uses its edition's language.
   EU digital content: the buyer must tick the consent box (immediate
   delivery + loss of the 14-day withdrawal right); Stripe records it
   in session.consent, stripe-webhook.js copies it into the order. */
import { CURRENCIES } from '../../src/data/books.ts';
import { sellableById } from '../../src/data/shop.ts';
import { SELL_WITH_INCOMPLETE_DATA, companyIncomplete } from '../../src/data/company.ts';
import { guarded, isProduction, json, requestOrigin, stripeClient } from '../lib/site.js';

/** Bump when the consent text changes: stored with every order. */
const CONSENT_VERSION = { ebook: '2026-10-02', poster: '2026-12-05' };

const COPY = {
  it: {
    consent: {
      ebook: (terms) =>
        `Chiedo la consegna immediata dell'ebook e riconosco che, una volta iniziata la consegna, perdo il diritto di recesso di 14 giorni. Accetto i [Termini di vendita](${terms}).`,
      poster: (terms) =>
        `Chiedo la consegna immediata dei file digitali e riconosco che, una volta iniziata la consegna, perdo il diritto di recesso di 14 giorni. Accetto i [Termini di vendita](${terms}), compresa la licenza per uso personale.`,
    },
    submit: {
      ebook: 'Subito dopo il pagamento ricevi via email il link per scaricare il PDF e l’EPUB.',
      poster: 'Subito dopo il pagamento ricevi via email il link per scaricare i file in alta risoluzione e la guida alla stampa.',
    },
    kind: { ebook: 'ebook', poster: 'poster digitale', 'poster-set': 'collezione di poster digitali' },
  },
  en: {
    consent: {
      ebook: (terms) =>
        `I request immediate delivery of the ebook and acknowledge that, once delivery has started, I lose my 14-day right of withdrawal. I accept the [Terms of sale](${terms}).`,
      poster: (terms) =>
        `I request immediate delivery of the digital files and acknowledge that, once delivery has started, I lose my 14-day right of withdrawal. I accept the [Terms of sale](${terms}), including the personal-use licence.`,
    },
    submit: {
      ebook: 'Right after payment you will receive an email with the link to download the PDF and the EPUB.',
      poster: 'Right after payment you will receive an email with the link to download the high-resolution files and the print guide.',
    },
    kind: { ebook: 'ebook', poster: 'digital poster', 'poster-set': 'digital poster collection' },
  },
};

/** Posters and collections share the same consent and checkout copy. */
const family = (kind) => (kind === 'ebook' ? 'ebook' : 'poster');
const LANGS = ['it', 'en'];

export default guarded(async (req, context) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405, { Allow: 'POST' });

  // Same-origin only: the buy button is on our own product pages.
  const origin = requestOrigin(req);
  if (!origin || req.headers.get('origin') !== origin) return json({ error: 'origin' }, 403);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'body' }, 400);
  }
  // No live sales while the seller's legal data are placeholders
  // (footer, terms and the delivery email show them to the buyer),
  // unless the owner override in src/data/company.ts is on.
  const production = isProduction(req, context);
  if (production && companyIncomplete() && !SELL_WITH_INCOMPLETE_DATA) {
    console.error('checkout: src/data/company.ts is missing seller data (name, address, KvK or BTW) — sales disabled');
    return json({ error: 'unavailable' }, 503);
  }

  const product = sellableById(String(body?.product ?? ''));
  const currency = String(body?.currency ?? '');
  if (!product || !CURRENCIES.includes(currency)) return json({ error: 'input' }, 400);
  if (!product.onSale) return json({ error: 'unavailable' }, 409);
  const lang = product.lang ?? (LANGS.includes(body?.lang) ? body.lang : 'en');

  try {
    return await createSession(origin, product, currency, lang, production);
  } catch (err) {
    // Stripe or config error: log the details, give the page a generic error.
    console.error('checkout: failed', err?.type ?? '', err?.code ?? '', err?.message ?? err);
    return json({ error: 'stripe' }, 502);
  }
});

async function createSession(origin, product, currency, lang, production) {
  const stripe = stripeClient({ production });
  const lookupKey = product.stripe.lookupKeys[currency];
  const { data } = await stripe.prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 });
  const price = data[0];
  const expected = Math.round(product.prices[currency] * 100);
  if (
    !price ||
    price.unit_amount !== expected ||
    price.currency !== currency.toLowerCase() ||
    price.product !== product.stripe.product
  ) {
    console.error('checkout: price mismatch', { lookupKey, expected, found: price?.unit_amount, product: price?.product });
    return json({ error: 'price' }, 500);
  }

  const copy = COPY[lang];
  const fam = family(product.kind);
  const metadata = { product: product.id, kind: product.kind, lang, currency, consent_version: CONSENT_VERSION[fam] };
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    // Tags these sessions in the Dashboard (fixed label, random suffix).
    integration_identifier: 'nava-ebook-checkout-qhtwmzrk',
    line_items: [{ price: price.id, quantity: 1 }],
    locale: lang,
    success_url: `${origin}/${lang}/grazie/`,
    cancel_url: `${origin}/${lang}/${product.path}`,
    automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX !== 'false' },
    consent_collection: { terms_of_service: 'required' },
    custom_text: {
      terms_of_service_acceptance: { message: copy.consent[fam](`${origin}/${lang}/legale/termini-di-vendita/`) },
      submit: { message: copy.submit[fam] },
    },
    metadata: { ...metadata, site: origin },
    payment_intent_data: {
      metadata,
      description: `${product.title[lang]} (${copy.kind[product.kind]}, ${lang.toUpperCase()})`,
    },
  });

  return json({ url: session.url });
}
