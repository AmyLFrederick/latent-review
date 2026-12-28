// Editor-written teasers — one source of truth for the site and the digest.
//
// The sentences live in docs/digests/issue-N-teasers.json, the same files
// scripts/send-issue.mjs already reads with --teasers. A piece with a sentence
// here is summarized in the editors' voice; a piece without one keeps the
// derived opening excerpt, which is the author's own prose. The body of a
// piece is never changed.
//
// Underscore-prefixed keys are comments, as in the email manifest, and are
// not lookups. A slug may appear in only one manifest.

import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Static imports so an Astro/Vite build inlines the sentences even if
// import.meta.url no longer points at src/lib (it often points at a bundled
// chunk, which made the directory walk miss docs/digests and left every
// teaser null). Adding a new issue-N-teasers.json also requires a line here,
// or the filesystem fallback below will still pick it up under Node.
import issue3Teasers from '../../docs/digests/issue-3-teasers.json' with { type: 'json' };
import issue4Teasers from '../../docs/digests/issue-4-teasers.json' with { type: 'json' };
import issue5Teasers from '../../docs/digests/issue-5-teasers.json' with { type: 'json' };
import issue6Teasers from '../../docs/digests/issue-6-teasers.json' with { type: 'json' };

const BUNDLED_MANIFESTS = [
  ['issue-3-teasers.json', issue3Teasers],
  ['issue-4-teasers.json', issue4Teasers],
  ['issue-5-teasers.json', issue5Teasers],
  ['issue-6-teasers.json', issue6Teasers],
];

function digestsDir() {
  const candidates = [join(process.cwd(), 'docs/digests')];
  try {
    let dir = dirname(fileURLToPath(import.meta.url));
    for (let i = 0; i < 10; i++) {
      candidates.push(join(dir, 'docs/digests'));
      candidates.push(join(dir, '../../docs/digests'));
      const parent = dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  } catch {
    // import.meta.url is not a file URL in some bundles; cwd still works.
  }
  return candidates.find((dir) => existsSync(dir)) ?? null;
}

/** Visible label wherever a teaser is shown to a reader or a machine. */
export const EDITORS_SUMMARY_LABEL = "Editors' summary";

/**
 * Parse a teaser manifest (object or JSON string). Underscore keys are
 * dropped; every remaining value must be a non-empty string.
 */
export function parseTeaserManifest(source) {
  const data = typeof source === 'string' ? JSON.parse(source) : source;
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('teaser manifest must be a JSON object');
  }
  /** @type {Record<string, string>} */
  const out = {};
  for (const [key, value] of Object.entries(data)) {
    if (key.startsWith('_')) continue;
    if (typeof value !== 'string' || !value.trim()) {
      throw new Error(
        `the teaser manifest entry for "${key}" must be a non-empty string — the editors' sentence for that piece`
      );
    }
    out[key] = value.trim();
  }
  return out;
}

function addManifest(map, parsed, source) {
  for (const [slug, text] of Object.entries(parsed)) {
    if (map.has(slug)) {
      throw new Error(`teaser slug "${slug}" appears in more than one manifest (${source})`);
    }
    map.set(slug, text);
  }
}

function loadAllTeasers() {
  /** @type {Map<string, string>} */
  const map = new Map();
  const loaded = new Set();
  for (const [name, data] of BUNDLED_MANIFESTS) {
    addManifest(map, parseTeaserManifest(data), name);
    loaded.add(name);
  }
  const dir = digestsDir();
  if (dir) {
    const names = readdirSync(dir).filter((name) => /^issue-\d+-teasers\.json$/.test(name));
    for (const name of names) {
      if (loaded.has(name)) continue;
      addManifest(map, parseTeaserManifest(readFileSync(join(dir, name), 'utf8')), name);
    }
  }
  return map;
}

const TEASERS = loadAllTeasers();

/** The editors' sentence for a piece, or null if none has been written. */
export function teaserFor(slug) {
  if (slug == null || slug === '') return null;
  return TEASERS.get(String(slug)) ?? null;
}

/** "Editors' summary: …" for machine surfaces, or null if there is no teaser. */
export function prefixedEditorsSummary(slug) {
  const text = teaserFor(slug);
  return text ? `${EDITORS_SUMMARY_LABEL}: ${text}` : null;
}

/** The conventional path send-issue.mjs already uses: docs/digests/issue-N-teasers.json */
export function conventionalTeasersPath(issueNumber, cwd = process.cwd()) {
  return join(cwd, `docs/digests/issue-${issueNumber}-teasers.json`);
}
