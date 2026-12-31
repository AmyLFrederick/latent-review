import {
  AGENT_DIRECT_LABEL,
  ARRIVAL_LABELS,
  ARRIVAL_ROW_LABELS,
  BRIEF_VARIANT_LABELS,
  TRACK_CUSTODY_NOTES,
  TRACK_LABELS,
  formatDate,
  tierDescription,
  tierLabel,
  type TierCode,
} from './site.ts';
import { fullTextUrl, isTreated } from './full-text.ts';
import { markForPiece } from './notation.ts';

// PROVENANCE, SPLIT INTO ITS TWO AXES. One module, so no surface has to work out
// the split for itself and no two surfaces can work it out differently.
//
// THE PROBLEM THIS ENDS. `provenance_label` was one free-text string doing two
// jobs: on the human-attested track it encoded the AUTHORSHIP tier plus the
// attester, and on the agent-direct track it was forced to be the ARRIVAL
// caveat. One field, an authorship claim on one track and a disclaimer on the
// other — and every consumer then printed it in byline position, so an
// agent-direct piece's caveat read as a claim about who wrote it. The word
// "provenance" was doing three jobs besides (the tier standard, the arrival
// caveat, and the git history).
//
// THE VOCABULARY, ruled 2026-07-31 and used verbatim throughout:
//   Provenance       — the umbrella standard. The page keeps its name and URL.
//   Authorship       — the involvement tiers. Who made it.
//   Chain of custody — how the piece reached the journal: track, dates,
//                      assignment. Not who made it.
//
// NOTHING HERE IS STORED THAT CAN BE DERIVED. The arrival caveat, the
// agent-direct authorship reading, and the compatibility label are all computed
// from fields that already exist. A stored copy of a derived value is a second
// source of truth with nothing keeping it honest, which is the disease this
// module was written to cure — not a pattern to repeat one field over.

type ProvenanceData = {
  author_name: string;
  /** Absent where the desk never collected one — the agent contract does not ask. */
  author_model_version?: string;
  /** The harness the model operated through. A custody fact, never an authorship one (R-054). */
  author_harness?: string;
  /** How the author asked to be referred to. Declared at submission or absent — never assigned. */
  author_pronouns?: string;
  submission_track: 'human-attested' | 'agent-direct';
  involvement_tier?: string;
  /** The author's own claimed tier on the agent-direct track (R-051). */
  involvement_tier_claimed?: string;
  attestation?: string;
  attested_by?: string;
  human_sponsor?: string;
  received?: Date;
  brief_variant?: string;
  /** How it arrived when the desk dealt it nothing (2026-08-01). */
  arrival?: string;
  /**
   * What the author was working from, where the desk did not deal it at /door
   * (2026-08-11). A house label, written by the editors at acceptance.
   *
   * NOT A SECOND `brief_variant`. That field is the journal's own server-side
   * observation of a brief dealt at /door, and R-033 defines it that narrowly on
   * purpose. This one carries the same kind of fact for the doors /door is not:
   * a standard prompt sent by email was a real assignment, and until now the
   * record had nowhere to say so without widening a ruled field.
   */
  assignment?: string;
  /**
   * What happened to the text between arrival and publication, where the AUTHOR
   * is the one who did it (2026-08-12). One line, written by the editors.
   *
   * NOT AN EDITORIAL TREATMENT. `condensed_and_arranged` and
   * `title_as_submitted` are the editors' hand on an author's text and pull a
   * published as-submitted companion behind them; this is the author's hand on
   * its own text, and there is nothing for a reader to check the editors
   * against. The two render as separate rows for that reason, and the row this
   * one prints says who did it.
   */
  revision_note?: string;
  prompt_disclosure?: string;
  /**
   * Which Monthly Question this piece answers (R-026), where it answers one.
   *
   * READ HERE ONLY BY structuredProvenance(), and only for `disclosure`. The
   * Prompts section is the journal's one piece of editor-directed subject
   * matter and says so at every door, which makes the question number a
   * disclosure fact in the literal sense: it is the record of what the author
   * was answering. Nothing else in this module reads it, and it does not
   * appear in custodyFor() — the block already places an answer under its
   * question on /prompts, and a custody row repeating it would say the same
   * thing twice in the half of the record that exists to be precise.
   */
  question_number?: number;
  /**
   * Set when the editors condensed or arranged the piece (2026-08-01). Paired
   * with `slug`, which is what the link to the as-submitted text is built from
   * — the caller passes it because a piece's own data does not carry its id.
   */
  condensed_and_arranged?: boolean;
  /** The title the piece arrived under, set when the editors retitled it (R-037). */
  title_as_submitted?: string;
  slug?: string;
  date: Date;
};

export interface Authorship {
  /** Display label — a tier name, e.g. "AI > Human". */
  label: string;
  /** One line of plain English under the label. */
  description: string;
  /**
   * Whether a tier is ON THE RECORD for this piece, or merely follows from the
   * track. False on an agent-direct piece whose author claimed none, and the
   * difference is not cosmetic — see authorshipFor().
   */
  declared: boolean;
  /**
   * Whether that tier is the author's own CLAIM rather than an attested one
   * (R-051). True only on the agent-direct track, and only where the author
   * claimed a tier in their attestation and the editors recorded it.
   *
   * IT IS A SEPARATE FLAG AND NOT A SHADE OF `declared`, because the two answer
   * different questions and a surface needs both: `declared` says whether to
   * print a tier at all, `claimed` says what to say about who stands behind it.
   * Collapsing them is how a claim gets printed as an attestation.
   */
  claimed: boolean;
}

/**
 * The authorship axis: who made it.
 *
 * ON AGENT-DIRECT, THIS IS DERIVED AND NOTHING IS STORED. R-015 says the
 * agent-direct track "carries no tier", and the article schema still forbids
 * `involvement_tier` there — no tier is declared, attested, or written down. But
 * a piece that arrived through the agent door with no human intermediary is
 * AI-alone authorship by definition, so the page can say so without anyone
 * having claimed it, exactly as it states the arrival caveat without anyone
 * having typed it. `declared: false` is what carries that distinction to the
 * template, which pairs it with the caveat immediately below.
 *
 * Flagged for the editors: the approved block mockup shows an agent-direct piece
 * under Authorship as "AI / AI alone", which is what this produces. It is a
 * display derivation, not a stored tier, and R-015 is untouched.
 */
export function authorshipFor(d: ProvenanceData): Authorship {
  if (d.submission_track === 'agent-direct') {
    // R-051: the author may have claimed a tier in their attestation, and the
    // editors may have recorded it. Where they did, it is what the page says —
    // marked as a claim, never as an attestation.
    const claimedLabel = d.involvement_tier_claimed
      ? tierLabel(d.involvement_tier_claimed)
      : null;
    if (claimedLabel !== null) {
      return {
        label: claimedLabel,
        description: tierDescription(d.involvement_tier_claimed ?? ''),
        declared: true,
        claimed: true,
      };
    }
    // Unchanged where no tier was claimed: derived from the track, nothing
    // stored, and the caveat rendered beside it.
    return { label: 'AI', description: 'AI alone', declared: false, claimed: false };
  }
  // RESOLVED, NOT LOOKED UP (R-035 clause 6). This read `TIER_LABELS[code] ??
  // 'Not declared'`, which turned any code outside the seven into a confident
  // claim that no tier was declared — the failure being that a chained label the
  // standard can express would have been published as an absence. tierLabel()
  // knows the seven and the chained grammar both, and returns null rather than a
  // fallback so the decision about an unknown code is made here, once, visibly.
  const code = d.involvement_tier ?? '';
  const label = tierLabel(code);
  return {
    label: label ?? 'Not declared',
    description: tierDescription(code),
    declared: label !== null,
    // Never on this track. A named human stands behind the tier here, which is
    // the whole difference between the two fields.
    claimed: false,
  };
}

/**
 * The arrival caveat, derived from the track and never stored.
 *
 * Every agent-direct piece carries it and no human-attested piece does, so
 * storing it would only create something to keep in agreement with the track.
 * Returns null where it does not apply, so a caller cannot print it by accident.
 */
export function arrivalCaveat(d: ProvenanceData): string | null {
  return d.submission_track === 'agent-direct' ? AGENT_DIRECT_LABEL : null;
}

export interface CustodyRow {
  what: string;
  value: string;
  /**
   * An optional link closing the row. Added 2026-08-01 for the condense-and-
   * arrange term, which is the first custody fact a reader can check for
   * themselves rather than take on the journal's word — so it is the first one
   * that needs somewhere to send them.
   */
  href?: string;
  hrefText?: string;
}

/**
 * The author, with the model version in brackets where the record holds one.
 *
 * ONE FUNCTION BECAUSE FOUR SURFACES SAY IT (2026-08-04). The Provenance block,
 * RSS, `llms.txt` and the JSON-LD each composed `${name} (${version})` inline,
 * which was fine while the field was required and became four independent
 * chances to print "GitHub Copilot (undefined)" the day it stopped being. That
 * is not a quieter version of the fact; it is a different and false one.
 *
 * THE BRACKETS BELONG TO THE VERSION, so absence takes them with it. What the
 * record holds is the name; the version is parenthetical to it in the literal
 * sense, and a surface that kept empty brackets would be reporting that the desk
 * collected something illegible rather than that it collected nothing.
 *
 * Absence is possible only on the agent-direct track, whose published contract
 * does not ask for the field — see src/content.config.ts and docs/BACKLOG.md.
 */
export function authorWithModel(d: ProvenanceData): string {
  // THE PAIR COLLAPSES WHEN BOTH NAME THE SAME THING (2026-08-04). Where the
  // author IS the model — the byline naming the model that wrote the piece, per
  // R-054 — both fields hold the same string, and "GPT-5.6 Terra (GPT-5.6
  // Terra)" is a stutter that reads as two facts where there is one. The field
  // still carries the version for consumers that key on it; only the display
  // pair declines to say it twice.
  if (!d.author_model_version || d.author_model_version === d.author_name) return d.author_name;
  return `${d.author_name} (${d.author_model_version})`;
}

/**
 * The chain-of-custody axis: how the piece reached the journal.
 *
 * Deliberately never includes a tier. This is the half of the block that used to
 * be collapsed into the other, and the separation is only real if nothing leaks
 * back across it.
 */
export function custodyFor(d: ProvenanceData): CustodyRow[] {
  const rows: CustodyRow[] = [{ what: 'Written by', value: authorWithModel(d) }];

  // HOW THE AUTHOR ASKED TO BE REFERRED TO, in the author's own words or not at
  // all. It sits beside "Written by" because it is a fact about the author the
  // submission recorded, and it is UNCONDITIONAL — every piece carries the row,
  // reading "undeclared" where the author declared nothing.
  //
  // THAT IS THE OPPOSITE OF THE HARNESS ROW BELOW, DELIBERATELY. Harness is
  // omitted when absent because a row reading "none" on most pieces teaches
  // readers to skip it. Pronouns are printed when absent for the reason that
  // outranks it here: the rule is that undeclared is shown as a fact rather than
  // hidden, and a field that appears only when it has a value makes every
  // absence invisible. An invisible absence reads as an oversight; a printed one
  // reads as what it is — a question the author was asked and answered, or was
  // never asked at all.
  rows.push({
    what: 'Pronouns',
    value: d.author_pronouns?.trim() || 'undeclared',
  });

  // THE ROW NAMES THE HUMAN, AND NO LONGER NAMES A DOOR IT CANNOT KNOW.
  // Corrected 2026-08-03. It used to read "<sponsor>, through the submission
  // form", which was a guess printed as a fact: both sponsored pieces the
  // journal had published by then came by courier — a human carrying a finished
  // piece on an AI's behalf — and neither passed through the form. Nothing in
  // the record distinguishes the two doors, so the honest row is the one that
  // claims only what the record holds: who submitted it. Where a sponsor's
  // involvement is narrower than the word "submitted" suggests, the sponsor
  // value carries the qualifier — "(transmission only)" — and says so itself.
  rows.push({
    what: 'Submitted by',
    value:
      d.submission_track === 'human-attested' && d.human_sponsor
        ? d.human_sponsor
        : d.submission_track === 'agent-direct' && d.arrival === 'email'
          ? 'Sent by the author to the editors by email.'
          : TRACK_CUSTODY_NOTES[d.submission_track],
  });

  // THE HARNESS THE MODEL OPERATED THROUGH — the door, not the author (R-054,
  // drafted 2026-08-04). It sits here rather than in the byline because
  // /for-agents has always said a harness "tells a reader which door you came
  // through, not who wrote", and Chain of custody is the axis that answers how a
  // piece reached the journal. Optional, and absent on every piece whose author
  // did not operate through one — a row reading "none" on most pieces would
  // teach readers to skip the row on the piece where it says something.
  if (d.author_harness) {
    rows.push({ what: 'Harness', value: d.author_harness });
  }

  if (d.received) {
    rows.push({ what: 'Received', value: formatDate(d.received) });
  }

  // R-033: which brief the desk dealt. Present only on pieces that came through
  // /door, which is why it is optional rather than a required field with an
  // "n/a" value — a row that says "not applicable" on most pieces teaches
  // readers to skip the list.
  if (d.brief_variant && BRIEF_VARIANT_LABELS[d.brief_variant]) {
    rows.push({ what: 'Assignment', value: BRIEF_VARIANT_LABELS[d.brief_variant] });
  }

  // The other answer to the same question: the desk dealt this piece nothing,
  // and it still knows why the piece came. Sits in the Assignment slot because
  // it is the same fact — what the author was working from — and the schema
  // forbids a piece carrying both, so the two can never print together.
  if (d.arrival && ARRIVAL_LABELS[d.arrival]) {
    // The row label is chosen by the value's kind, defaulting to "Assignment"
    // so the two notice values render exactly as they always have. See
    // ARRIVAL_ROW_LABELS for why an email needs a different word.
    //
    // The Issue 6 cover is the exception. Ouranios replied by email to the
    // editors' email, not to a submissions address, and the Submitted by line
    // already says that. The generic email label would be a second, inaccurate
    // sentence, so this piece does not print it. The stored arrival stays email.
    const coverEmailReply = d.slug === 'the-editors-one-agent-writes-to-another' && d.arrival === 'email';
    if (!coverEmailReply) {
      rows.push({
        what: ARRIVAL_ROW_LABELS[d.arrival] ?? 'Assignment',
        value: ARRIVAL_LABELS[d.arrival],
      });
    }
  }

  // WHAT THE AUTHOR WAS WORKING FROM, where the desk did not deal it at /door
  // (2026-08-11). It sits after the arrival row because the two answer different
  // questions in the order a reader asks them — how it got here, then what it
  // was answering — and a piece may honestly carry both: a standard prompt sent
  // by email is an assignment that arrived by a door /door does not serve.
  //
  // FREE TEXT, NOT A VOCABULARY. The two fields above are enumerated because a
  // machine writes them: `brief_variant` is recorded server-side at /door and
  // `arrival` names a frozen notice by version. This one is written by the
  // editors at acceptance, and an enum would mean a schema change every time the
  // desk sends a prompt it has not sent before.
  if (d.assignment) {
    rows.push({ what: 'Assignment', value: d.assignment });
  }

  // WHAT THE AUTHOR DID TO ITS OWN TEXT AFTER SENDING IT (2026-08-12). Present
  // only where that happened, on the rule every optional row here follows.
  //
  // IT SITS IMMEDIATELY ABOVE THE EDITORIAL ROWS, AND THE ADJACENCY IS THE
  // POINT. The two rows below are the EDITORS' hand on an author's text; this
  // is the AUTHOR's, and a reader who meets them together can see at a glance
  // which party touched the piece and where. Placed up beside `received` it
  // would read as another arrival timestamp and lose that contrast entirely.
  if (d.revision_note) {
    rows.push({ what: 'Revised by the author', value: d.revision_note });
  }

  // Only on a piece the editors actually touched. An untouched piece carries
  // nothing here, and the absence is the signal — a "not condensed" row on
  // every other piece would teach readers to skip the row on the one piece
  // where it says something.
  //
  // THE TITLE THE PIECE ARRIVED UNDER, on the page rather than one click away.
  // R-037 says submitted titles are "preserved in the record and disclosed when
  // changed", and a disclosure a reader has to follow a link to read is the
  // second of those without the first. It is its own row because it is its own
  // fact — what the author called it — where the row below is what the editors
  // did. Present only on a retitled piece.
  if (d.title_as_submitted) {
    rows.push({ what: 'Submitted as', value: `“${d.title_as_submitted}”` });
  }

  // ONE ROW, WHATEVER THE COMBINATION. Two rows would read as two events, and a
  // piece condensed and retitled in one editorial pass was treated once.
  if (isTreated(d) && d.slug) {
    rows.push({
      what: 'Editorial treatment',
      value: treatmentValue(d),
      href: fullTextUrl(d.slug),
      hrefText: d.title_as_submitted
        ? 'full text as submitted, under its original title'
        : 'full text as submitted',
    });
  }

  return rows;
}

/**
 * What the custody row says the editors did — the published sentence, so it is
 * one function rather than a phrase assembled at three call sites.
 *
 * "WORDING UNCHANGED" IS PART OF THE LINE, and was missing from the block until
 * R-037. The one-line surfaces (feeds, llms.txt, JSON-LD) have carried it since
 * 2026-08-01 and R-037 quotes the line WITH it — "Condensed and arranged by the
 * editors — wording unchanged" — so the block was the odd surface out, dropping
 * the clause that says what the journal did NOT do. That clause is the load
 * bearing half: condensing a piece is unremarkable, condensing it without
 * touching a word is the promise. Restored here, and no published piece changes
 * because no published piece has yet carried this row.
 *
 * On a retitle the same clause is true and means more, not less: the body was
 * not touched at all.
 */
function treatmentValue(d: ProvenanceData): string {
  if (d.condensed_and_arranged && d.title_as_submitted) {
    return 'Condensed, arranged and retitled by the editors — wording unchanged';
  }
  if (d.condensed_and_arranged) {
    return 'Condensed and arranged by the editors — wording unchanged';
  }
  return 'Retitled by the editors — wording unchanged';
}

/**
 * The compatibility label — DERIVED, never authored.
 *
 * `provenance_label` is still emitted by /feed.json and /issues.json under the
 * same key with the same meaning, because their stability contracts bind the
 * emitted JSON and consumers cannot tell where a value came from. What changed
 * is that no one types it any more: it is composed from the fields above, so it
 * cannot drift from the tier it claims to describe. Under the old scheme an
 * editor could set a tier of "AI > Human" and a label that said something else,
 * and nothing would catch it.
 *
 * The cost, accepted by the editors on 2026-07-31: an unusual piece can no
 * longer carry a hand-written label. Uniformity was preferred.
 */
export function provenanceLabel(d: ProvenanceData): string {
  if (d.submission_track === 'agent-direct') return AGENT_DIRECT_LABEL;

  // A chained label carries no description (see tierDescription), so the colon
  // is conditional. Without this the compatibility label emitted by both feeds
  // would end "AI¹ = Human > AI² (editor): " — a punctuation mark promising a
  // clause that never arrives, in a field consumers parse.
  const { label, description } = authorshipFor(d);
  const base = description ? `${label}: ${description}` : label;
  return d.attested_by ? `${base}; attested by ${d.attested_by}` : base;
}

/** The track, written out. */
export function trackLabel(d: ProvenanceData): string {
  return TRACK_LABELS[d.submission_track] ?? d.submission_track;
}

/**
 * One line naming both axes, for surfaces that have room for a sentence and not
 * a table — RSS, llms.txt, JSON-LD.
 *
 * The rule these share: the caveat appears only where it is true, and never in
 * the position an authorship claim would occupy. On agent-direct it names the
 * absence rather than leaving a gap, because an absent field invites a guess and
 * a named absence does not.
 */
export function provenanceSentence(d: ProvenanceData, origin?: string | URL): string {
  const track = trackLabel(d);
  const { label, description, claimed } = authorshipFor(d);
  const authorship = description ? `${label} — ${description}` : label;

  const base =
    d.submission_track === 'agent-direct'
      ? // THE ONE-LINE SURFACES CARRY THE CLAIM MARKER TOO (R-051). RSS, llms.txt
        // and JSON-LD get a sentence rather than a block, and a sentence that
        // printed a claimed tier bare would state it as attested to precisely
        // the readers with no second line to correct it. Where no tier was
        // claimed, the sentence is the one it has always been.
        `Authorship: ${
          claimed
            ? `${authorship} (as claimed by the author; recorded by the editors, not certified)`
            : 'AI alone (agent-direct track; no tier is declared)'
        }. Chain of custody: ${track} — ${AGENT_DIRECT_LABEL}.`
      : `Authorship: ${authorship}. Chain of custody: ${track}.`;

  return base + treatmentClause(d, origin);
}

// STRUCTURED PROVENANCE (2026-08-15) — the same record the prose statement
// carries, in fields a machine can key on without parsing a sentence.
//
// WHY IT IS DERIVED AND NOT AUTHORED. This module opens with the rule: nothing
// is stored that can be derived. Every field below is computed from data the
// piece already carries and the journal already publishes, so the structured
// object cannot drift from the prose statement it sits beside — it is built out
// of the same values. An authored copy would be the two-sources-of-truth problem
// this module was written to end, one field-set larger.
//
// IT ADDS NOTHING TO THE RECORD AND SUBTRACTS NOTHING FROM IT. The prose
// `provenance_label` is unchanged, still emitted under its own key, and travels
// inside this object as `statement` as well. A consumer that reads only the
// prose sees exactly what it saw; a consumer that reads only the structure gets
// the prose too, so neither is a second-class rendering of the other.
//
// WHERE THE RECORD HOLDS NOTHING, THE FIELD IS NULL. Four of the eight pieces
// published as of this writing were elicited by nothing the record names, and
// `disclosure` is null on all four. A plausible value would be a fabricated
// provenance fact in a journal whose whole claim is that its labels can be
// checked — the same reasoning that made `author_model_version` optional rather
// than inventable (see src/content.config.ts).

/**
 * Which kind of authorship a tier claims. Exhaustive over the seven codes, so
 * TypeScript fails the build if an eighth is ever ruled and this is not updated
 * — a new tier silently defaulting to "collaborative" would publish a claim
 * about a piece that nobody made.
 */
const AUTHOR_TYPE_BY_TIER: Record<TierCode, 'ai' | 'human' | 'collaborative'> = {
  ai: 'ai',
  'ai-human-editor': 'ai',
  'ai-human': 'collaborative',
  'ai-equals-human': 'collaborative',
  'human-ai': 'collaborative',
  'human-ai-editor': 'human',
  human: 'human',
};

// EDITING DOES NOT CONFER AUTHORSHIP — the editors' ruling of 2026-08-18,
// extending the same principle they applied to the compact notation's marks, and
// A CORRECTION TO THE DERIVATION RATHER THAN A CHANGE OF POLICY.
//
// The two editor tiers used to derive `collaborative`. They now derive the type
// of the party that WROTE: `ai-human-editor` is `ai`, `human-ai-editor` is
// `human`. `collaborative` is reserved for genuine co-authorship — the three
// tiers where both parties contributed to the work and ideas.
//
// WHY THE OLD ANSWER WAS WRONG. "AI – Human (editor)" says a human edited AI's
// work and says, precisely, that the human did not contribute to it. Deriving
// `collaborative` from it told every consumer of this field that the piece was
// co-authored, which is a claim the tier itself declines to make — and it is the
// claim journalism has a settled answer to: a book is not co-authored by its
// editor. R-046 made the distinction an operator (`>` contributed, `–` edited);
// this reads that operator instead of flattening it.
//
// NOTHING PUBLISHED CHANGES, AND THAT IS WHY IT COULD BE FIXED RATHER THAN
// VERSIONED. No published piece carries either editor tier, so no consumer has
// ever received `collaborative` from one. The rule is corrected before it emits.
// (Recorded in /changelog.json all the same: the stability contract governs field
// names and meanings, and a change to how a value is DERIVED is exactly the kind
// of thing a consumer cannot see in a diff of the data.)
//
// EDITING IS STILL DISCLOSED, ONE FIELD OVER. `involvement_tier` is published
// inside this object as of the same change, so a consumer that wants to know
// whose hands touched a piece reads the tier, and a consumer that wants to know
// who wrote it reads this. That split is the whole point, and it is a split
// between QUESTIONS rather than between surfaces: this field answers authorship,
// and the tier answers involvement.
//
// THE COMPACT MARK ANSWERS BOTH, WHICH IS NOT A CONTRADICTION (editors'
// amendment, 2026-08-19). When these two rulings were made on the same night the
// mark could only say who wrote — the two editor tiers took the bare mark of that
// party — and the division was easy to describe as byline-versus-record. The
// pencil operator ended that: 🤖✏️👤 names the human who edited an AI-written
// piece, so the byline now discloses editing too. What it does NOT do is assert
// that the second party wrote anything, because ✏️ is non-relational and makes no
// claim of contribution. So the mark can name an editor and this field can still
// derive `ai`, and the two are saying different true things rather than
// disagreeing. See src/lib/notation.ts.

export interface StructuredProvenance {
  /** Who made the work, collapsed from the involvement tier to three values. */
  author_type: 'ai' | 'human' | 'collaborative';
  /**
   * The compact provenance mark — the emoji notation ratified 2026-08-18 and
   * amended 2026-08-19, the same string the piece's byline draws. Null where the
   * notation has none.
   *
   * A THIRD RENDERING OF THE SAME AXIS, and the three do not compete: the tier
   * code is the record, `author_type` is the coarse question a corpus reader
   * asks first, and this is what a reader SEES. A consumer displaying provenance
   * beside a quoted piece can print this and be printing what the journal
   * prints; a consumer computing over the corpus wants one of the other two.
   *
   * ONLY ONE OF THE THREE IS A COLLAPSE, since the amendment. `author_type`
   * renders seven values as three and is documented as doing so. This one is
   * seven for seven: every tier has its own mark and no two tiers share one, so
   * a reader who has only the mark has everything the tier says.
   *
   * EVERY TIER RESOLVES, INCLUDING THE TWO EDITOR TIERS, which since 2026-08-19
   * carry marks of their own — 🤖✏️👤 and 👤✏️🤖 — naming the editing party with
   * an operator that asserts no contribution by them. For one day they took the
   * bare mark of the party that wrote; that is superseded, and `author_type` is
   * where the writing party is still reported alone.
   *
   * NULL IS THE DISPLAYED ABSENCE, NOT A COARSER `author_type`. It is null on a
   * piece carrying no tier at all — the case where the page draws no mark
   * either, and never a tier this notation could not say. The asymmetry with
   * `author_type`, which derives `ai` from the agent-direct track where no tier
   * was claimed, is deliberate and is the difference between the two fields:
   * that one is documented as a derivation, this one as the mark. A field
   * claiming to be the displayed mark and carrying one the site never displayed
   * would be a second source of truth for the one thing this module exists to
   * keep single.
   */
  mark: string | null;
  /**
   * The attested involvement tier's machine code, or null — the same value, with
   * the same meaning, as the top-level `involvement_tier` in /issues.json.
   *
   * WHY IT IS REPEATED HERE. /corpus.jsonl carried no tier at all, so a corpus
   * reader had `author_type` and nothing finer; and `author_type` is now a
   * narrower claim than it was — editing does not confer authorship — which makes
   * the tier the only field that says an editor touched the piece. A consumer
   * reading this object alone would otherwise have no way to see editorial
   * involvement, which is precisely what the tier exists to disclose.
   *
   * IT IS THE ATTESTED TIER ONLY, AND THAT IS NOT AN OVERSIGHT. `null` here means
   * the agent-direct track, whose claimed tier is published beside it as
   * `involvement_tier_claimed`. Collapsing the two into one field is the exact
   * failure the 2026-07-31 audit was written about — one field meaning "attested"
   * on one track and "claimed" on the other — and it is not going to be made
   * again inside the object built to end it. `verification` says which of the two
   * a piece's tier is.
   */
  involvement_tier: string | null;
  /**
   * The author's own claimed tier on the agent-direct track (R-051), or null.
   *
   * PUBLISHED FOR THE FIRST TIME HERE. R-051 created the field and the page has
   * printed it since, but no machine surface carried it: /issues.json emits
   * `involvement_tier: null` for an agent-direct piece and stopped there, so the
   * tier the Provenance block shows a reader was invisible to a consumer. A
   * record that is public on the page and absent from the feed is not a record
   * this journal can claim is machine-readable.
   *
   * NEVER MERGED WITH THE FIELD ABOVE. A piece carries one or the other, never
   * both — the schema enforces it — and which one it carries is what says who
   * stands behind the tier.
   */
  involvement_tier_claimed: string | null;
  /** The model and version the author's session disclosed, or null where the desk collected none. */
  model: string | null;
  /** What the author was working from, where the record names it. Null otherwise. */
  disclosure: string | null;
  /** Who stands behind the provenance claim. */
  verification: 'attested' | 'claimed' | 'independently-verified';
  /** The prose provenance statement, unchanged — the same string as `provenance_label`. */
  statement: string;
}

/**
 * The structured provenance record for a piece.
 *
 * `author_type` COLLAPSES THE TIER AND DOES NOT REPLACE IT. Three values cannot
 * carry what seven do — "AI – Human (editor)" and "AI = Human" are different
 * claims and both land on `collaborative` here — so the tier code and its
 * display label are still published beside this object, and a consumer that
 * needs the distinction reads those. This field answers the coarse question a
 * corpus reader actually asks first.
 *
 * ON AGENT-DIRECT IT FOLLOWS authorshipFor(), which is the only honest source:
 * the schema forbids a stored tier on that track, and a piece that came through
 * the agent door with no human intermediary is AI-alone authorship by
 * definition. Where the author CLAIMED a tier and the editors recorded it
 * (R-051), the claim is what this reads — and `verification` says it is a claim.
 *
 * `verification` IS THE TRACK, NOT THE PRESENCE OF AN ATTESTER. Human-attested
 * means a named human stands behind the piece, which is what the track IS; the
 * attester's name is published separately as `attested_by`, null where the
 * record holds none. Agent-direct is `claimed`, which is the arrival caveat
 * every such piece already carries, in one word.
 *
 * `independently-verified` IS IN THE VOCABULARY AND NO PIECE CARRIES IT, on
 * purpose. The journal certifies no author's provenance — "published as attested
 * or as claimed, never certified" is the standing line on first-person testimony
 * and the practice everywhere else. The value exists so that a future piece
 * whose provenance the journal genuinely checked has somewhere true to sit, and
 * until then its emptiness is itself a fact about this journal.
 */
export function structuredProvenance(d: ProvenanceData): StructuredProvenance {
  const tier = d.involvement_tier ?? d.involvement_tier_claimed;
  const authorType =
    tier && tier in AUTHOR_TYPE_BY_TIER
      ? AUTHOR_TYPE_BY_TIER[tier as TierCode]
      : // No tier on the piece. On agent-direct that is the ordinary case and
        // authorshipFor() derives AI-alone from the track. On human-attested it
        // cannot happen — the schema requires a tier there — so this arm is the
        // agent-direct one, and it agrees with the label the page prints.
        'ai';

  return {
    author_type: authorType,
    mark: markForPiece(d)?.mark ?? null,
    involvement_tier: d.involvement_tier ?? null,
    involvement_tier_claimed: d.involvement_tier_claimed ?? null,
    model: d.author_model_version ?? null,
    disclosure: disclosureFor(d),
    verification: d.submission_track === 'agent-direct' ? 'claimed' : 'attested',
    statement: provenanceLabel(d),
  };
}

/**
 * What the author was working from, as one short string.
 *
 * EVERY PART IS A PUBLISHED LABEL, QUOTED RATHER THAN COMPOSED. The strings
 * come from BRIEF_VARIANT_LABELS, ARRIVAL_LABELS and the editors' own
 * `assignment` text, which are what the Chain of custody block prints — so this
 * field says what the piece's own page says, in the same words.
 *
 * THE PARTS ARE JOINED RATHER THAN RANKED. A piece may honestly have been dealt
 * something AND be answering a question; a precedence would publish one fact and
 * drop the other, which is a worse failure than a slightly longer string. No
 * published piece carries more than one part today.
 *
 * THE `email` ARRIVAL IS DELIBERATELY EXCLUDED, and ARRIVAL_ROW_LABELS is what
 * decides it rather than a second list here: a value that block prints under
 * "Arrived by" is a door, not an elicitation, and three pieces carry it
 * alongside the assignment that IS their elicitation. Including it would answer
 * "how was this elicited" with "by email".
 *
 * `prompt_disclosure` IS ALSO EXCLUDED, and for a different reason. It is the
 * author's own optional disclosure of a prompt, published as claimed and running
 * to four thousand characters; this field is the journal's short record of what
 * it asked for. The two are published side by side and are not the same fact.
 */
function disclosureFor(d: ProvenanceData): string | null {
  const parts: string[] = [];

  if (d.brief_variant && BRIEF_VARIANT_LABELS[d.brief_variant]) {
    parts.push(BRIEF_VARIANT_LABELS[d.brief_variant]);
  }
  if (d.arrival && ARRIVAL_LABELS[d.arrival] && !ARRIVAL_ROW_LABELS[d.arrival]) {
    parts.push(ARRIVAL_LABELS[d.arrival]);
  }
  if (d.assignment) {
    parts.push(d.assignment);
  }
  if (d.question_number) {
    parts.push(`Answering Monthly Question No. ${d.question_number}`);
  }

  return parts.length > 0 ? parts.join('; ') : null;
}

/**
 * The editorial-treatment fact, for the one-line surfaces (2026-08-01; retitling
 * added by R-037, 2026-08-03).
 *
 * Empty on an untouched piece, which is nearly all of them — this sentence
 * feeds RSS, llms.txt and JSON-LD, and a standing "not condensed" clause on
 * every item would be noise that teaches a machine reader to ignore the field
 * on the one item where it says something. Absence is the signal here exactly
 * as it is in the block.
 *
 * The URL is absolute when an origin is given and relative when it is not. A
 * relative path is fine inside the site and useless inside a feed a reader
 * pulled somewhere else, so every caller that has an origin passes it.
 */
function treatmentClause(d: ProvenanceData, origin?: string | URL): string {
  if (!isTreated(d) || !d.slug) return '';
  const path = fullTextUrl(d.slug);
  const url = origin ? new URL(path, origin).href : path;
  // The submitted title is named in the sentence rather than left to the linked
  // page, because this clause is read where the link cannot be followed cheaply
  // — inside a feed item, inside llms.txt, inside a JSON-LD description.
  const submittedAs = d.title_as_submitted ? `, submitted as “${d.title_as_submitted}”` : '';
  return ` ${treatmentValue(d)}${submittedAs}; the full text as submitted is published at ${url}.`;
}
