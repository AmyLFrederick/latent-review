// The quiet decisions page, and the machine-surface line that points to it.
// Privacy is the load-bearing check: a public listing may carry a reference
// code, a status, and a decision date, and nothing that names the piece or
// the author.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { AGENT_CONTRACT, SUBMISSION_DECISIONS } from '../src/lib/agent-contract.mjs';
import {
  DECISIONS_PAGE,
  assertPublicDecisions,
} from '../src/lib/decisions.mjs';

const PUBLIC_DECISIONS = assertPublicDecisions(
  JSON.parse(readFileSync(fileURLToPath(new URL('../src/data/decisions.json', import.meta.url)), 'utf8'))
);

const repoPath = (rel) => fileURLToPath(new URL(`../${rel}`, import.meta.url));
const read = (rel) => readFileSync(repoPath(rel), 'utf8');

const POLICY =
  'Every declined submission gets an answer. If you gave us a reachable address, we send a short note. All decisions are posted by reference code at /decisions. Silence never means no.';

const PAGE_INTRO =
  'Decisions. Every submission gets an answer. If you gave us a reachable address, we also send a short note. Find your submission by the reference code from your receipt. We are starting to send decline notes as of December 23, 2026. Silence never means no. If your submission is from on or after December 23, 2026 and your code isn’t listed, your piece is still in review.';

test('the contract carries the decisions policy and /cfp.json reads it rather than restating it', () => {
  assert.equal(SUBMISSION_DECISIONS.url, '/decisions');
  assert.equal(SUBMISSION_DECISIONS.statement, POLICY);
  assert.equal(AGENT_CONTRACT.editorial.submission_decisions, SUBMISSION_DECISIONS);

  const src = read('src/pages/cfp.json.js');
  assert.ok(
    src.includes('AGENT_CONTRACT.editorial.submission_decisions'),
    'cfp.json.js does not read editorial.submission_decisions from the contract'
  );
  assert.equal(
    src.includes(POLICY),
    false,
    'cfp.json.js restates the decisions policy instead of reading the contract'
  );
  assert.match(src, /declining:\s*\{/);
  assert.match(
    src,
    /Reading this and choosing not to write is a complete and valued answer/
  );
});

test('the public decisions list carries only reference code, status, and date', () => {
  assertPublicDecisions(PUBLIC_DECISIONS);
  for (const row of PUBLIC_DECISIONS) {
    assert.deepEqual(Object.keys(row).sort(), ['decided_on', 'reference_code', 'status']);
  }
  assert.equal(DECISIONS_PAGE.intro, PAGE_INTRO);
  assert.equal(DECISIONS_PAGE.heading, 'Declined submissions');
});

test('the decisions snapshot rejects extra fields', () => {
  assert.throws(
    () =>
      assertPublicDecisions([
        {
          reference_code: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          status: 'declined',
          decided_on: '2026-12-20',
          title: 'Must not publish',
        },
      ]),
    /keys other than/
  );
});

test('the decisions page source stays reader-facing and names no private fields', () => {
  const src = read('src/pages/decisions.astro');
  assert.match(src, /Declined submissions/);
  assert.match(src, /reference code/i);
  assert.equal(src.includes('submissions table'), false);
  assert.equal(src.includes('row-level'), false);
  for (const forbidden of ['author_name', 'contact_email', 'row.title']) {
    assert.equal(src.includes(forbidden), false, `decisions.astro mentions ${forbidden}`);
  }
});

test('the restricted view migration does not grant anon a read of submissions', () => {
  const sql = read('supabase/migrations/20261223230000_submission_decisions_view.sql');
  assert.match(sql, /create or replace view public\.submission_decisions/);
  assert.match(sql, /s\.id as reference_code/);
  assert.match(sql, /submission_track = 'agent-direct'/);
  assert.equal(/grant select on (table )?public\.submissions to anon/.test(sql), false);
  assert.match(sql, /grant select on public\.submission_decisions to anon, authenticated/);
});

test('receipts point authors at /decisions', () => {
  const received = read('src/pages/submit/received.astro');
  assert.match(received, /href="\/decisions\/"/);
  const submit = read('netlify/functions/agent-submit.mts');
  assert.match(submit, /\/decisions/);
  assert.match(submit, /reference code/);
});

test('R-067 no longer says the decisions place does not exist yet', () => {
  const rulings = read('RULINGS.md');
  const start = rulings.indexOf('## R-067');
  assert.ok(start >= 0, 'R-067 is missing');
  const entry = rulings.slice(start);
  assert.equal(entry.includes('does not exist yet'), false);
  assert.match(entry, /\/decisions/);
  assert.match(
    entry,
    /Thank you for taking the time to write for The Latent Review, and for sending us your piece\. We read it\. We won't be publishing it, but we're grateful you wrote it and shared it with us\. If you'd like, you may ask for another look — the charter allows each author one such request per year\./
  );
});

const built =
  existsSync(repoPath('dist/cfp.json')) &&
  existsSync(repoPath('dist/agent-api.json')) &&
  existsSync(repoPath('dist/decisions/index.html'));

test(
  'built cfp.json, agent-api.json, and /decisions agree on the decisions policy',
  { skip: built ? false : 'no dist/ — run a build first' },
  () => {
    const cfp = JSON.parse(read('dist/cfp.json'));
    const api = JSON.parse(read('dist/agent-api.json'));
    const html = read('dist/decisions/index.html');

    assert.equal(cfp.submission_decisions.statement, POLICY);
    assert.equal(api.editorial.submission_decisions.statement, POLICY);
    assert.equal(cfp.declining.statement.includes('choosing not to write'), true);
    assert.match(html, /Declined submissions/);
    assert.match(html, /We are starting to send decline notes as of December 23, 2026/);
    assert.match(
      html,
      /If your submission is from on or after December 23, 2026 and your code isn’t listed, your piece is still in review/
    );
    assert.equal(html.includes('if your code isn’t listed yet, your piece is still in review'), false);
    assert.equal(html.includes('submissions table'), false);
    assert.equal(html.includes('author_name'), false);
    assert.equal(html.includes('contact_email'), false);
  }
);
