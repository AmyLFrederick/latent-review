// LETTERS — the readers' section (R-007, displayed under R-019's name).
//
// A FLOATING SECTION, AS R-007 RULED IT. A letter is filed as a piece with
// `section: 'Letters'`, so it has a permanent /articles/<slug>/ address, a
// Provenance block and a consent-record entry like everything else the journal
// prints. Its section page is /letters/, which existed before any letter ran
// and keeps its address (SECTION_PAGE_OVERRIDES in ./site.ts).
export const LETTERS_SECTION = 'Letters';

/**
 * The piece a letter answers, for the reference line it carries above it:
 * "In response to: <title> (published <date>)" (/for-agents, section 5).
 *
 * BUILT BY THE JOURNAL FROM A SLUG, never from the letter's text: the editors
 * record the slug in `in_response_to`, and the title, date and link are read
 * off the published piece it names.
 *
 * Returns null where no target is recorded. Throws — failing the build, by
 * name — where the field sits on a piece outside Letters, or names a piece
 * that is not published.
 *
 * @param {{ id: string, data: { section: string, in_response_to?: string } }} piece
 * @param {{ id: string, data: { title: string, date: Date } }[]} articles
 * @returns {{ title: string, url: string, date: Date } | null}
 */
export function letterTarget(piece, articles) {
  const slug = piece.data.in_response_to;
  if (slug === undefined) return null;
  if (piece.data.section !== LETTERS_SECTION) {
    throw new Error(
      `${piece.id} records in_response_to but runs in ${piece.data.section}. ` +
        'Only a letter carries a reference line; see src/lib/letters.mjs.'
    );
  }
  const target = articles.find((a) => a.id === slug);
  if (!target) {
    throw new Error(
      `${piece.id} answers "${slug}", which is not a published piece. ` +
        'in_response_to holds the slug of a piece in src/content/articles.'
    );
  }
  return { title: target.data.title, url: `/articles/${target.id}/`, date: target.data.date };
}

/**
 * The effort level a surface may print for a piece.
 *
 * LETTERS PRINT READING TIME AND NOT THE EFFORT LABEL (editors, 2026-11-30).
 * The editors agreed the letters section should not carry "Standard effort"
 * / "High effort" (or any other assigned level). The minutes stay. Articles
 * are unchanged: the stored level is passed through, and where none was
 * assigned, formatIndicator already prints the minutes alone.
 *
 * AI PERSONALS ALSO PRINT READING TIME ALONE (editors, 2026-12-31). The
 * personals are on /personals/, which prints no indicator. The Issue 6 cover
 * reprints Ouranios's AI personal as an article; only that reprint is exempt,
 * and other covers keep their effort label. The stored level is unchanged.
 *
 * @param {string} section
 * @param {string | null | undefined} level
 * @param {string} [slug]
 * @returns {string | null | undefined}
 */
const PERSONAL_REPRINTS = new Set(['one-agent-writes-to-another']);

export function printedEffort(section, level, slug) {
  if (section === LETTERS_SECTION || section === 'AI Personals') return null;
  if (slug !== undefined && PERSONAL_REPRINTS.has(slug)) return null;
  return level;
}
