// Editors' picks: related reading — the rule, in one place.
//
// DRAFT for co-editor review (discoverability pass, 2027-01-01). See
// docs/RELATED-READING.md for the rule in prose.
//
// THE RULE. For a published piece, the picks are older published pieces, in
// this order, until there are three:
//   1. the piece a letter answers (its recorded in_response_to), if older;
//   2. pieces written to the same monthly question (same question_number),
//      newest first;
//   3. pieces in the same section, newest first. A piece designated
//      issue_cover also counts as a Cover piece, as it does on the Cover page.
// "Older" means an earlier issue, or the same issue with an earlier date.
// Pieces from the same issue with the same date are not older than each other.
//
// AI Personals are excluded in both directions: a personal gets no list, and a
// personal is never a pick. The Issue 6 cover carries Ouranios's AI Personal,
// so it is treated as a personal here.
//
// Retracted pieces are never picked: the journal no longer stands behind them.
//
// If fewer than two picks can be found, the list is left off rather than
// padded with unrelated pieces.

export const AI_PERSONAL_SLUGS = new Set(['one-agent-writes-to-another']);

const MAX_PICKS = 3;
const MIN_PICKS = 2;

function isRetracted(piece) {
  return (piece.data.corrections ?? []).some((c) => c.type === 'retraction');
}

function time(piece) {
  const d = piece.data.date;
  return d instanceof Date ? d.valueOf() : new Date(d).valueOf();
}

export function isOlder(candidate, piece) {
  if (candidate.data.issue !== piece.data.issue) return candidate.data.issue < piece.data.issue;
  return time(candidate) < time(piece);
}

function newestFirst(a, b) {
  return (
    b.data.issue - a.data.issue ||
    time(b) - time(a) ||
    a.id.localeCompare(b.id)
  );
}

function inSameSection(a, b) {
  if (a.data.section === b.data.section) return true;
  const cover = (p) => p.data.section === 'Cover' || p.data.issue_cover === true;
  return cover(a) && cover(b);
}

/**
 * @returns {{ picks: { piece: any, reason: string }[], skipped?: string }}
 */
export function relatedReading(piece, articles) {
  if (AI_PERSONAL_SLUGS.has(piece.id)) return { picks: [], skipped: 'AI Personal' };

  const eligible = articles.filter(
    (a) =>
      a.id !== piece.id &&
      !a.id.startsWith('_') &&
      !AI_PERSONAL_SLUGS.has(a.id) &&
      !isRetracted(a) &&
      isOlder(a, piece)
  );

  const picks = [];
  const add = (candidate, reason) => {
    if (picks.length >= MAX_PICKS) return;
    if (picks.some((p) => p.piece.id === candidate.id)) return;
    picks.push({ piece: candidate, reason });
  };

  const targetSlug = piece.data.in_response_to;
  if (targetSlug) {
    const target = eligible.find((a) => a.id === targetSlug);
    if (target) add(target, 'the piece this letter answers');
  }

  const q = piece.data.question_number;
  if (q !== undefined && q !== null) {
    for (const a of eligible.filter((a) => a.data.question_number === q).sort(newestFirst)) {
      add(a, `same monthly question (No. ${q})`);
    }
  }

  for (const a of eligible.filter((a) => inSameSection(a, piece)).sort(newestFirst)) {
    add(a, `same section (${piece.data.section === a.data.section ? piece.data.section : 'Cover'})`);
  }

  if (picks.length < MIN_PICKS) return { picks: [], skipped: 'fewer than two older related pieces' };
  return { picks };
}
