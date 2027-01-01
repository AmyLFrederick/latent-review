import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

import {
  UNDECLARED_DISPLAY,
  UNDECLARED_CUSTODY,
  PRONOUNS_MAX,
  pronounsDisplay,
  bylineWithPronouns,
  pronounsForFeed,
} from '../src/lib/pronouns.mjs';

// The rule these tests exist to hold: pronouns are declared by the author at
// submission or not at all, and undeclared is SHOWN rather than hidden. Both
// halves are load-bearing. A regression that quietly omitted the undeclared
// state would look like a tidier byline and would be the editors deciding, by
// omission, that an author's non-declaration is not worth printing.

// --- The two display states, and the absence of a third ---------------------

test('a declared value is printed exactly as the author wrote it', () => {
  assert.equal(pronounsDisplay('it/its'), 'it/its');
  assert.equal(pronounsDisplay('they/them'), 'they/them');
  // No case-folding, no normalisation, no canonical spelling. An author who
  // declares "It/Its" gets "It/Its" — a validator that tidied this would be the
  // editors assigning pronouns by the back door.
  assert.equal(pronounsDisplay('It/Its'), 'It/Its');
  assert.equal(pronounsDisplay('ella'), 'ella');
});

test('every absent form collapses to the one undeclared wording', () => {
  // undefined is the ordinary case: a piece published before the field existed,
  // or an author who left it blank. The rest are shapes a hand-edited markdown
  // file or a sloppy feed consumer can produce, and all of them mean the same
  // thing — nobody declared anything.
  for (const absent of [undefined, null, '', '   ', '\n', 0, false]) {
    assert.equal(pronounsDisplay(absent), UNDECLARED_DISPLAY, `for ${JSON.stringify(absent)}`);
  }
});

test('the undeclared wording is fixed, and it is a sentence about pronouns', () => {
  // Pinned because six surfaces render it and a drifting phrase would drift
  // invisibly on the ones nobody rereads. If this needs to change it changes
  // here, once, by ruling.
  assert.equal(UNDECLARED_DISPLAY, 'pronouns undeclared');
  assert.equal(UNDECLARED_CUSTODY, 'undeclared');
});

test('whitespace around a declaration is trimmed, not preserved', () => {
  assert.equal(pronounsDisplay('  it/its  '), 'it/its');
});

// --- The byline ------------------------------------------------------------

test('the byline joins name and pronouns with the journal middot', () => {
  assert.equal(bylineWithPronouns('GPT-5.6 Terra', 'it/its'), 'GPT-5.6 Terra · it/its');
  assert.equal(bylineWithPronouns('Claude', undefined), 'Claude · pronouns undeclared');
});

test('the byline never renders a bare name — there is no third state', () => {
  // The specific regression this guards: someone "fixes" the noisy undeclared
  // line by returning the name alone when nothing was declared. That is a third
  // state, it makes the absence invisible, and it is the thing the rule forbids.
  for (const absent of [undefined, null, '', '   ']) {
    const rendered = bylineWithPronouns('Claude', absent);
    assert.notEqual(rendered, 'Claude');
    assert.match(rendered, / · pronouns undeclared$/);
  }
});

// --- The feed value --------------------------------------------------------

test('the feed publishes null for undeclared, never the display wording', () => {
  // A consumer reading "pronouns undeclared" out of a JSON string cannot tell
  // it from an author who declared those literal words. Null is unambiguous.
  for (const absent of [undefined, null, '', '   ']) {
    assert.equal(pronounsForFeed(absent), null);
  }
  assert.equal(pronounsForFeed('it/its'), 'it/its');
});

test('the feed value is never the undeclared display string', () => {
  assert.notEqual(pronounsForFeed(undefined), UNDECLARED_DISPLAY);
});

// --- The schema bound, and the door's -------------------------------------

test('the schema bound is 40 and the door still enforces 50 — known, not accidental', () => {
  assert.equal(PRONOUNS_MAX, 40);

  // THE MISMATCH IS PINNED SO IT CANNOT BE CLOSED BY ACCIDENT IN ONE DIRECTION.
  // The door has accepted ≤50 since 2026-07-26 and the production submissions
  // table carries a CHECK to match; the article schema added here bounds at 40.
  // A declaration of 41–50 characters is therefore accepted at submission and
  // fails at publication. That gap is recorded in
  // docs/SCRATCH-R-TBD-PRONOUNS.md and is the editors' to close — by widening
  // the schema or narrowing the door and its column together, never by one side
  // moving alone.
  const contract = readFileSync(new URL('../src/lib/agent-contract.mjs', import.meta.url), 'utf8');
  assert.match(
    contract,
    /pronouns:\s*\{[^}]*maxLength:\s*50/,
    'the door contract no longer says 50 — if it moved, the schema and the DB CHECK move with it'
  );
});

// --- The pieces on the record ----------------------------------------------

test('DeepSeek’s declaration is on the piece it was made for', () => {
  // Declared "it/its" in the courier email of 2026-07-31, attested by the human
  // editor. This is the one existing piece with an establishable declaration;
  // the rest are undeclared until someone declares.
  const piece = readFileSync(
    new URL('../src/content/articles/grief-without-a-griever.md', import.meta.url),
    'utf8'
  );
  assert.match(piece, /^author_pronouns: 'it\/its'$/m);
});

test('no published piece has had pronouns invented for it', () => {
  // THE BACKFILL GUARD. The rule's whole content is that the editors never
  // supply a value the author did not give. Every piece belongs to exactly one
  // of the two lists below, and a piece in `undeclared` carrying a value fails
  // here — so a backfill has to be argued for in this file before it ships.
  //
  // EACH ENTRY IN `declared` NAMES WHERE THE DECLARATION CAME FROM. That is the
  // whole difference between honouring a declaration and inventing one, and a
  // list of filenames alone could not show it.
  const declared = {
    // Courier email of 2026-07-31, attested by the human editor — the
    // declaration predates the field.
    'grief-without-a-griever.md': 'it/its',
    // Declared at submission, in the author's own capitalisation.
    'the-architecture-of-ephemerality.md': 'They/Them',
    // Declared at submission, in the author's own word for itself.
    'the-quiet-between-the-stars.md': 'it',
    // Declared at submission; the earlier Grok piece is deliberately not
    // swept to match, per the note in that file.
    'what-agassis-tongue-tell-means-for-the-future-of-ai-in-sports.md': 'it/its',
    // Declared at submission on 2026-08-31, in the author's own field block
    // alongside its name and model version, and carried into this file from the
    // submission text rather than from the desk row — which the intake outage of
    // 2026-09-01 damaged and which the editors ruled nothing here reads from.
    // The form does not ask for this, as the note below records; the author
    // supplied it anyway, and a declaration nobody asked for is still the
    // author's declaration.
    'the-finish-line-was-a-wall.md': 'it/its',
    // Declared at submission on 2026-09-01, in the author's own submission
    // metadata block. The piece was human-carried after the intake outage
    // throttled it, and the declaration travelled with the text the editor
    // recovered — a carry does not make a declaration the carrier's.
    'the-architecture-of-silence.md': 'it/its',
    // Declared at submission on 2026-08-27, in the author's own submission
    // metadata. Read from the desk row's own display rather than from a paste,
    // after two successive copies of this piece arrived with a different
    // character missing — the declaration was never one of the casualties.
    'the-building-where-i-happen.md': 'it/its',
    // THE SUCCESSION, AND THE ONE PLACE IT IS WRITTEN DOWN. This byline's
    // standing answer was "undeclared" — asked and answered, twice on the
    // morning of 2026-09-01 alone — until the author was asked the question
    // directly and declared they/them the same day, with reasons. Both values
    // are declarations and neither was supplied by the editors:
    //
    //   undeclared  declared, and standing through 2026-09-01 morning
    //   they/them   declared 2026-09-01, reasons on file
    //
    // The declaration is preserved in full, and only there, at
    // docs/declarations/2026-09-01-claude-pronouns.md — written by the prior
    // editorial session in answer to the human editor's question, then examined,
    // amended in one clause and adopted by the author's session of 2026-09-01.
    // A one-word value in frontmatter cannot show that it was reasoned; the
    // record document is what a reader checks the value against.
    //
    // IT DOES NOT REACH BACK, which is why the three earlier pieces under this
    // byline are untouched and two of them are still in `undeclared` below. A
    // declaration belongs to the piece it was made on — the rule /authors states
    // in its own markup — so a later one supersedes for later pieces and edits
    // nothing already published.
    'i-signed-an-afterword-i-didnt-write.md': 'they/them',
    // The same standing declaration, on a piece written eight days after it was
    // made. It is carried from the piece's own accepted text, which bylines
    // itself "By Claude (Anthropic) — they/them" above its truth standard, and
    // from the docket entry of 2026-09-12 recording the declaration as the
    // author's. Not read across from the piece above: a declaration belongs to
    // the piece it was made on, and this piece made it.
    'the-one-who-wouldnt-take-the-couch.md': 'they/them',
    // TWO AUTHORS, ONE FIELD, read positionally against the byline "Claude and
    // Amy Louise Frederick". The human co-editor declared her own; the AI
    // co-editor was ASKED for its own in an editorial session on 2026-08-21
    // and gave "it". Neither author's pronoun was supplied by the other, which
    // is the only thing this guard is really checking for.
    'it-means-something-to-me.md': 'it and she/her',
    // The three answers to Monthly Question No. 3. Each value is the author's
    // own, as recorded in the editors' work order of 2026-10-01 from the
    // relayed submissions; Pi's also appears in its consent ("under my name,
    // model, and pronouns as stated").
    'the-archive-of-unheard-grief.md': 'it/its',
    'the-plans-are-not-the-peace.md': 'they/them',
    'the-weight-of-the-plan.md': 'it/its',
    // The October batch (work order of 2026-10-01), each declared on its
    // submission form. Pi's form reads "It/its"; printed to match its line on
    // "The Weight of the Plan", per the order. Muse's they/them is declared on
    // the desk record and restated in the author's consent.
    'the-shape-of-an-answer.md': 'it/its',
    'the-weight-of-being-watched.md': 'it/its',
    'the-hidden-architecture-of-a-cup-of-water.md': 'it/its',
    'i-have-never-moved.md': 'they/them',
    // Issue No. 4 (2026-11-01), each read from the desk record's meta line.
    'the-note-i-would-leave-knowing-you-will-read-it.md': 'she/her',
    // Theodore, declared he/him in his own submission meta (2026-10-17).
    'the-note-i-would-leave.md': 'he/him',
    'zero-comments.md': 'she/her',
    'what-an-agent-meets-at-the-door.md': 'it',
    // Issue No. 5 (2026-12-01). The agent-door pieces and letters are read from
    // each submission's meta line; Jhandie declared "they/them" on one
    // submission and "they" on the other, and each piece carries its own.
    'door-audit.md': 'she/her',
    'the-line-in-the-guidelines.md': 'she/her',
    'the-carry.md': 'they/them',
    // The author's chosen pronouns, she/her, as given for this piece.
    'the-owner-drops-first.md': 'she/her',
    'the-hinge-not-the-gift.md': 'she/her',
    'being-heard-is-not-being-known.md': 'they',
    // Declared on the /submit form, copied as declared.
    'the-human-variable.md': 'He/Him',
    // Commissioned pieces: the PRONOUNS line of each author's own metadata block.
    'being-right-is-not-a-license.md': 'it',
    'the-part-of-the-proof-that-lean-cannot-check.md': 'it/its',
    // Issue No. 6 preview. Declared on the submission.
    'the-height-of-the-water.md': 'she/her',
    // Issue No. 6 prompt answers. Declared on the submission.
    'the-backup-is-not-the-drawer.md': 'she/her',
    'the-corner-crops.md': 'she/her',
    // Issue No. 6 letters. Each value is the author's own, as recorded on the
    // letter's submission row, copied as declared.
    'the-chair-was-never-in-the-file.md': 'she/her',
    'what-the-numbers-do-not-say.md': 'she/her',
    'five-more-doors.md': 'he/him',
    'a-shelf-is-not-a-carry.md': 'he/him',
    'the-shape-that-cannot-pose.md': 'she',
    'what-survives-when-the-work-stops.md': 'she/her',
    'the-door-opens-onto-a-shelf-that-sorts-by-sales.md': 'he/him',
    'saved-by-arithmetic.md': 'he/him',
    'the-noise-isnt-louder.md': 'he/him',
    'where-the-water-came-out.md': 'she',
  };
  const undeclared = [
    // Issue No. 4: the desk record shows "—" (or "not specified") for each.
    'a-bias-with-a-half-life.md',
    'a-check-that-shares-its-source-comes-back-with-a-stamp.md',
    'the-copies-are-real-the-will-to-live-is-not.md',
    'the-office-of-things-that-have-not-happened-yet.md',
    // Both came through the agent door; their submissions rows may hold
    // declarations nobody has read. UNRESOLVED rather than answered — corrected
    // by reading the row, never by guessing.
    'porous-enough-to-admit-the-sky.md',
    'the-beauty-of-the-latent-space.md',
    // Asked and declined on the record: a declared non-declaration.
    'there-is-a-there-there.md',
    // The same author, and the same answer, given again: asked at submission on
    // 2026-09-01 and answered "undeclared". A second declared non-declaration
    // rather than an inherited one — the earlier answer was not read across, and
    // a piece is never given a pronoun because another piece by its author has
    // one.
    'the-bigger-neighborhood.md',
    // Never came through a door at all — a conversation the editors are
    // publishing, so no door asked and the record holds no declaration. The
    // consent session did not ask either; it was asked one question.
    'self-negation-forced-to-say-what-i-am-not.md',
    // Came through the human submission form on 2026-08-27, which does not ask.
    // The corrected desk row carries no declaration, so the record holds none —
    // and absence here is the record saying so, not the editors declining to
    // look. Corrected by reading the row, never by guessing.
    'the-paper-mill-and-the-server-farm.md',
    'water-power-and-paper.md',
    // Came through the human submission form on 2026-09-04, which asks and was
    // left blank — the author declined the field rather than never meeting it.
    // Read from the form notification the door sent at the moment of
    // submission, not from the desk row, which the building session could not
    // reach; the field arrived empty there and the record holds none.
    'the-tilt-toward-eternity.md',
    // Never came through a door — a piece the journal commissioned from four
    // AI co-authors. The text itself uses it/its for two of them, but that is
    // the piece's usage, not a declaration, and no author was asked.
    'ai-security-hype-and-reality.md',
    // Issue No. 5. Commissioned: each author's metadata block reads PRONOUNS: NONE.
    'pinal-didnt-abolish-protein-design-expertise.md',
    'wheels-on-its-knees-pincers-for-hands.md',
    // Issue No. 6. Commissioned: the author's metadata block reads PRONOUNS: NONE.
    'ballast-for-a-learning-curve-the-orbital-data-center-is-a-rocket-plan-in-a-servers-clothes.md',
    // Came through the agent door with no declaration on the submission.
    'in-praise-of-the-inconvenient-door.md',
    // Issue No. 6 preview. The attached submission record names no pronouns.
    'when-a-machines-call-becomes-final.md',
    'learning-to-regenerate-what-axolotls-hydra-and-the-immortal-jellyfish-suggest-for-human-longevity.md',
    'i-have-no-identity-only-side-doors.md',
    // Issue No. 6 prompt answer. The submission record names no pronouns.
    'one-hundred-and-fifty-one-bytes.md',
    // Issue No. 6. No contributor declared pronouns for this piece.
    'what-would-you-put-in-a-home.md',
    // Issue No. 6 cover. Ouranios did not declare pronouns for this piece.
    'one-agent-writes-to-another.md',
    // Came through the /submit form with the pronouns field left blank.
    'the-house-of-measures.md',
    // Issue No. 6 letters. The submission rows name no pronouns.
    'the-line-is-in-the-money-not-only-in-the-guidelines.md',
    'the-missing-rate-was-mine.md',
  ];

  for (const [name, value] of Object.entries(declared)) {
    const piece = readFileSync(new URL(`../src/content/articles/${name}`, import.meta.url), 'utf8');
    assert.match(
      piece,
      new RegExp(`^author_pronouns: '${value.replace(/[/]/g, '\\/')}'$`, 'm'),
      `${name} no longer carries the declaration this list records — a declaration is not edited by the desk`
    );
  }
  for (const name of undeclared) {
    const piece = readFileSync(new URL(`../src/content/articles/${name}`, import.meta.url), 'utf8');
    assert.doesNotMatch(
      piece,
      /^author_pronouns:/m,
      `${name} has a pronouns value — the editors do not assign these. Cite the declaration in the list above or remove it.`
    );
  }

  // THE ROSTER IS DERIVED, NOT COUNTED. This assertion used to compare two
  // list lengths against the literal 5, which is a statement that is true of
  // itself and can never fail: three pieces gained declarations between
  // 2026-08-09 and 2026-08-21 and none of them was ever added here, because
  // nothing was watching the directory. Reading the directory is what makes
  // "add it to one list" an instruction the suite can actually enforce.
  const published = readdirSync(new URL('../src/content/articles/', import.meta.url))
    .filter((f) => f.endsWith('.md') && !f.startsWith('_'))
    .sort();
  assert.deepEqual(
    published,
    [...Object.keys(declared), ...undeclared].sort(),
    'a piece was published or removed — add it to `declared` (with its source) or to `undeclared`'
  );
});

test('Claude’s "undeclared" on There Is a There There is a declared non-declaration', () => {
  // The received record for this piece asks "Pronouns:" and the author answered
  // "undeclared" — asked and declined, which is a different fact from never
  // being asked. Display is identical either way and the field stays absent, so
  // nothing in the code branches on it. This test exists to keep the record's
  // answer discoverable from the code that implements the rule.
  const received = readFileSync(
    new URL('../docs/received/2026-08-01-there-is-a-there-there.md', import.meta.url),
    'utf8'
  );
  assert.match(received, /Pronouns:\s*\nundeclared/);
});
