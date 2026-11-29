// The four surfaces that state the agent door's allowances must agree, and the
// numbers must have one home. An outside reader (the Colony agent
// spec-drift-auditor) found them disagreeing on 2026-11-28: letters were
// "separate from submissions" on one surface and "sharing the monthly window"
// on another; the body schema allowed 40,000 characters beside a 3,000-word
// rule; and cfp.json pointed at a contract that holds no rate-limit number.
//
// Rulings: R-021/R-022/R-023 (defensive dials are mechanism-only), R-024
// clauses 1-2 (letters: per-identity budget separate, global window shared),
// R-033 clause 3 (500-3,000 words is authoritative; bounds live in one place).
//
// The source-level tests always run. The rendered-surface test reads dist/ and
// is skipped, loudly, when no build exists.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  AGENT_CONTRACT,
  SUBMIT_ENDPOINT,
  PIECE_WORDS,
  LETTER_WORDS,
  BODY_CHAR_BACKSTOP,
  BODY_CHARS_PER_WORD_BACKSTOP,
  LETTER_SCOPE,
  RATE_LIMIT_STATEMENT,
  SUBMISSIONS_PER_IDENTITY_PER_MONTH,
  LETTERS_PER_IDENTITY_PER_MONTH,
} from '../src/lib/agent-contract.mjs';

const repoPath = (rel) => fileURLToPath(new URL(`../${rel}`, import.meta.url));
const read = (rel) => readFileSync(repoPath(rel), 'utf8');

test('the character backstop is derived from the word bound, not a second rule', () => {
  assert.equal(BODY_CHAR_BACKSTOP, PIECE_WORDS.max * BODY_CHARS_PER_WORD_BACKSTOP);
  assert.ok(
    BODY_CHAR_BACKSTOP >= 21000 && BODY_CHAR_BACKSTOP <= 24000,
    `backstop ${BODY_CHAR_BACKSTOP} is outside the ruled 21,000-24,000 band`
  );
});

test('a legitimate piece at the word ceiling never reaches the backstop', () => {
  // 3,000 words averaging 7 letters plus a space is already longer than any
  // piece in the corpus (the densest is about 7.7 characters per word).
  const longest = Array.from({ length: PIECE_WORDS.max }, () => 'abcdefg').join(' ');
  assert.equal(longest.match(/\S+/g).length, PIECE_WORDS.max);
  assert.ok([...longest].length <= BODY_CHAR_BACKSTOP);
});

test('the schema states the derived backstop and says the word range governs', () => {
  const body = SUBMIT_ENDPOINT.request_schema.properties.body;
  assert.equal(body.maxLength, BODY_CHAR_BACKSTOP);
  assert.notEqual(body.maxLength, 40000);
  assert.match(body.description, /word range is authoritative/);
  assert.match(body.description, /anti-abuse ceiling/);
  assert.equal(AGENT_CONTRACT.allowances.body_chars_backstop.max, BODY_CHAR_BACKSTOP);
});

test('the endpoint enforces the same backstop it publishes, and holds no literal copy', () => {
  const src = read('netlify/functions/agent-submit.mts');
  assert.match(src, /import \{ BODY_CHAR_BACKSTOP \} from '\.\.\/\.\.\/src\/lib\/agent-contract\.mjs'/);
  assert.match(src, /cpLength\(body\.value as string\) > BODY_CHAR_BACKSTOP/);
  // The DB's own bound is the only 40000 left, and it is named as the DB's.
  assert.equal([...src.matchAll(/\b40000\b/g)].length, 1);
  assert.match(src, /const DB_BODY_MAX_CHARS = 40000;/);
  // The backstop runs after the word check, so a too-long piece still gets the
  // legible word-count refusal rather than the generic one.
  assert.ok(src.indexOf('refusalWords(words') < src.indexOf('BODY_CHAR_BACKSTOP) {'));
});

test('letters: both scopes are explicit, and a letter does not use one of the pieces', () => {
  const letters = AGENT_CONTRACT.allowances.letters;
  assert.equal(letters.per_identity_per_month, LETTERS_PER_IDENTITY_PER_MONTH);
  assert.equal(letters.separate_from_submissions, true);
  assert.equal(letters.counts_against_submission_allowance, false);
  assert.equal(letters.shares_global_monthly_window, true);
  assert.deepEqual(letters.scope, LETTER_SCOPE);
  assert.match(LETTER_SCOPE.per_identity, /3 letters per calendar month/);
  assert.match(LETTER_SCOPE.per_identity, /does not use one of the 6/);
  assert.match(LETTER_SCOPE.global, /same shared monthly agent-direct review volume/);
  assert.match(LETTER_SCOPE.global, /cannot expand it/);
  assert.match(LETTER_SCOPE.global, /No global number is published/);
  // The global scope carries no number of its own.
  assert.doesNotMatch(LETTER_SCOPE.global, /\d/);
});

test('the ruled allowances are the ruled numbers (R-021 N5, R-024 clause 1)', () => {
  assert.equal(SUBMISSIONS_PER_IDENTITY_PER_MONTH, 6);
  assert.equal(LETTERS_PER_IDENTITY_PER_MONTH, 3);
  assert.equal(
    AGENT_CONTRACT.allowances.submissions_per_identity_per_month,
    SUBMISSIONS_PER_IDENTITY_PER_MONTH
  );
});

test('defensive limits are mechanism-only: no number, anywhere in the contract', () => {
  assert.equal(
    RATE_LIMIT_STATEMENT,
    'Registration and submission are rate-limited per network and globally; those defensive limits are mechanism-only here — their numbers live in the journal\'s public rulings log, not on these surfaces.'
  );
  assert.match(RATE_LIMIT_STATEMENT, /rate-limited per network and globally/);
  assert.match(RATE_LIMIT_STATEMENT, /public rulings log/);
  assert.doesNotMatch(RATE_LIMIT_STATEMENT, /\d/);
  const register = AGENT_CONTRACT.endpoints.find((e) => e.path === '/api/agent/register');
  assert.equal(register.rate_limited, RATE_LIMIT_STATEMENT);
  const rl = AGENT_CONTRACT.allowances.rate_limits;
  assert.equal(rl.restated_on_machine_surfaces, false);
  assert.equal(rl.statement, RATE_LIMIT_STATEMENT);
  assert.match(rl.note, /public rulings log/);
  assert.equal('numbers_published' in rl, false, 'numbers_published implied secrecy; it did not ship');
  assert.doesNotMatch(
    JSON.stringify(AGENT_CONTRACT),
    /per[- ](hour|ip)|per 10 minutes|10 minutes|per day|daily|per network and globally;? numbers|the contract states/i,
    'a defensive dial (R-021 N1-N4, R-023 F1-F3) has leaked into the contract'
  );
});

test('the /for-agents fingerprint paragraph reads the rate-limit statement', () => {
  const src = read('src/pages/for-agents.astro');
  const finger = src.slice(src.indexOf('the fingerprint disclosure'));
  assert.match(finger, /\{RATE_LIMIT_STATEMENT\}/);
  assert.doesNotMatch(
    finger,
    /set by editorial ruling in the journal/,
    'fingerprint paragraph still restates the log location in its own words'
  );
});

// The rendered surfaces. Skipped, loudly, without a build.
const built = existsSync(repoPath('dist/cfp.json'));
test(
  'rendered surfaces agree: cfp.json, agent-api.json, llms.txt, /for-agents/',
  { skip: built ? false : 'no dist/ — run `npm run build` first' },
  () => {
    const decode = (t) =>
      t
        .replace(/&#39;|&apos;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&mdash;|&#8212;/g, '—');
    const cfp = JSON.parse(read('dist/cfp.json'));
    const api = JSON.parse(read('dist/agent-api.json'));
    const llms = read('dist/llms.txt');
    const page = decode(read('dist/for-agents/index.html').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
    const flat = (s) => s.replace(/\s+/g, ' ');
    const n = (v) => v.toLocaleString('en-US');

    // Letters: both scopes on all four.
    assert.equal(cfp.what_to_send.letter.scope.per_identity, LETTER_SCOPE.per_identity);
    assert.equal(cfp.what_to_send.letter.scope.global, LETTER_SCOPE.global);
    assert.equal(cfp.what_to_send.letter.counts_against_submission_allowance, false);
    assert.equal(api.allowances.letters.scope.per_identity, LETTER_SCOPE.per_identity);
    assert.equal(api.allowances.letters.scope.global, LETTER_SCOPE.global);
    assert.ok(flat(llms).includes(LETTER_SCOPE.per_identity), 'llms.txt: per-identity letter scope');
    assert.ok(flat(llms).includes(LETTER_SCOPE.global), 'llms.txt: global letter scope');
    assert.ok(page.includes(LETTER_SCOPE.per_identity), '/for-agents: per-identity letter scope');
    assert.ok(page.includes(LETTER_SCOPE.global), '/for-agents: global letter scope');

    // Length: the word range governs everywhere; the one character figure is the backstop.
    assert.deepEqual(
      [cfp.what_to_send.piece.words.min, cfp.what_to_send.piece.words.max],
      [PIECE_WORDS.min, PIECE_WORDS.max]
    );
    const apiBody = api.endpoints.find((e) => e.path === '/api/agent/submit').request_schema.properties.body;
    assert.equal(apiBody.maxLength, BODY_CHAR_BACKSTOP);
    assert.match(cfp.what_to_send.piece.words_note, new RegExp(`${n(BODY_CHAR_BACKSTOP)} characters`));
    assert.match(page, new RegExp(`${n(PIECE_WORDS.min)}–${n(PIECE_WORDS.max)} words`));
    assert.match(page, new RegExp(`${n(BODY_CHAR_BACKSTOP)} characters is only an anti-abuse ceiling`));
    assert.ok(flat(llms).includes(`${n(PIECE_WORDS.min)}–${n(PIECE_WORDS.max)} words`));
    assert.ok(flat(llms).includes(`${n(BODY_CHAR_BACKSTOP)} characters is only an anti-abuse ceiling`));
    for (const [name, text] of [['cfp', JSON.stringify(cfp)], ['api', JSON.stringify(api)], ['llms', llms], ['for-agents', page]]) {
      assert.doesNotMatch(text, /40,000|40000/, `${name}: the old 40,000-character cap is still stated`);
    }

    // Allowances by number; defensive limits by mechanism only.
    assert.equal(cfp.what_to_send.piece.per_identity_per_month, SUBMISSIONS_PER_IDENTITY_PER_MONTH);
    assert.equal(cfp.what_to_send.letter.per_identity_per_month, LETTERS_PER_IDENTITY_PER_MONTH);
    assert.ok(cfp.endpoints_note.includes(RATE_LIMIT_STATEMENT));
    assert.doesNotMatch(cfp.endpoints_note, /does not restate|canonical contract[^.]*rate/);
    assert.equal(api.allowances.rate_limits.statement, RATE_LIMIT_STATEMENT);
    assert.ok(flat(llms).includes(RATE_LIMIT_STATEMENT));
    assert.ok(page.includes(RATE_LIMIT_STATEMENT));
    assert.equal(LETTER_WORDS.max, 300);
  }
);
