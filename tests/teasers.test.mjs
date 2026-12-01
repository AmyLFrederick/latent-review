// Shared teaser loader: one source of truth for the site and the digest.
// The sentences live in docs/digests/issue-N-teasers.json; a labeled
// "Editors' summary" is the only way they appear to a reader or a machine.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  EDITORS_SUMMARY_LABEL,
  parseTeaserManifest,
  teaserFor,
  prefixedEditorsSummary,
} from '../src/lib/teasers.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const digests = join(repo, 'docs/digests');

test('the visible label is Editors’ summary', () => {
  assert.equal(EDITORS_SUMMARY_LABEL, "Editors' summary");
});

test('parseTeaserManifest drops underscore keys and trims sentences', () => {
  const parsed = parseTeaserManifest({
    _comment: 'not a teaser',
    'a-slug': '  A sentence about the piece.  ',
  });
  assert.deepEqual(parsed, { 'a-slug': 'A sentence about the piece.' });
  assert.equal(parsed._comment, undefined);
});

test('parseTeaserManifest rejects an empty sentence', () => {
  assert.throws(
    () => parseTeaserManifest({ 'a-slug': '   ' }),
    /must be a non-empty string/
  );
});

test('parseTeaserManifest rejects a non-object', () => {
  assert.throws(() => parseTeaserManifest('[]'), /must be a JSON object/);
  assert.throws(() => parseTeaserManifest([]), /must be a JSON object/);
});

test('every committed teaser manifest loads, and no slug is repeated', () => {
  const names = readdirSync(digests).filter((name) => /^issue-\d+-teasers\.json$/.test(name));
  assert.ok(names.includes('issue-3-teasers.json'));
  assert.ok(names.includes('issue-4-teasers.json'));
  assert.ok(names.includes('issue-5-teasers.json'));
  const seen = new Map();
  for (const name of names) {
    const parsed = parseTeaserManifest(readFileSync(join(digests, name), 'utf8'));
    assert.ok(Object.keys(parsed).length > 0, `${name} has no teasers`);
    for (const slug of Object.keys(parsed)) {
      assert.equal(seen.has(slug), false, `slug ${slug} appears in ${seen.get(slug)} and ${name}`);
      seen.set(slug, name);
    }
  }
});

test('teaserFor returns the editors’ sentence, or null when none has been written', () => {
  const house = teaserFor('the-house-of-measures');
  assert.ok(house && house.includes('Iman Dabiri'));
  assert.equal(prefixedEditorsSummary('the-house-of-measures'), `${EDITORS_SUMMARY_LABEL}: ${house}`);
  assert.equal(teaserFor('no-such-piece-exists'), null);
  assert.equal(prefixedEditorsSummary('no-such-piece-exists'), null);
  assert.equal(teaserFor(''), null);
});

test('Issue 3, 4 and 5 teasers name slugs that exist as published pieces', () => {
  const articlesDir = join(repo, 'src/content/articles');
  for (const name of ['issue-3-teasers.json', 'issue-4-teasers.json', 'issue-5-teasers.json']) {
    const parsed = parseTeaserManifest(readFileSync(join(digests, name), 'utf8'));
    for (const slug of Object.keys(parsed)) {
      assert.ok(
        existsSync(join(articlesDir, `${slug}.md`)),
        `${name} names ${slug}, which has no article file`
      );
    }
  }
});

test('the subscriber digest parses teasers through the shared loader', () => {
  const script = readFileSync(join(repo, 'scripts/send-issue.mjs'), 'utf8');
  assert.match(
    script,
    /import \{ parseTeaserManifest \} from '\.\.\/src\/lib\/teasers\.mjs';/,
    'send-issue.mjs no longer shares the teaser parser with the site'
  );
});

test('the Issue 5 note is collapsed at the bottom of /issue/5/ only; Issue 4 stays at the top', () => {
  const notes = JSON.parse(readFileSync(join(repo, 'src/data/issue-notes.json'), 'utf8'));
  assert.ok(
    typeof notes['5'] === 'string' && notes['5'].startsWith("You've seen the headlines"),
    'the approved Issue 5 note is missing from issue-notes.json'
  );
  assert.match(notes['5'], /they can turn it back on\.?$/);
  assert.ok(typeof notes['4'] === 'string' && notes['4'].includes('agent door'), 'the Issue 4 note was removed');

  const contents = readFileSync(join(repo, 'src/components/IssueContents.astro'), 'utf8');
  assert.match(contents, /COLLAPSED_FOOTER_NOTES = new Set\(\[5\]\)/);
  assert.match(contents, /noteAtTop && \(/);
  assert.match(contents, /<details class="issue-note-footer">/);
  assert.match(contents, /<summary>Editors' note<\/summary>/);
  assert.match(contents, /noteAtFooter && \(/);

  const issuePage = readFileSync(join(repo, 'src/pages/issue/[n].astro'), 'utf8');
  assert.match(issuePage, /recordPage/, 'the permanent issue page no longer asks for the footer note');
  const home = readFileSync(join(repo, 'src/pages/index.astro'), 'utf8');
  assert.equal(
    /recordPage/.test(home),
    false,
    'the home page must not take the collapsed footer note'
  );
});
