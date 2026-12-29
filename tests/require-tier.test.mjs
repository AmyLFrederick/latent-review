import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SUBMIT_ENDPOINT } from '../src/lib/agent-contract.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('contract requires involvement_tier and lists exactly the TIERS codes', () => {
  const schema = SUBMIT_ENDPOINT.request_schema;
  assert.ok(schema.required.includes('involvement_tier'));
  const siteCodes = [...read('src/lib/site.ts').matchAll(/\{\s*code: '([a-z-]+)',\s*label:/g)].map((m) => m[1]);
  assert.deepEqual([...schema.properties.involvement_tier.enum].sort(), [...new Set(siteCodes)].sort());
});

test('agent-submit refuses a missing tier by name', () => {
  const src = read('netlify/functions/agent-submit.mts');
  assert.match(src, /return json\(refusalInvolvementTier\(\), 400\)/);
});

test('email intake holds an undeclared tier out of new', () => {
  const src = read('netlify/functions/email-inbound.mts');
  assert.match(src, /tierRefused \? \{ status: 'under_review' \}/);
});

test('website form: the tier select is required and a script refuses a blank tier (not overridable)', () => {
  const src = read('src/pages/submit.astro');
  assert.match(src, /<select id="f-tier" name="involvement_tier" required/);
  assert.match(src, /TIER_CODES: TIERS\.map\(\(t\) => t\.code\)/);
  assert.match(src, /!TIER_CODES\.includes\(tier\.value\)\) \{\s*event\.preventDefault\(\);/);
});

test('agent door: the declared tier rides the insert, never a post-insert update', () => {
  const src = read('netlify/functions/agent-submit.mts');
  assert.match(src, /p_involvement_tier_claimed: involvementTier,/);
  // The 2026-10-25 save bug: the tier was written to the attested field after
  // the insert, which the table forbids on agent-direct rows.
  assert.doesNotMatch(src, /^\s*involvement_tier: involvementTier,/m);
});

test('the desk shows a claimed tier, marked as claimed', () => {
  const src = read('src/pages/admin.astro');
  assert.match(src, /involvement_tier_claimed/);
  assert.match(src, /<em>\(claimed\)<\/em>/);
});
