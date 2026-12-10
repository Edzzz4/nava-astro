/* /.netlify/functions/download
   GET  ?t=<token>          → JSON status for the download page
                              { title, expires, files: [{ key, label, remaining }] }
   POST t=<token>&file=<key> → counts the download, then 303 to
                              GET ?d=<ticket> (signed, order + file, 10 minutes);
                              with Accept: application/json → { url, remaining }
   GET  ?d=<ticket>         → the file, from the private "books" store.
   The GET step exists because iOS Safari re-requests a POST download
   with a plain GET: the ticket URL can be fetched again within its
   lifetime without counting twice.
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
import { MAX_DOWNLOADS, signToken, verifyToken } from '../lib/token.js';

const TICKET_SECONDS = 600;

const TYPES = { pdf: 'application/pdf', epub: 'application/epub+zip', jpg: 'image/jpeg' };
const typeOf = (blob) => TYPES[blob.split('.').pop()] ?? 'application/octet-stream';
/** Orders written before posters have no `kind`: they are ebooks. */
const watermarked = (order, blob) => (order.kind ?? 'ebook') === 'ebook' && blob.endsWith('.pdf');

/** → { order, exp } | { error, order? } */
async function check(token) {
  const v = verifyToken(token);
  if (v.error === 'invalid' || v.payload?.f !== undefined) return { error: 'invalid' }; // tickets are not links
  const order = await getOrder(v.payload.o);
  if (!order) return { error: 'invalid' };
  if (v.error === 'expired') return { error: 'expired', order };
  return { order, exp: v.payload.exp };
}

export default guarded(async (req) => {
  if (req.method === 'GET') {
    const ticket = new URL(req.url).searchParams.get('d');
    return ticket ? serve(ticket) : status(req);
  }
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
  const wantsJson = (req.headers.get('accept') ?? '').includes('application/json');
  const back = (code) =>
    wantsJson
      ? json({ error: code }, code === 'limit' || code === 'expired' ? 410 : 403)
      : new Response(null, {
      status: 303,
      headers: {
        Location: `/${order?.lang ?? 'it'}/download/?e=${code}#t=${encodeURIComponent(token)}`,
        'Cache-Control': 'no-store',
      },
    });

  if (error) return back(error);
  if (!Object.hasOwn(order.files ?? {}, kind)) return back('invalid');
  if ((order.downloads?.[kind] ?? 0) >= MAX_DOWNLOADS) return back('limit');

  // Count now (one click = one download), then hand over a short-lived
  // ticket URL that serves the file with a plain GET.
  order.downloads = { ...order.downloads, [kind]: (order.downloads?.[kind] ?? 0) + 1 };
  order.lastDownloadAt = new Date().toISOString();
  await saveOrder(order);
  const ticket = signToken({ o: order.id, f: kind, exp: Math.floor(Date.now() / 1000) + TICKET_SECONDS });
  const url = `/.netlify/functions/download?d=${encodeURIComponent(ticket)}`;
  // The download page asks via fetch and then navigates to the ticket URL
  // itself (iOS Safari must only ever see a GET); plain form posts get a 303.
  if (wantsJson) return json({ url, remaining: Math.max(0, MAX_DOWNLOADS - order.downloads[kind]) });
  return new Response(null, {
    status: 303,
    headers: { Location: url, 'Cache-Control': 'no-store' },
  });
}

/** GET ?d=<ticket>: the file itself (already counted by the POST). */
async function serve(ticket) {
  const v = verifyToken(ticket);
  if (v.error || typeof v.payload.f !== 'string') return json({ error: v.error ?? 'invalid' }, v.error === 'expired' ? 410 : 403);
  const order = await getOrder(v.payload.o);
  const kind = v.payload.f;
  if (!order || !Object.hasOwn(order.files ?? {}, kind)) return json({ error: 'invalid' }, 403);

  const key = order.files[kind];
  const stamp = watermarked(order, key);
  const file = await booksStore().get(key, { type: stamp ? 'arrayBuffer' : 'stream' });
  if (!file) {
    console.error('download: missing blob', key);
    return json({ error: 'generic' }, 500);
  }
  let body = file;
  if (stamp) {
    try {
      body = await watermarkPdf(file, { email: order.email, ref: order.id.slice(-10), lang: order.lang });
    } catch (err) {
      console.error('download: watermark failed', order.id, err);
      return json({ error: 'generic' }, 500);
    }
  }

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
