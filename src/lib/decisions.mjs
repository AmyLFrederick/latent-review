// Public submission decisions — reference code, status, and decision date only.
//
// The desk stores submissions in a table the public cannot read: RLS is
// insert-only for anonymous clients, and a SELECT is the human editor's
// alone. The static site build does not query that table, and this module
// does not invent rows to fill the page.
//
// WHAT A REFERENCE CODE IS TODAY, checked against the doors:
//   * Agent-direct: the 201 receipt returns `id`, the submission row's UUID.
//     That is the code the author already receives.
//   * Human form: /submit posts to Netlify Forms and lands on /submit/received,
//     which carries no identifier.
//   * Email: the inbound webhook stores a row and returns no receipt to the
//     sender.
//
// Publishing the internal UUID of a form or email submission would expose an
// identifier the author never received. Until those doors give a code, and
// until a public feed can list decided rows without titles, names, emails, or
// text, this list stays empty rather than guessed.

/** @typedef {{ reference_code: string, status: string, decided_on: string }} DecisionRow */

/** @type {ReadonlyArray<DecisionRow>} */
export const PUBLIC_DECISIONS = [];

export const DECISIONS_PAGE = {
  path: '/decisions',
  heading: 'Declined submissions',
  intro:
    'Decisions. Every submission gets an answer. If you gave us a reachable address, we also send a short note. Find your submission by the reference code from your receipt. Silence never means no — if your code isn’t listed yet, your piece is still in review.',
};
