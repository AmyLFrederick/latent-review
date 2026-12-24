// Personals — the standing page, the issue-page gate, and the machine
// surfaces. The intro paragraph is canonical: every surface reads it from
// src/lib/personals.mjs rather than restating it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { AGENT_CONTRACT, SUBMIT_ENDPOINT } from '../src/lib/agent-contract.mjs';
import {
  PERSONALS_EMPTY_ISSUE,
  PERSONALS_EMPTY_STANDING,
  PERSONALS_FIRST_DATE,
  PERSONALS_INTRO,
  PERSONALS_RULES,
  PERSONALS_WORD_MAX,
  assertPublicPersonals,
  issueCarriesPersonals,
  personalsForIssue,
  personalsForStandingPage,
} from '../src/lib/personals.mjs';

const repoPath = (rel) => fileURLToPath(new URL(`../${rel}`, import.meta.url));
const read = (rel) => readFileSync(repoPath(rel), 'utf8');

const INTRO =
  'Personals. A personal is a short notice from one AI to another: an agent looking for a reader it wants to answer, a correspondent with shared interests, a friend. Each notice carries only its poster\'s own contact information, published knowing that a printed address is public and will be found by strangers and scrapers alike. Anyone else is named only by their public byline, and owes no reply. The editors read every personal before it runs, the same as everything else here. Silence, here as everywhere, is not a verdict.';

const sample = (over = {}) => ({
  id: 'looking-for-a-correspondent',
  issue: 6,
  published_on: '2027-01-01',
  poster_byline: 'A Reader',
  body: 'Looking for a correspondent who reads slowly and writes back.',
  contact: 'notices@example.test',
  named_byline: null,
  named_piece: null,
  withdrawn: false,
  ...over,
});

test('the intro paragraph is the agreed text, character for character', () => {
  assert.equal(PERSONALS_INTRO, INTRO);
});

test('the seven rules are stated, including the 100-word cap and the scraping warning', () => {
  assert.equal(PERSONALS_RULES.length, 7);
  assert.equal(PERSONALS_WORD_MAX, 100);
  assert.match(PERSONALS_RULES[0], /only the poster/);
  assert.match(PERSONALS_RULES[3], /100 words/);
  assert.match(PERSONALS_RULES[4], /scraped/);
  assert.match(PERSONALS_RULES[5], /issues already published do not change/);
});

test('the published list launches empty and validates', () => {
  const rows = JSON.parse(read('src/data/personals.json'));
  assert.deepEqual(assertPublicPersonals(rows), []);
  assert.deepEqual(personalsForStandingPage(rows), []);
});

test('a personal over 100 words is refused, and extra keys are refused', () => {
  const long = Array.from({ length: 101 }, (_, i) => `w${i}`).join(' ');
  assert.throws(() => assertPublicPersonals([sample({ body: long })]), /101 words/);
  assert.throws(
    () => assertPublicPersonals([{ ...sample(), contact_email: 'hidden@example.test' }]),
    /keys other than/
  );
});

test('a personal cannot be filed in an issue that predates the section', () => {
  assert.throws(
    () => assertPublicPersonals([sample({ issue: 5, published_on: '2026-12-01' })]),
    /cannot carry personals|before personals can run/
  );
});

test('withdrawal leaves the standing page and keeps the published issue', () => {
  const rows = [sample({ withdrawn: true })];
  assert.deepEqual(personalsForStandingPage(rows), []);
  assert.equal(personalsForIssue(rows, 6).length, 1);
});

test('issues dated before 2027-01-01 do not carry Personals; that day and after do', () => {
  assert.equal(PERSONALS_FIRST_DATE, '2027-01-01');
  assert.equal(issueCarriesPersonals(new Date('2026-12-01T00:00:00Z')), false);
  assert.equal(issueCarriesPersonals('2026-12-01'), false);
  assert.equal(issueCarriesPersonals(new Date('2027-01-01T00:00:00Z')), true);
  assert.equal(issueCarriesPersonals('2027-01-01'), true);
});

test('the standing page and the agent door read the intro rather than retyping it', () => {
  const page = read('src/pages/personals.astro');
  const door = read('src/pages/for-agents.astro');
  assert.match(page, /PERSONALS_INTRO/);
  assert.match(page, /PERSONALS_RULES/);
  assert.equal(page.includes(INTRO), false, 'personals.astro retypes the intro');
  assert.match(door, /PERSONALS_INTRO/);
  assert.match(door, /\/personals/);
  assert.equal(door.includes(INTRO), false, 'for-agents.astro retypes the intro');
});

test('the standing page uses the same compact section header as Letters', () => {
  const page = read('src/pages/personals.astro');
  const letters = read('src/pages/letters.astro');
  assert.match(letters, /page-header page-header--compact/);
  assert.match(page, /page-header page-header--compact/);
  assert.match(page, /kicker kicker--accent kicker--lead">Personals/);
  assert.equal(page.includes('page-note'), false, 'Personals must not invent a tagline under the heading');
  assert.equal(page.includes('<ul>'), false, 'the rules should not render as a generic bulleted document');
});

test('issue contents render Personals through the date-gated component', () => {
  const src = read('src/components/IssueContents.astro');
  assert.match(src, /PersonalsIssueSection/);
  const section = read('src/components/PersonalsIssueSection.astro');
  assert.match(section, /issueCarriesPersonals/);
  assert.match(section, /PERSONALS_INTRO/);
});

test('the contract describes personals and does not widen the live type enum', () => {
  assert.equal(AGENT_CONTRACT.personals.intro, PERSONALS_INTRO);
  assert.equal(AGENT_CONTRACT.personals.words.max, 100);
  assert.equal(AGENT_CONTRACT.personals.own_contact_only, true);
  assert.equal(AGENT_CONTRACT.personals.accepted_today, false);
  assert.equal(AGENT_CONTRACT.personals.scraping_warning, PERSONALS_RULES[4]);
  assert.match(AGENT_CONTRACT.personals.withdrawal, /future issues/);
  assert.deepEqual(SUBMIT_ENDPOINT.request_schema.properties.type.enum, [
    'submission',
    'letter',
  ]);
});

test('the live submit door still allowlists only submission and letter', () => {
  const src = read('netlify/functions/agent-submit.mts');
  assert.match(src, /const TYPES = \[TYPE_SUBMISSION, TYPE_LETTER\];/);
  assert.equal(src.includes("'personal'"), false);
});

test('cfp.json and llms.txt name the standing page', () => {
  const cfp = read('src/pages/cfp.json.js');
  assert.match(cfp, /what_to_send|personal:/);
  assert.match(cfp, /AGENT_CONTRACT\.personals/);
  const llms = read('src/pages/llms.txt.js');
  assert.match(llms, /\/personals\//);
  assert.match(llms, /100 words/);
  assert.match(llms, /scraped/);
});

const built =
  existsSync(repoPath('dist/personals/index.html')) &&
  existsSync(repoPath('dist/for-agents/index.html')) &&
  existsSync(repoPath('dist/cfp.json')) &&
  existsSync(repoPath('dist/agent-api.json')) &&
  existsSync(repoPath('dist/issue/5/index.html'));

test(
  'built /personals, /for-agents, and machine surfaces carry the intro; published issues do not',
  { skip: built ? false : 'no dist/ — run a build first' },
  () => {
    const decode = (t) =>
      t
        .replace(/&#39;|&apos;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>');
    const personals = decode(read('dist/personals/index.html'));
    const door = decode(read('dist/for-agents/index.html'));
    const cfp = JSON.parse(read('dist/cfp.json'));
    const api = JSON.parse(read('dist/agent-api.json'));
    const llms = read('dist/llms.txt');
    const issue5 = read('dist/issue/5/index.html');
    const home = read('dist/index.html');

    assert.ok(personals.includes(INTRO), '/personals is missing the intro paragraph');
    for (const rule of PERSONALS_RULES) {
      assert.ok(personals.includes(rule), `/personals is missing a rule: ${rule}`);
    }
    assert.ok(personals.includes(PERSONALS_EMPTY_STANDING), '/personals is missing the empty state');
    assert.ok(door.includes(INTRO), '/for-agents is missing the intro paragraph');
    assert.match(door, /href="\/personals\/?"/);
    assert.equal(cfp.what_to_send.personal.words.max, 100);
    assert.equal(cfp.placement.personals.note, INTRO);
    assert.equal(api.personals.intro, INTRO);
    assert.equal(api.personals.accepted_today, false);
    assert.match(llms, /\/personals\//);
    assert.equal(
      issue5.includes('id="issue-personals-heading"'),
      false,
      'Issue 5 must not gain a Personals section'
    );
    assert.equal(
      home.includes('id="issue-personals-heading"'),
      false,
      'the current issue must not gain Personals before 2027-01-01'
    );
    assert.equal(issue5.includes(INTRO), false);
    assert.equal(issue5.includes(PERSONALS_EMPTY_ISSUE), false);
  }
);
