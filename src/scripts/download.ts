/* ─────────────────────────────────────────────────────────────
   Download page: reads the token from the URL fragment (#t=…),
   asks the download function for the order status and builds one
   POST form per file from the <template> (ebook: PDF + EPUB;
   posters: one JPG each + the print guide). Errors from a POST come back as ?e=<code>
   (303 redirect from the function, fragment preserved).
   ───────────────────────────────────────────────────────────── */

type Status = {
  title: string;
  expires: string;
  files: { key: string; label: string; remaining: number }[];
};

const ERRORS = ['invalid', 'expired', 'limit'] as const;

async function init(): Promise<void> {
  const root = document.querySelector<HTMLElement>('[data-download]');
  if (!root) return;
  const loading = root.querySelector<HTMLElement>('[data-dl-loading]')!;
  const errorBox = root.querySelector<HTMLElement>('[data-dl-error]')!;
  const ok = root.querySelector<HTMLElement>('[data-dl-ok]')!;

  function fail(code: string): void {
    const key = (ERRORS as readonly string[]).includes(code) ? code : 'generic';
    loading.hidden = true;
    errorBox.textContent = root!.dataset[`err${key[0]!.toUpperCase()}${key.slice(1)}`] ?? '';
    errorBox.hidden = false;
  }

  const token = new URLSearchParams(location.hash.slice(1)).get('t');
  if (!token) return fail('invalid');

  // A refused POST (expired, limit) redirects here with ?e=<code>.
  const postError = new URLSearchParams(location.search).get('e');

  let status: Status;
  try {
    const res = await fetch(`/.netlify/functions/download?t=${encodeURIComponent(token)}`, {
      headers: { Accept: 'application/json' },
    });
    const data = await res.json();
    if (!res.ok) return fail(data.error ?? 'generic');
    status = data as Status;
  } catch {
    return fail('generic');
  }

  const lang = root.dataset.lang === 'it' ? 'it-IT' : 'en-GB';
  root.querySelector('[data-dl-title]')!.textContent = status.title;
  root.querySelector('[data-dl-expires]')!.textContent = new Intl.DateTimeFormat(lang, {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(status.expires));

  const known = JSON.parse(root.dataset.known ?? '{}') as Record<string, { label: string; note: string }>;
  const list = root.querySelector<HTMLElement>('[data-dl-files]')!;
  const template = root.querySelector<HTMLTemplateElement>('[data-dl-template]')!;
  list.replaceChildren();

  for (const f of status.files) {
    const item = template.content.firstElementChild!.cloneNode(true) as HTMLElement;
    const form = item.querySelector('form')!;
    const count = item.querySelector<HTMLElement>('[data-remaining]')!;
    const button = form.querySelector('button')!;
    const k = known[f.key];
    button.textContent = k?.label || `${root.dataset.btn ?? ''}: ${f.label}`;
    item.querySelector<HTMLElement>('[data-note]')!.textContent = k?.note ?? root.dataset.jpgNote ?? '';
    form.querySelector<HTMLInputElement>('input[name="t"]')!.value = token;
    form.querySelector<HTMLInputElement>('input[name="file"]')!.value = f.key;
    let remaining = f.remaining;
    const render = () => {
      count.textContent = String(remaining);
      button.disabled = remaining <= 0;
    };
    render();
    // Ask for a ticket URL, then open it with a plain GET navigation:
    // iOS Safari re-requests downloads with GET and must never see the POST.
    // Without JS the form still posts and gets a 303 to the same URL.
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      button.disabled = true;
      try {
        const res = await fetch(form.action, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: new FormData(form),
        });
        const data = (await res.json()) as { url?: string; remaining?: number; error?: string };
        if (!res.ok || !data.url) return fail(data.error ?? 'generic');
        remaining = data.remaining ?? Math.max(0, remaining - 1);
        location.assign(data.url);
      } catch {
        fail('generic');
      } finally {
        render();
      }
    });
    list.append(item);
  }

  loading.hidden = true;
  ok.hidden = false;
  if (postError) fail(postError);
}

document.addEventListener('astro:page-load', () => void init());

export {};
