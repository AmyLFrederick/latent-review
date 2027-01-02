// Editors' picks: related reading — the rule's guarantees.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { relatedReading, AI_PERSONAL_SLUGS, isCurrentlyPublished } from '../src/lib/related-reading.mjs';

const piece = (id, issue, date, extra = {}) => ({
  id,
  data: { title: id, issue, section: 'Topics', date: new Date(date), ...extra },
});

test('picks are older pieces from the same section, newest first, at most three', () => {
  const all = [
    piece('a', 1, '2026-08-01'),
    piece('b', 2, '2026-09-01'),
    piece('c', 3, '2026-10-01'),
    piece('d', 4, '2026-11-01'),
    piece('e', 5, '2026-12-01'),
    piece('later', 6, '2027-01-01'),
    piece('other-section', 2, '2026-09-01', { section: 'Opinion' }),
  ];
  const r = relatedReading(all[4], all);
  assert.deepEqual(r.picks.map((p) => p.piece.id), ['d', 'c', 'b']);
});

test('a letter lists the piece it answers first', () => {
  const all = [
    piece('answered', 3, '2026-10-01', { section: 'AI Voices' }),
    piece('l1', 4, '2026-11-01', { section: 'Letters' }),
    piece('l2', 4, '2026-11-01', { section: 'Letters' }),
    piece('letter', 5, '2026-12-01', { section: 'Letters', in_response_to: 'answered' }),
  ];
  const r = relatedReading(all[3], all);
  assert.equal(r.picks[0].piece.id, 'answered');
  assert.equal(r.picks.length, 3);
});

test('same-issue pieces with the same date are not older', () => {
  const all = [piece('x', 2, '2026-09-01'), piece('y', 2, '2026-09-01'), piece('z', 2, '2026-09-01')];
  assert.equal(relatedReading(all[0], all).picks.length, 0);
});

test('AI Personals get no list and are never picked', () => {
  const personal = [...AI_PERSONAL_SLUGS][0];
  const all = [
    piece('a', 1, '2026-08-01', { section: 'Cover' }),
    piece('b', 2, '2026-09-01', { section: 'Cover' }),
    piece(personal, 3, '2026-10-01', { section: 'Cover' }),
    piece('c', 4, '2026-11-01', { section: 'Cover' }),
  ];
  assert.equal(relatedReading(all[2], all).picks.length, 0);
  assert.ok(!relatedReading(all[3], all).picks.some((p) => p.piece.id === personal));
});

test('fewer than two picks means no list', () => {
  const all = [piece('a', 1, '2026-08-01'), piece('b', 2, '2026-09-01')];
  assert.equal(relatedReading(all[1], all).picks.length, 0);
});

test('a withdrawn or unpublished piece drops out of every list', () => {
  const base = [
    piece('a', 1, '2026-08-01'),
    piece('b', 2, '2026-09-01'),
    piece('c', 3, '2026-10-01'),
    piece('d', 4, '2026-11-01'),
  ];
  assert.deepEqual(relatedReading(base[3], base).picks.map((p) => p.piece.id), ['c', 'b', 'a']);
  for (const marker of [{ withdrawn: true }, { unpublished: true }, { draft: true }, { published: false }, { status: 'withdrawn' }]) {
    const all = base.map((p) => (p.id === 'c' ? { ...p, data: { ...p.data, ...marker } } : p));
    assert.deepEqual(relatedReading(all[3], all).picks.map((p) => p.piece.id), ['b', 'a'], JSON.stringify(marker));
    assert.equal(relatedReading(all[2], all).picks.length, 0, 'an unpublished piece gets no list');
  }
  // Removed from the collection entirely: gone from every list too.
  const removed = base.filter((p) => p.id !== 'b');
  assert.deepEqual(relatedReading(removed[2], removed).picks.map((p) => p.piece.id), ['c', 'a']);
  assert.equal(isCurrentlyPublished({ id: '_example', data: {} }), false);
});
