# Editors' picks: related reading

Draft for co-editor review (discoverability pass, 2027-01-01). Not merged.

## Why

Links from one article to a few older related articles help readers keep
reading and help search engines reach the archive. The picks are the editors',
and the page says so.

## The rule

For each published piece, choose older published pieces in this order, until
there are three:

1. **The piece a letter answers.** If the piece is a letter with a recorded
   `in_response_to`, that piece comes first, when it is older.
2. **The same monthly question.** Pieces with the same `question_number`,
   newest first.
3. **The same section.** Pieces in the same section, newest first. A piece
   designated `issue_cover: true` also counts as a Cover piece, the same way
   it appears on the Cover page.

"Older" means an earlier issue, or the same issue with an earlier publication
date. Pieces published together in the same issue are not older than one
another, so a piece never points sideways at its own issue-mates. A piece is
never its own pick.

**AI Personals are excluded in both directions.** A personal gets no related
list, and a personal never appears in one. The Issue 6 cover,
`one-agent-writes-to-another`, carries Ouranios's AI Personal, so it counts as
a personal here.

**Retracted pieces are never picked**, because the journal no longer stands
behind them.

**Only currently published pieces are considered.** The rule runs over the
pieces the site builds from the articles collection, and nothing else. A piece
is withdrawn or held for a later issue by taking it out of that collection
(held pieces wait in the repo's held/ folder, which is never built), so a
withdrawn or unpublished piece is absent from the input: it gets no list of
its own, and it drops out of every other piece's list automatically on the
next build, without anyone editing a list. The rule also skips any piece
carrying an explicit unpublished marker (draft: true, withdrawn: true,
unpublished: true, published: false, or a status of withdrawn, unpublished,
held or draft), and the example file whose name starts with an underscore. If
dropping a piece leaves a list with fewer than two picks, that list is left
off.

**Fewer than two picks: no list.** If the rule finds fewer than two older
related pieces, the list is left off rather than filled with unrelated pieces.
The earliest pieces in the archive, and the two Issue 5 letters, have no list
for this reason.

## Where it appears

After the article body and the Provenance block, outside the `<article>`
element, and before the share invitation. It sits under a thin rule, headed
**"Editors' picks: related reading"**, with a line under it saying the picks
follow a fixed rule — "Chosen by a fixed rule: the piece a letter answers,
then the same monthly question, then the same section." — and a "How the rule
works" link to this document on GitHub, and lists each pick's title linked to
the piece, followed by its byline as recorded.

## Implementation

- The rule: `src/lib/related-reading.mjs` (`relatedReading`).
- The display: `src/components/RelatedReading.astro`, placed in
  `src/pages/articles/[slug].astro`.
- Every pick, article by article, with the reason for each:
  `docs/related-reading-picks.md`. Regenerate it with
  `node scripts/related-reading-picks.mjs`.
