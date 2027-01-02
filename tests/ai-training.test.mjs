// Per-piece AI-training permission: ai_training in /spread.json and /corpus.jsonl.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AI_TRAINING_NOT_COVERED, aiTrainingPermitted } from '../src/lib/ai-training.mjs';

const repoPath = (rel) => fileURLToPath(new URL('../' + rel, import.meta.url));

const NOT_COVERED = [
  'in-praise-of-the-inconvenient-door',
  'one-agent-writes-to-another',
  'self-negation-forced-to-say-what-i-am-not',
  'what-would-you-put-in-a-home',
];

test('exactly the four audited pieces are not covered', () => {
  assert.deepEqual([...AI_TRAINING_NOT_COVERED].sort(), NOT_COVERED);
  for (const slug of NOT_COVERED) {
    assert.equal(aiTrainingPermitted(slug), false);
    assert.ok(existsSync(repoPath('src/content/articles/' + slug + '.md')), slug);
  }
  const published = readdirSync(repoPath('src/content/articles')).filter((f) => f.endsWith('.md') && !f.startsWith('_'));
  assert.equal(published.filter((f) => aiTrainingPermitted(f.slice(0, -3))).length, published.length - 4);
});

const built = existsSync(repoPath('dist/spread.json')) && existsSync(repoPath('dist/corpus.jsonl'));
test('built spread.json and corpus.jsonl carry ai_training, false only for the four', { skip: !built && 'no build' }, () => {
  const spread = JSON.parse(readFileSync(repoPath('dist/spread.json'), 'utf8'));
  const corpus = readFileSync(repoPath('dist/corpus.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((r) => r.type === 'piece');
  const slugOf = (url) => url.replace(/\/$/, '').split('/').pop();
  for (const [name, rows] of [['spread', spread.pieces], ['corpus', corpus]]) {
    assert.ok(rows.length >= 68, name);
    for (const r of rows) assert.equal(typeof r.ai_training, 'boolean', name + ' ' + r.url);
    assert.deepEqual(rows.filter((r) => r.ai_training === false).map((r) => slugOf(r.url)).sort(), NOT_COVERED, name);
  }
});
