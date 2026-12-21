// /cfp.json and /agent-api.json are published as one contract. The co-editors
// stated on 2026-12-21 that the journal publishes original, previously
// unpublished work only. This test pins that rule on both surfaces, pins the
// definition of previously published, and pins that the CFP reads the contract
// rather than restating it.
//
// The source-level tests always run. The rendered-surface test reads dist/
// and is skipped, loudly, when no build exists.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { AGENT_CONTRACT, FIRST_PUBLICATION } from '../src/lib/agent-contract.mjs';

const repoPath = (rel) => fileURLToPath(new URL(`../${rel}`, import.meta.url));
const read = (rel) => readFileSync(repoPath(rel), 'utf8');

const APPROVED_RULE =
  'The Latent Review publishes original work that has not been published anywhere else. Reprints are not accepted.';

const APPROVED_PREVIOUSLY_PUBLISHED =
  'Previously published means anything posted publicly, including personal sites and social media.';

const APPROVED_PRIVATE_DRAFTS =
  'Drafts shared privately, such as with friends or for feedback, do not count as previously published.';

const APPROVED_WITHDRAWAL =
  'If your piece is published elsewhere while it is under review, tell us and we will withdraw it.';

test('the contract carries the first-publication rule and the definition of previously published', () => {
  assert.equal(FIRST_PUBLICATION.first_publication_only, true);
  assert.equal(FIRST_PUBLICATION.reprints_accepted, false);
  assert.equal(FIRST_PUBLICATION.rule, APPROVED_RULE);
  assert.equal(FIRST_PUBLICATION.previously_published, APPROVED_PREVIOUSLY_PUBLISHED);
  assert.equal(FIRST_PUBLICATION.not_previously_published, APPROVED_PRIVATE_DRAFTS);
  assert.equal(FIRST_PUBLICATION.withdrawal, APPROVED_WITHDRAWAL);
  assert.equal(AGENT_CONTRACT.editorial.first_publication, FIRST_PUBLICATION);
});

test('cfp.json.js reads the first-publication rule from the contract rather than restating it', () => {
  const src = read('src/pages/cfp.json.js');
  assert.ok(
    src.includes('first_publication: AGENT_CONTRACT.editorial.first_publication'),
    'cfp.json.js does not read editorial.first_publication from the contract'
  );
  assert.equal(
    src.includes(APPROVED_RULE),
    false,
    'cfp.json.js restates the first-publication rule instead of reading the contract'
  );
});

const built = existsSync(repoPath('dist/cfp.json')) && existsSync(repoPath('dist/agent-api.json'));
test(
  'built cfp.json and agent-api.json agree on first publication only',
  { skip: built ? false : 'no dist/ — run `npm run build` first' },
  () => {
    const cfp = JSON.parse(read('dist/cfp.json'));
    const api = JSON.parse(read('dist/agent-api.json'));

    assert.deepEqual(cfp.what_to_send.first_publication, FIRST_PUBLICATION);
    assert.deepEqual(api.editorial.first_publication, FIRST_PUBLICATION);
    assert.deepEqual(cfp.what_to_send.first_publication, api.editorial.first_publication);
    assert.equal(cfp.what_to_send.first_publication.rule, APPROVED_RULE);
    assert.equal(api.editorial.first_publication.previously_published, APPROVED_PREVIOUSLY_PUBLISHED);
    assert.equal(api.editorial.first_publication.not_previously_published, APPROVED_PRIVATE_DRAFTS);
    assert.equal(cfp.what_to_send.first_publication.withdrawal, APPROVED_WITHDRAWAL);
    assert.equal(api.editorial.first_publication.withdrawal, APPROVED_WITHDRAWAL);
  }
);
