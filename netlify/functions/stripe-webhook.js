/* POST /.netlify/functions/stripe-webhook  (called by Stripe)
   Verifies the signature (or, if it fails, re-reads the session from the
   Stripe API and accepts only a paid one), and for a paid Checkout Session:
   1. writes the order (product, files, expiry, download counters,
      EU consent) to the private "orders" store;
   2. copies the consent onto the PaymentIntent metadata (visible on
      the payment in the Stripe Dashboard);
   3. emails the personal download link via Resend.
   Idempotent: Stripe retries, and a session already delivered is skipped. */
import { sellableById } from '../../src/data/shop.ts';
import { deliveryEmail, sendEmail } from '../lib/email.js';
import { guarded, isProduction, stripeClient, trustedOrigin } from '../lib/site.js';
import { getOrder, saveOrder } from '../lib/stores.js';
import { TTL_HOURS, signToken } from '../lib/token.js';

const PAID_EVENTS = new Set(['checkout.session.completed', 'checkout.session.async_payment_succeeded']);

// Errors → 500 without details: Stripe retries, the cause is in the function log.
export default guarded(async (req, context) => {
  if (req.method !== 'POST') return new Response('method', { status: 405 });
  const stripe = stripeClient({ production: isProduction(req, context) });

  const body = await req.text();
  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      req.headers.get('stripe-signature') ?? '',
      process.env.STRIPE_WEBHOOK_SECRET ?? ''
    );
  } catch (err) {
    // Fallback when the signing secret is wrong or missing: never trust the
    // body, only take the session id from it and re-read the session from
    // the Stripe API with our own key. Only a complete, paid session is
    // fulfilled; delivery is idempotent and goes to the buyer's own email.
    console.error('webhook: bad signature, verifying via Stripe API', err.message);
    const session = await sessionFromApi(stripe, body);
    if (!session) return new Response('bad signature', { status: 400 });
    await fulfill(stripe, session, Math.floor(Date.now() / 1000));
    return new Response('ok (verified via API)', { status: 200 });
  }

  if (event.type === 'checkout.session.async_payment_failed') {
    // Delayed payment method failed after checkout: nothing was delivered.
    console.warn('webhook: async payment failed', event.data.object.id);
    return new Response('ok', { status: 200 });
  }
  if (!PAID_EVENTS.has(event.type)) return new Response('ignored', { status: 200 });
  const session = event.data.object;
  // Delayed payment methods: `completed` arrives while still unpaid;
  // deliver on async_payment_succeeded instead.
  if (session.payment_status === 'unpaid') return new Response('not paid yet', { status: 200 });

  await fulfill(stripe, session, event.created);
  return new Response('ok', { status: 200 });
}, () => new Response('error', { status: 500 }));

/** Paid Checkout Session re-read from Stripe, or null if the body does not point to one. */
async function sessionFromApi(stripe, body) {
  let claimed;
  try {
    claimed = JSON.parse(body);
  } catch {
    return null;
  }
  const id = claimed?.data?.object?.id;
  if (!PAID_EVENTS.has(claimed?.type) || typeof id !== 'string' || !/^cs_(live|test)_[A-Za-z0-9]+$/.test(id)) return null;
  let session;
  try {
    session = await stripe.checkout.sessions.retrieve(id);
  } catch (err) {
    console.error('webhook: session not found via API', id, err.message);
    return null;
  }
  if (session.status !== 'complete' || !['paid', 'no_payment_required'].includes(session.payment_status)) {
    console.warn('webhook: session not paid', id, session.status, session.payment_status);
    return null;
  }
  return session;
}

/** paidAt: the event time, i.e. when the buyer completed payment (and consent). */
async function fulfill(stripe, session, paidAt) {
  const existing = await getOrder(session.id);
  if (existing?.emailSentAt) return;

  const product = sellableById(session.metadata?.product ?? '');
  // Throw → 500 → Stripe retries and shows the failure in the Dashboard.
  if (!product) throw new Error(`webhook: unknown product "${session.metadata?.product}" in ${session.id}`);
  const email = session.customer_details?.email;
  if (!email) throw new Error(`webhook: no customer email in ${session.id}`);

  const lang = product.lang ?? (session.metadata?.lang === 'it' ? 'it' : 'en');
  const files = product.files(lang);
  const now = Date.now();
  const order = existing ?? {
    id: session.id,
    livemode: session.livemode,
    product: product.id,
    kind: product.kind,
    lang,
    // Printed in the ebook PDF footer at download time (personal copy watermark).
    email,
    // key → blob key in the "books" store
    files: Object.fromEntries(files.map((f) => [f.key, f.blob])),
    amount: session.amount_total,
    currency: session.currency,
    createdAt: new Date(now).toISOString(),
    expires: new Date(now + TTL_HOURS * 3600 * 1000).toISOString(),
    downloads: Object.fromEntries(files.map((f) => [f.key, 0])),
    consent: {
      termsOfService: session.consent?.terms_of_service ?? 'missing',
      version: session.metadata?.consent_version ?? 'unknown',
      at: new Date(paidAt * 1000).toISOString(),
    },
  };
  if (order.consent.termsOfService !== 'accepted') {
    console.warn('webhook: consent not accepted', session.id, order.consent);
  }
  await saveOrder(order);

  if (session.payment_intent) {
    await stripe.paymentIntents.update(String(session.payment_intent), {
      metadata: {
        consent_tos: order.consent.termsOfService,
        consent_version: order.consent.version,
        consent_at: order.consent.at,
      },
    });
  }

  const token = signToken({ o: order.id, exp: Math.floor(Date.parse(order.expires) / 1000) });
  const site = trustedOrigin(session.metadata?.site);
  const link = `${site}/${order.lang}/download/#t=${token}`;
  const mail = deliveryEmail({
    lang: order.lang,
    kind: product.kind,
    title: product.title[order.lang],
    link,
    expires: order.expires,
    orderRef: order.id.slice(-10),
    amount: order.amount,
    currency: order.currency,
    consentAt: order.consent.at,
    site,
  });
  await sendEmail({ to: email, ...mail, idempotencyKey: `delivery-${order.id}` });

  order.emailSentAt = new Date().toISOString();
  await saveOrder(order);
}
