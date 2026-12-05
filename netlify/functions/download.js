/* /.netlify/functions/download
   GET  ?t=<token>          → JSON status for the download page
                              { title, expires, files: [{ key, label, remaining }] }
   POST t=<token>&file=<key> → the file, from the private "books" store
   The order lists its files as { key: blobKey } (ebook: pdf, epub;
   poster: "01"…"15" JPG + "guide" PDF).
   Checks: HMAC signature, 72-hour expiry, 5 downloads per file.
   Only POST counts, so link scanners opening the email link don't burn
   downloads. A refused POST redirects (303) to the download page with
   ?e=<code>, keeping the token in the fragment.
   The ebook PDF is stamped on every page with the buyer's email and
   order reference (netlify/lib/watermark.js); other files are served
   as is. */
import { sellableById } from '../../src/data/shop.ts';
import { watermarkPdf } from '../lib/watermark.js';
import { guarded, json } from '../lib/site.js';
import { booksStore, getOrder, saveOrder } from '../lib/stores.js';
import { MAX_DOWNLOADS, verifyToken } from '../lib/token.js';

const TYPES = { pdf: 'application/pdf', epub: 'application/epub+zip', jpg: 'image/jpeg' };
const typeOf = (blob) => TYPES[blob.split('.').pop()] ?? 'application/octet-stream';
/** Orders written before posters have no `kind`: they are ebooks. */
const watermarked = (order, blob) => (order.kind ?? 'ebook') === 'ebook' && blob.endsWith('.pdf');

/** → { order, exp } | { error, order? } */
async function check(token) {
  const v = verifyToken(token);
  if (v.error === 'invalid') return { error: 'invalid' };
  const order = await getOrder(v.payload.o);
  if (!order) return { error: 'invalid' };
  if (v.error === 'expired') return { error: 'expired', order };
  return { order, exp: v.payload.exp };
}

export default guarded(async (req) => {
  if (req.method === 'GET') return status(req);
  if (req.method === 'POST') return deliver(req);
  return json({ error: 'method' }, 405, { Allow: 'GET, POST' });
});

async function status(req) {
  const { order, exp, error } = await check(new URL(req.url).searchParams.get('t'));
  if (error) return json({ error }, error === 'expired' ? 410 : 403);
  const product = sellableById(order.product);
  const labels = Object.fromEntries((product?.files(order.lang) ?? []).map((f) => [f.key, f.label[order.lang]]));
  return json({
    title: product?.title[order.lang] ?? order.product,
    // The token's expiry (a link re-issued by support has a later one).
    expires: new Date(exp * 1000).toISOString(),
    files: Object.keys(order.files).map((key) => ({
      key,
      label: labels[key] ?? key.toUpperCase(),
      remaining: Math.max(0, MAX_DOWNLOADS - (order.downloads?.[key] ?? 0)),
    })),
  });
}

async function deliver(req) {
  let form;
  try {
    form = await req.formData();
  } catch {
    return json({ error: 'body' }, 400);
  }
  const token = String(form.get('t') ?? '');
  const kind = String(form.get('file') ?? '');
  const { order, error } = await check(token);
  const back = (code) =>
    new Response(null, {
      status: 303,
      headers: {
        Location: `/${order?.lang ?? 'it'}/download/?e=${code}#t=${encodeURIComponent(token)}`,
        'Cache-Control': 'no-store',
      },
    });

  if (error) return back(error);
  if (!Object.hasOwn(order.files ?? {}, kind)) return back('invalid');
  if ((order.downloads?.[kind] ?? 0) >= MAX_DOWNLOADS) return back('limit');

  const key = order.files[kind];
  const stamp = watermarked(order, key);
  const file = await booksStore().get(key, { type: stamp ? 'arrayBuffer' : 'stream' });
  if (!file) {
    console.error('download: missing blob', key);
    return back('generic');
  }

  // Stamp before counting, so a failed watermark doesn't burn a download.
  let body = file;
  if (stamp) {
    try {
      body = await watermarkPdf(file, { email: order.email, ref: order.id.slice(-10), lang: order.lang });
    } catch (err) {
      console.error('download: watermark failed', order.id, err);
      return back('generic');
    }
  }

  order.downloads = { ...order.downloads, [kind]: (order.downloads?.[kind] ?? 0) + 1 };
  order.lastDownloadAt = new Date().toISOString();
  await saveOrder(order);

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': typeOf(key),
      'Content-Disposition': `attachment; filename="${key}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    },
  });
}
