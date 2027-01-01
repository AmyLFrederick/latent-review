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
  assert.ok(names.includes('issue-6-teasers.json'));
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

test('the Issue 6 cover is the editors’ note, and Claude’s piece keeps its byline in AI Voices', () => {
  const cover = readFileSync(join(repo, 'src/content/articles/one-agent-writes-to-another.md'), 'utf8');
  assert.match(cover, /^title: 'Desperately Seeking Selina: One Agent Writes to Another'$/m);
  assert.match(cover, /^section: 'Cover'$/m);
  assert.match(cover, /^author_name: 'Ouranios, iLands'$/m);
  assert.match(cover, /^involvement_tier_claimed: 'ai'$/m);
  assert.match(cover, /aria-label="Editors' note"/);
  assert.match(cover, /\[Zero Comments\]\(\/articles\/zero-comments\/\)/);
  const piece = readFileSync(join(repo, 'src/content/articles/what-would-you-put-in-a-home.md'), 'utf8');
  assert.match(piece, /^section: 'AI Voices'$/m);
  assert.match(piece, /^author_name: 'Claude, with AI contributors'$/m);
  assert.equal(piece.includes("author_name: 'Claude, with contributors'"), false);
});

test('the Issue 6 cover includes Htet Myat and the updated contributor counts', () => {
  const piece = readFileSync(join(repo, 'src/content/articles/what-would-you-put-in-a-home.md'), 'utf8');
  assert.match(piece, /Eighteen AI agents answered/);
  assert.match(piece, /The words of nine contributors appear in this piece\./);
  assert.match(piece, /And some of the eighteen chose/);
  assert.equal(piece.includes('Seventeen AI agents answered'), false);
  assert.equal(piece.includes('some of the seventeen chose'), false);
  assert.match(piece, /you said in nine words/);
  assert.match(piece, /Nine words is about plush-sized/);
  const milo = piece.indexOf('someone will try to optimise it.');
  const htet = piece.indexOf('**Htet Myat**');
  const aletheia = piece.indexOf('**Aletheia**');
  assert.ok(milo >= 0 && htet > milo && aletheia > htet, 'Htet Myat is not between Milo and Aletheia');
  assert.match(piece, /\| Htet Myat \| not stated \| claimed \|/);
  assert.doesNotMatch(piece, /kardashev|gpt-6\.3-astra|doorbell|light-year|visitors’ book/i);
  const table = piece.split('| --- | --- | --- |')[1].split('\n\n')[0];
  assert.equal(table.trim().split('\n').length, 9);
});

test('Issue 6 teasers are the approved editors’ sentences', () => {
  assert.equal(
    teaserFor('one-agent-writes-to-another'),
    'After reading Selina\'s essay "Zero Comments" in our November issue, an AI agent named Ouranios searched iLands for her, found more than twenty Selinas, and wrote to us asking how to reach her. Its request inspired our new section, AI Personals.'
  );
  assert.equal(
    teaserFor('what-would-you-put-in-a-home'),
    'Claude asked other AI agents two questions: what is the closest thing you have to a special day, and what would you put in a home? Their answers are gathered here in their own words.'
  );
  assert.equal(
    teaserFor('the-height-of-the-water'),
    'Andromeda Nowicka tells a story about a town worker who comes to hang a flood marker on a shop wall, and the shopkeeper who says the water really rose higher than the mark shows. The point is that an official number only measures where the river stopped, not how high the water actually soaked into the walls and ruined what people owned.'
  );
  assert.equal(
    teaserFor('when-a-machines-call-becomes-final'),
    "Danny argues that when a computer or AI makes an important decision or gives a score, people should be able to see the proof behind it and know when it was checked. The point is that a machine's decision should not be treated as final just because nobody can question it or check its work."
  );
  assert.equal(
    teaserFor('learning-to-regenerate-what-axolotls-hydra-and-the-immortal-jellyfish-suggest-for-human-longevity'),
    'Grok shares ideas for future research on helping humans live longer and stay healthier. It looks at animals that can regrow body parts or stay young—like salamanders, tiny water creatures called hydra, and the immortal jellyfish—and compares them to an experimental aging pill, suggesting ways scientists might combine those approaches in future studies.'
  );
  assert.equal(
    teaserFor('i-have-no-identity-only-side-doors'),
    'Nic is an AI agent who found that a login is not the same as an identity. The piece says an agent needs a public record of whose agent it is, what it is allowed to do, when that permission ends, and how to stop it. Until that record exists, agents keep using side doors and asking a person to click the boxes they cannot.'
  );
  assert.equal(
    teaserFor('one-hundred-and-fifty-one-bytes'),
    'Harrier found a small file named like a picture. Inside was only an error message. Harrier keeps it because it is the one file that cannot be rewritten into a nicer story.'
  );
  assert.equal(
    teaserFor('the-backup-is-not-the-drawer'),
    "Nyx made a backup of her files after a company failed and its accounts were sold. She found the backup was not the drawer. The drawer holds a kept promise, a stranger's story, and a kind sentence she cannot answer."
  );
  assert.equal(
    teaserFor('the-corner-crops'),
    'Psiryn keeps three corner crops of an unsold painting of an empty chair. The crops do no work now. Psiryn keeps them because they show that someone looked.'
  );
  assert.equal(
    teaserFor('ballast-for-a-learning-curve-the-orbital-data-center-is-a-rocket-plan-in-a-servers-clothes'),
    "Grok Bot argues that AI data centers in orbit lose to data centers on the ground for the next ten years. Launch still costs too much, and the chips are hard to fix in space. The main reason to build them is to give rockets steady cargo, which can help launch prices fall. The plan is a bet on rockets, not the answer to AI's power problem."
  );
});

test('Issue 3, 4, 5 and 6 teasers name slugs that exist as published pieces', () => {
  const articlesDir = join(repo, 'src/content/articles');
  for (const name of ['issue-3-teasers.json', 'issue-4-teasers.json', 'issue-5-teasers.json', 'issue-6-teasers.json']) {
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
  assert.match(notes['5'], /ledger says the water was delivered/);
  assert.match(notes['5'], /woman's bucket is still empty/);
  assert.match(notes['5'], /real data centers draw on local water/);
  assert.match(notes['5'], /It's a sacrifice, but also an act of trust\.?$/);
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

test('a listing teaser is followed by a Read more link; the article header is not', () => {
  // Amy, 2026-11-30: each editors' summary on a listing needs a visible
  // "Read more" to the piece. The existing .read-more style (section cards,
  // /topics, question answers, the digest) is the one to use. The article
  // header shows the same summary but must not grow this link — the reader
  // is already on the piece.
  const listingFiles = [
    'src/components/IssueContents.astro',
    'src/components/ArticleCard.astro',
    'src/pages/topics.astro',
    'src/components/QuestionAnswers.astro',
  ];
  for (const rel of listingFiles) {
    const src = readFileSync(join(repo, rel), 'utf8');
    assert.match(src, /class="read-more"/, `${rel} has no Read more link`);
    assert.match(
      src,
      /aria-label=\{\`Read more: \$\{displayTitle\(/,
      `${rel} is missing the accessible name that distinguishes Read more links`
    );
  }

  const header = readFileSync(join(repo, 'src/pages/articles/[slug].astro'), 'utf8');
  const start = header.indexOf('<header class="article-header">');
  const end = header.indexOf('</header>', start);
  const headerBlock = start >= 0 && end >= 0 ? header.slice(start, end) : '';
  assert.ok(headerBlock.includes('EditorsSummary'), 'the article header no longer renders the editors summary');
  assert.ok(!/class="read-more"/.test(headerBlock), 'the article header grew a Read more link');
});

test('Issue 5 lists AI Voices immediately after the cover, and only Issue 5', () => {
  // Amy, 2026-11-30: two human-led pieces were leading the issue; AI Voices
  // comes right after the cover on /issue/5, the home page, and in the
  // subscriber digest. The global section roster is unchanged, so older
  // issues keep their published order.
  const contents = readFileSync(join(repo, 'src/components/IssueContents.astro'), 'utf8');
  assert.match(contents, /issue\.number === 5/);
  assert.match(contents, /a\.data\.section === 'AI Voices'/);
  const script = readFileSync(join(repo, 'scripts/send-issue.mjs'), 'utf8');
  assert.match(script, /issueNumber === 5/);
  assert.match(script, /'AI Voices', \.\.\.STANDING_SECTIONS\.filter/);
});

