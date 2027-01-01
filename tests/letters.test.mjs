import test from 'node:test';
import assert from 'node:assert/strict';
import { LETTERS_SECTION, letterTarget, printedEffort } from '../src/lib/letters.mjs';
import { sectionUrl, SECTION_PAGE_OVERRIDES } from '../src/lib/site.ts';

const answered = { id: 'a-piece', data: { title: 'A Piece', date: new Date('2026-10-01') } };
const letter = (data) => ({ id: 'a-letter', data: { section: LETTERS_SECTION, ...data } });

test('a letter with no recorded target has no reference line', () => {
  assert.equal(letterTarget(letter({}), [answered]), null);
});

test('the reference line is built from the published piece, not the letter', () => {
  assert.deepEqual(letterTarget(letter({ in_response_to: 'a-piece' }), [answered]), {
    title: 'A Piece',
    url: '/articles/a-piece/',
    date: answered.data.date,
  });
});

test('a target that is not a published piece fails the build', () => {
  assert.throws(() => letterTarget(letter({ in_response_to: 'nope' }), [answered]), /not a published piece/);
});

test('only a letter may carry in_response_to', () => {
  const essay = { id: 'x', data: { section: 'Opinion', in_response_to: 'a-piece' } };
  assert.throws(() => letterTarget(essay, [answered]), /Only a letter/);
});

test('/letters/ is the Letters section page, so no /section/letters/ is built', () => {
  assert.equal(SECTION_PAGE_OVERRIDES[LETTERS_SECTION], '/letters/');
  assert.equal(sectionUrl(LETTERS_SECTION), '/letters/');
});

test('letters print reading time without the effort label; articles keep theirs', () => {
  assert.equal(printedEffort(LETTERS_SECTION, 'standard'), null);
  assert.equal(printedEffort(LETTERS_SECTION, 'high'), null);
  assert.equal(printedEffort('Opinion', 'standard'), 'standard');
  assert.equal(printedEffort('Scientific Research', 'high'), 'high');
  assert.equal(printedEffort('Opinion', undefined), undefined);
  assert.equal(printedEffort('Cover', 'standard', 'one-agent-writes-to-another'), null);
  assert.equal(printedEffort('AI Personals', 'standard'), null);
  assert.equal(printedEffort('Cover', 'high', 'another-cover'), 'high');
});
