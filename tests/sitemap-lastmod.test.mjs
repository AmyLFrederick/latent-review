// Sitemap lastmod snapshot stays true to git history.
//
// scripts/sitemap-lastmod.mjs reads git history when the clone is complete,
// and falls back to src/data/sitemap-lastmod.json when it is shallow. The
// snapshot is only honest while it matches what full history says, so this
// test recomputes every date from full history and compares. In a shallow
// clone the comparison cannot be made, and the test says so by skipping.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { lastmodFor } from '../scripts/sitemap-lastmod.mjs';

const root = new URL('..', import.meta.url).pathname;

test('sitemap lastmod snapshot matches full git history', (t) => {
  let shallow;
  try {
    shallow = execFileSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: root, encoding: 'utf8' }).trim();
  } catch {
    t.skip('git history unavailable');
    return;
  }
  if (shallow !== 'false') {
    t.skip('shallow clone: full history unavailable');
    return;
  }
  const snapshot = JSON.parse(readFileSync(new URL('../src/data/sitemap-lastmod.json', import.meta.url), 'utf8'));
  const stale = [];
  for (const [url, date] of Object.entries(snapshot)) {
    const fresh = lastmodFor(url);
    if (fresh !== date) stale.push(`${url}: snapshot ${date}, history ${fresh}`);
  }
  assert.deepEqual(
    stale,
    [],
    'src/data/sitemap-lastmod.json is out of date. Rebuild the site and copy each <loc>/<lastmod> pair from dist/sitemap-0.xml into it.'
  );
});
