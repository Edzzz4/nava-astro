/* ─────────────────────────────────────────────────────────────
   Uploads every file delivered after a purchase (src/data/shop.ts:
   ebook PDF/EPUB, poster JPG, print guides) to the PRIVATE Netlify
   Blobs store "books" of the linked site. Only items on sale.
   Files are read from ~/Desktop/nava-libri, never from this repo
   (the repo is public and .gitignore blocks *.pdf / *.epub / poster_*.jpg).

     node scripts/upload-books.mjs           # check files, show the plan
     node scripts/upload-books.mjs --apply   # upload (needs `netlify link`)
     node scripts/upload-books.mjs --apply --only=poster_   # only matching names

   NAVA_DIR defaults to ~/Desktop/nava-libri (sources: releases/…,
   poster/originali/…, poster/guida/…). The Netlify CLI
   command defaults to `npx netlify-cli`; override with NETLIFY_BIN.
   Note: `netlify dev` uses a separate local store, seeded by the
   git-ignored netlify/functions/dev-seed-books.js.
   ───────────────────────────────────────────────────────────── */

import { spawnSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { allDeliveryFiles } from '../src/data/shop.ts';

const apply = process.argv.includes('--apply');
const root = process.env.NAVA_DIR ?? join(homedir(), 'Desktop', 'nava-libri');
const [bin, ...binArgs] = (process.env.NETLIFY_BIN ?? 'npx netlify-cli').split(' ');

const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
const files = allDeliveryFiles()
  .map((f) => ({ name: f.blob, path: join(root, f.source) }))
  .filter((f) => !only || f.name.includes(only));

let missing = 0;
for (const f of files) {
  if (!existsSync(f.path)) {
    console.error(`missing  ${f.path}`);
    missing++;
  } else {
    console.log(`${apply ? 'upload' : 'ok    '}  ${f.name}  (${(statSync(f.path).size / 1e6).toFixed(2)} MB)`);
  }
}
if (missing) process.exit(1);
if (!apply) {
  console.log('\nDry run. Add --apply to upload to the "books" store of the linked Netlify site.');
  process.exit(0);
}

for (const f of files) {
  const r = spawnSync(bin, [...binArgs, 'blobs:set', 'books', f.name, '--input', f.path, '--force'], { stdio: 'inherit' });
  if (r.status !== 0) {
    console.error(`failed: ${f.name}`);
    process.exit(r.status ?? 1);
  }
}
console.log(`\n${files.length} files uploaded to the "books" store.`);
