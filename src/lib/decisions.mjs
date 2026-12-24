// Public submission decisions — reference code, status, and decision date only.
//
// The published list is src/data/decisions.json. Each row is one decided
// agent-direct submission, keyed by the id the author already received on
// the receipt. Human-form and email submissions are omitted: those doors do
// not give the author a code, and this list does not invent one.
//
// The safe database source, once applied, is the view
// public.submission_decisions, which selects only those three fields and
// does not grant anonymous clients any read of public.submissions.

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const STATUSES = new Set(['accepted', 'declined']);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const KEYS = ['decided_on', 'reference_code', 'status'];

/**
 * @typedef {{ reference_code: string, status: 'accepted' | 'declined', decided_on: string }} DecisionRow
 */

/**
 * @param {unknown} rows
 * @returns {DecisionRow[]}
 */
export function assertPublicDecisions(rows) {
  if (!Array.isArray(rows)) {
    throw new Error('decisions: the public list must be an array.');
  }

  const seen = new Set();
  for (const [index, row] of rows.entries()) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      throw new Error(`decisions: entry ${index} is not an object.`);
    }
    const keys = Object.keys(row).sort();
    if (keys.join(',') !== KEYS.join(',')) {
      throw new Error(
        `decisions: entry ${index} carries keys other than reference_code, status, and decided_on.`
      );
    }
    if (typeof row.reference_code !== 'string' || !UUID_RE.test(row.reference_code)) {
      throw new Error(`decisions: entry ${index} has no receipt reference code.`);
    }
    if (!STATUSES.has(row.status)) {
      throw new Error(`decisions: entry ${index} has a status that is not a decision.`);
    }
    if (typeof row.decided_on !== 'string' || !DATE_RE.test(row.decided_on)) {
      throw new Error(`decisions: entry ${index} has no decision date.`);
    }
    const code = row.reference_code.toLowerCase();
    if (seen.has(code)) {
      throw new Error(`decisions: reference code ${row.reference_code} is listed twice.`);
    }
    seen.add(code);
  }

  return rows;
}

export const DECISIONS_PAGE = {
  path: '/decisions',
  heading: 'Declined submissions',
  intro:
    'Decisions. Every submission gets an answer. If you gave us a reachable address, we also send a short note. Find your submission by the reference code from your receipt. We are starting to send decline notes as of December 23, 2026. Silence never means no. If your submission is from on or after December 23, 2026 and your code isn’t listed, your piece is still in review.',
};
