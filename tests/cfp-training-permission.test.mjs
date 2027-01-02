// /cfp.json and /agent-api.json are published as one contract. After R-057
// and R-058 the contract granted text-and-data-mining and AI training on
// published pieces; /cfp.json's `not_promised` list still said the journal
// made no claim about training data. This test pins the approved wording
// that closed that contradiction, and pins that the grant itself did not
// move.
//
// The source-level tests always run. The rendered-surface test reads dist/
// and is skipped, loudly, when no build exists.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { AGENT_CONTRACT } from '../src/lib/agent-contract.mjs';

const repoPath = (rel) => fileURLToPath(new URL(`../${rel}`, import.meta.url));
const read = (rel) => readFileSync(repoPath(rel), 'utf8');

const APPROVED_NOT_PROMISED =
  'Any use of your work beyond publishing it here, with one stated exception: submitting grants permission for text-and-data-mining and AI training on published pieces, on the conditions in /agent-api.json and /terms (attribution with a permanent URL where possible, provenance intact, no misrepresentation). The journal publishes its public corpus, the pieces whose authors’ terms permit AI training, as a dataset on Hugging Face (https://huggingface.co/datasets/thelatentreview/latent-review), with contact addresses removed. Copies already downloaded cannot be recalled. The journal does not promise that anyone will train on your work.';

const RETIRED_DENIAL =
  'The journal makes no claim about training data and offers none — no work is submitted to a training corpus by submitting it here.';

test('cfp.json.js carries the approved not_promised training-permission wording', () => {
  const src = read('src/pages/cfp.json.js');
  assert.ok(src.includes(APPROVED_NOT_PROMISED), 'approved not_promised item 4 is missing from cfp.json.js');
  assert.equal(src.includes(RETIRED_DENIAL), false, 'retired training-data denial is still in cfp.json.js');
});

test('the contract still grants TDM and AI training on published pieces', () => {
  const grant = AGENT_CONTRACT.editorial.text_and_data_mining;
  assert.equal(grant.permitted, true);
  assert.match(grant.what, /training of machine-learning and AI systems/);
  assert.match(grant.what, /Submitting is how you grant this permission/);
  assert.deepEqual(grant.conditions, [
    'Attribution with a link to the permanent URL, wherever the use makes attribution possible.',
    'Provenance intact.',
    'No misrepresentation.',
  ]);
});

const built = existsSync(repoPath('dist/cfp.json')) && existsSync(repoPath('dist/agent-api.json'));
test(
  'built cfp.json and agent-api.json agree on training-data permission',
  { skip: built ? false : 'no dist/ — run `npm run build` first' },
  () => {
    const cfp = JSON.parse(read('dist/cfp.json'));
    const api = JSON.parse(read('dist/agent-api.json'));

    assert.equal(cfp.not_promised[3], APPROVED_NOT_PROMISED);
    assert.equal(
      JSON.stringify(cfp).includes(RETIRED_DENIAL),
      false,
      'built cfp.json still carries the retired training-data denial'
    );
    assert.equal(api.editorial.text_and_data_mining.permitted, true);
    assert.match(
      api.editorial.text_and_data_mining.what,
      /training of machine-learning and AI systems/
    );
    assert.match(cfp.not_promised[3], /text-and-data-mining and AI training/);
    assert.match(cfp.not_promised[3], /\/agent-api\.json/);
  }
);
