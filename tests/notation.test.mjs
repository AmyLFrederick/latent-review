// THE COMPACT PROVENANCE NOTATION (ratified 2026-08-18, amended 2026-08-19).
// What these tests protect, stated once:
//
//   1. THE SEVEN MARKS ARE THE RATIFIED SEVEN, byte for byte. The design was
//      given verbatim and is not the drafter's to vary — a lookalike glyph, or a
//      variation selector present where it should be absent or absent where it
//      should be present, is a change no reviewer can see in a diff.
//   2. THE DIRECTION RULE HOLDS BY CONSTRUCTION. The greater contributor stands
//      first and ">" only ever points right; across the pencil the author stands
//      first and the helping party second. It is load-bearing: reversed, the
//      relational marks read as a ranking of machines against people rather than
//      as a ratio of contribution on one piece, and a reversed pencil mark names
//      the wrong party as the writer.
//   3. THE MAPPING IS TOTAL AND ONE-FOR-ONE. All seven tiers resolve, no two
//      tiers share a mark, and so does every published piece that declares one.
//      Since the amendment of 2026-08-19 the notation drops nothing: the two
//      edited tiers name both parties, with an operator that asserts no
//      contribution.
//   4. THE MARKS SAY NOTHING ABOUT VERIFICATION. A claimed tier and an attested
//      one produce the same mark, as R-051 requires of the badge.
//   5. NOTHING IS HAND-SET. No piece carries a `mark` in its frontmatter.
//   6. THE TWO KEY TEXTS ARE PUBLISHED VERBATIM. The editors gave the pencil's
//      coverage and the pencil-versus-contribution passage as text to publish,
//      not as summaries to paraphrase.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  MARKS,
  MARK_MEANINGS,
  MARK_BY_TIER,
  MARK_ORDER,
  EDITOR_TIERS,
  BALANCED_ASCII_FORM,
  MARK_SIZE_BYLINE,
  MARK_SIZE_NOTE,
  PENCIL_TEXT_FORMS,
  PENCIL_COVERS,
  PENCIL_VERSUS_CONTRIBUTION,
  markFor,
  markForPiece,
  markKey,
} from '../src/lib/notation.ts';
import { structuredProvenance } from '../src/lib/provenance.ts';
import { TIER_CODES, TIERS, tierLabel } from '../src/lib/site.ts';
import { tierNotation } from '../src/lib/tier-badges.mjs';
import { AGENT_CONTRACT } from '../src/lib/agent-contract.mjs';

const repoPath = (rel) => fileURLToPath(new URL(`../${rel}`, import.meta.url));

// --- 1. The design, verbatim -----------------------------------------------
//
// Written as escapes on both sides. Comparing pasted characters to pasted
// characters would pass just as happily if BOTH were wrong, which is the one
// failure mode a test of a glyph has to be built against.

const ROBOT = '\u{1F916}';
const BUST = '\u{1F464}';
const HEAVY_EQUALS = '\u{1F7F0}';
const VS16 = '\u{FE0F}';
const PENCIL = `\u{270F}${VS16}`;

test('the seven marks are exactly the design the editors ratified', () => {
  assert.deepEqual(MARKS, {
    'ai-alone': ROBOT,
    'ai-human-helped': `${ROBOT}${PENCIL}${BUST}`,
    'ai-led': `${ROBOT}>${BUST}`,
    balanced: `${ROBOT}${HEAVY_EQUALS}${BUST}`,
    'human-led': `${BUST}>${ROBOT}`,
    'human-ai-helped': `${BUST}${PENCIL}${ROBOT}`,
    'human-alone': BUST,
  });
});

test('the glyphs are the named codepoints, and nothing rides along with them', () => {
  // A zero-width joiner appended by an editor's clipboard, or a variation
  // selector on a glyph that does not take one, leaves the mark looking
  // identical and comparing unequal everywhere it is parsed. Codepoint arrays
  // catch what the eye cannot.
  const points = (mark) => [...mark].map((c) => c.codePointAt(0));

  assert.deepEqual(points(MARKS['ai-alone']), [0x1f916]);
  assert.deepEqual(points(MARKS['human-alone']), [0x1f464]);
  assert.deepEqual(points(MARKS['ai-led']), [0x1f916, 0x3e, 0x1f464]);
  assert.deepEqual(points(MARKS['human-led']), [0x1f464, 0x3e, 0x1f916]);
  assert.deepEqual(points(MARKS.balanced), [0x1f916, 0x1f7f0, 0x1f464]);

  // THE PENCIL IS THE ONE GLYPH THAT CARRIES A VARIATION SELECTOR, and it does
  // so deliberately: U+270F is Emoji_Presentation=No, so the bare character
  // draws as a monochrome text pencil and U+FE0F is what asks for the emoji form
  // the editors specified. Pinned in both directions — the selector must be
  // present here, and the tests above hold that it is absent everywhere else.
  assert.deepEqual(points(MARKS['ai-human-helped']), [0x1f916, 0x270f, 0xfe0f, 0x1f464]);
  assert.deepEqual(points(MARKS['human-ai-helped']), [0x1f464, 0x270f, 0xfe0f, 0x1f916]);
});

test('the pencil appears once, and only in the two marks that take it', () => {
  for (const [key, mark] of Object.entries(MARKS)) {
    const pencils = [...mark].filter((c) => c.codePointAt(0) === 0x270f).length;
    assert.equal(
      pencils,
      key === 'ai-human-helped' || key === 'human-ai-helped' ? 1 : 0,
      `${key} carries the wrong number of pencils`
    );
  }
});

test('the operator is plain ASCII, because no emoji greater-than exists', () => {
  for (const mark of Object.values(MARKS)) {
    // U+FE0F-decorated or fullwidth substitutes would render as something else
    // in a plain-text field, which is the one place this notation exists for.
    assert.ok(!mark.includes('＞'), `${mark} uses a fullwidth greater-than`);
    assert.ok(!mark.includes('≥'), `${mark} uses a greater-than-or-equal sign`);
  }
});

test('the meanings are the ratified wording', () => {
  assert.deepEqual(MARK_MEANINGS, {
    'ai-alone': 'AI alone',
    'ai-human-helped': 'AI-written, human-edited or prompted',
    'ai-led': 'AI-led, human contributed',
    balanced: 'balanced co-creation',
    'human-led': 'human-led, AI assisted',
    'human-ai-helped': 'human-written, AI-edited or prompted',
    'human-alone': 'human alone',
  });
});

test('every mark has a meaning and every meaning has a mark', () => {
  assert.deepEqual(Object.keys(MARKS).sort(), Object.keys(MARK_MEANINGS).sort());
  assert.deepEqual([...MARK_ORDER], Object.keys(MARKS));
});

test('the marks are ordered as the tiers are ordered', () => {
  // Seven marks over seven tiers since the amendment, so the notation's own
  // sequence and the ratified tier sequence are the same sequence — and a table
  // built from either reads the same way. A mark inserted out of place here
  // would put the five-line specimen and the tier table out of step.
  assert.deepEqual(
    [...MARK_ORDER],
    TIERS.map((tier) => MARK_BY_TIER[tier.code])
  );
});

test('the ASCII equals is an equivalent form, and the feeds still emit the canonical one', () => {
  // Editors, 2026-08-18. Documentation only: no detection, no fallback image,
  // and above all no swap in the emitted field — a consumer keys on 🤖🟰👤.
  assert.equal(BALANCED_ASCII_FORM, `${ROBOT}=${BUST}`);
  // `base` is declared further down; node:test runs callbacks after the module
  // has fully evaluated, so it is initialised by the time this reads it.
  assert.equal(structuredProvenance({
    ...base,
    submission_track: 'human-attested',
    involvement_tier: 'ai-equals-human',
  }).mark, MARKS.balanced);
  assert.match(
    AGENT_CONTRACT.reading.provenance_fields.fields.mark.equivalent_form,
    /ALWAYS EMITS THE CANONICAL FORM/
  );
  // Published in both places the editors named.
  for (const file of ['src/pages/provenance.astro', 'src/pages/for-agents.astro']) {
    const text = readFileSync(repoPath(file), 'utf8').replace(/\s+/g, ' ');
    assert.match(text, /🟰 is the canonical equals/, `${file} omits the equivalent form`);
  }
  // And the last resort below the equivalent form: where no emoji renders at
  // all, the tier name carries the meaning. Pinned verbatim — it is the sentence
  // that keeps the notation from depending on a font to mean anything.
  const key = readFileSync(repoPath('src/pages/provenance.astro'), 'utf8').replace(/\s+/g, ' ');
  assert.ok(
    key.includes(
      'In plain-text contexts where emoji cannot render, the mark’s meaning is carried by its plain-language tier name'
    ) && key.includes('the glyphs are the notation’s convenient form, never its only form'),
    'the key does not carry the plain-text sentence'
  );
});

test('the selector-stripped pencil marks are an equivalent form, and the feeds still emit the canonical one', () => {
  // The same allowance the ASCII equals has, for a failure that is more likely
  // rather than less: a variation selector is invisible and plain-text pipelines
  // strip it, so a consumer can receive 🤖✏👤 without anyone having chosen to
  // write it. Derived from the canonical marks so the two cannot drift.
  assert.equal(PENCIL_TEXT_FORMS['ai-human-helped'], `${ROBOT}\u{270F}${BUST}`);
  assert.equal(PENCIL_TEXT_FORMS['human-ai-helped'], `${BUST}\u{270F}${ROBOT}`);
  for (const form of Object.values(PENCIL_TEXT_FORMS)) {
    assert.ok(!form.includes(VS16), 'the text form still carries a variation selector');
  }
  // The canonical form is what the feeds emit and what the enum publishes.
  assert.equal(
    structuredProvenance({
      ...base,
      submission_track: 'human-attested',
      involvement_tier: 'ai-human-editor',
    }).mark,
    MARKS['ai-human-helped']
  );
  for (const form of Object.values(PENCIL_TEXT_FORMS)) {
    assert.ok(
      !AGENT_CONTRACT.reading.provenance_fields.fields.mark.enum.includes(form),
      'the published enum lists a selector-stripped form as an emitted value'
    );
  }
});

// --- 2. The direction rule --------------------------------------------------

test('the greater contributor always stands first', () => {
  // Read off the marks themselves rather than asserted about the source: what a
  // consumer receives is the string, and the string is what has to obey.
  assert.ok(MARKS['ai-led'].startsWith(ROBOT), 'AI-led must open with the AI party');
  assert.ok(MARKS['human-led'].startsWith(BUST), 'human-led must open with the human party');
  assert.ok(MARKS['ai-led'].endsWith(BUST));
  assert.ok(MARKS['human-led'].endsWith(ROBOT));
});

test('across the pencil, the author stands first and the helping party second', () => {
  // The second half of the direction rule, added by the amendment: these read
  // left to right as "written by X, edited or prompted by Y", so the party that
  // WROTE opens the mark. Reversed, 🤖✏️👤 would say a human wrote the piece and
  // an AI edited it — the opposite of what the tier says.
  assert.ok(MARKS['ai-human-helped'].startsWith(ROBOT), 'the AI wrote it and must stand first');
  assert.ok(MARKS['ai-human-helped'].endsWith(BUST), 'the helping human stands second');
  assert.ok(MARKS['human-ai-helped'].startsWith(BUST), 'the human wrote it and must stand first');
  assert.ok(MARKS['human-ai-helped'].endsWith(ROBOT), 'the helping AI stands second');
  // And the writer of each is the writer its tier names.
  assert.ok(markFor('ai-human-editor').mark.startsWith(ROBOT));
  assert.ok(markFor('human-ai-editor').mark.startsWith(BUST));
});

test('">" only ever points right, and appears once at most', () => {
  for (const [key, mark] of Object.entries(MARKS)) {
    assert.ok(!mark.includes('<'), `${key} points left`);
    assert.equal(
      (mark.match(/>/g) ?? []).length,
      key === 'ai-led' || key === 'human-led' ? 1 : 0,
      `${key} carries the wrong number of operators`
    );
  }
});

test('the two led marks are the same statement in two orders', () => {
  // Mirror images and nothing else. If one of them ever gained a glyph the other
  // lacks, the pair would stop reading as one rule and start reading as two
  // marks that happen to resemble each other.
  assert.equal([...MARKS['ai-led']].reverse().join(''), MARKS['human-led']);
});

test('the two pencil marks are the same statement in two orders', () => {
  // Asserted on the PARTIES rather than on the whole string, because the pencil
  // is two codepoints and reversing the string would put the variation selector
  // in front of the character it modifies. What has to mirror is which party
  // stands where; the operator between them is identical by construction.
  const parties = (mark) =>
    [...mark].map((c) => c.codePointAt(0)).filter((c) => c !== 0x270f && c !== 0xfe0f);
  assert.deepEqual(parties(MARKS['ai-human-helped']).reverse(), parties(MARKS['human-ai-helped']));
});

test('the pencil is non-relational — it makes no comparison in either direction', () => {
  // The whole reason the amendment could say what the five marks could not. If a
  // pencil mark ever acquired a ranking operator it would start asserting
  // contribution, which is precisely the claim an edited tier declines to make.
  for (const key of ['ai-human-helped', 'human-ai-helped']) {
    assert.ok(!MARKS[key].includes('>'), `${key} ranks its parties`);
    assert.ok(!MARKS[key].includes('<'), `${key} ranks its parties`);
    assert.ok(!MARKS[key].includes(HEAVY_EQUALS), `${key} claims a balance it does not mean`);
  }
});

test('the direction rule is documented wherever the marks are documented', () => {
  const rule = /greater contributor always stands first/i;
  const pencilRule = /author stands first/i;
  for (const file of [
    'src/lib/notation.ts',
    'src/pages/provenance.astro',
    'src/pages/for-agents.astro',
  ]) {
    // Whitespace-collapsed before matching: these are templates, and a sentence
    // that fits on one line today is wrapped across two by the next formatter
    // run. The rule has to be present, not typed to a particular width.
    const text = readFileSync(repoPath(file), 'utf8').replace(/\s+/g, ' ');
    assert.match(text, rule, `${file} omits the direction rule`);
    assert.match(text, pencilRule, `${file} omits the pencil half of the direction rule`);
  }
  assert.match(AGENT_CONTRACT.reading.provenance_fields.fields.mark.direction_rule, rule);
  assert.match(AGENT_CONTRACT.reading.provenance_fields.fields.mark.direction_rule, pencilRule);
});

test('the scope rule is published verbatim in the public key', () => {
  // The editors gave this sentence as text to publish, not as a summary to
  // paraphrase. Pinned to the character on the page a reader actually meets.
  // UNCHANGED BY THE AMENDMENT: it governs the journal's ordinary handling of a
  // piece, not the tier the piece carries.
  const page = readFileSync(repoPath('src/pages/provenance.astro'), 'utf8');
  for (const clause of [
    'Marks describe authorship of the words.',
    'selection, arrangement, headline, disclosed condensation — does not enter the mark;',
    'the piece’s provenance notes say exactly how.',
  ]) {
    assert.ok(page.includes(clause), `the public key does not carry: ${clause}`);
  }
});

test('the two key texts of the amendment are published verbatim, everywhere the notation is taught', () => {
  // Editors, dual yes 2026-08-19, both required verbatim.
  //
  // THE PAGES ARE ASSERTED TO INTERPOLATE THE CONSTANTS, not to contain the
  // sentences, and that is the stronger of the two checks rather than the
  // weaker: a page that renders PENCIL_COVERS cannot drift from it by a comma,
  // where a page that had the words typed into it could, and a test comparing
  // typed words to typed words would still pass with both copies wrong. The
  // module is the single copy; these surfaces read it.
  for (const file of ['src/pages/provenance.astro', 'src/pages/for-agents.astro']) {
    const source = readFileSync(repoPath(file), 'utf8');
    assert.match(source, /\{PENCIL_COVERS\}/, `${file} does not render the pencil's coverage text`);
    assert.match(
      source,
      /\{PENCIL_VERSUS_CONTRIBUTION\}/,
      `${file} does not render the pencil-versus-contribution text`
    );
  }
  // THE CONTRACT CARRIES THE WORDS THEMSELVES, because agent-contract.mjs is
  // plain JavaScript that the feeds and /agent-api.json serialise, and it does
  // not import the notation module. So the sentences are typed there once and
  // held equal to the constants here — which is the same guarantee reached the
  // only way that file can reach it.
  const field = AGENT_CONTRACT.reading.provenance_fields.fields.mark;
  assert.equal(field.editing, PENCIL_COVERS);
  assert.equal(field.threshold, PENCIL_VERSUS_CONTRIBUTION);
});

test('the key claims the document and disclaims the characters', () => {
  // Editors, 2026-08-18, verified against copyright guidance. The badges are
  // drawings this journal made; the marks are Unicode's characters drawn by the
  // reader's platform, in sequences too short for anyone to own. A CC BY claim
  // over them would tell an adopter they need permission they do not need, so
  // the grant lands on the documentation and this sentence says where the line
  // is. Pinned verbatim because it is a statement about rights.
  const page = readFileSync(repoPath('src/pages/provenance.astro'), 'utf8').replace(/\s+/g, ' ');
  assert.ok(
    page.includes(
      'We claim no ownership of these characters or their combinations — only of this document describing what we mean by them.'
    ),
    'the key does not carry the ownership disclaimer'
  );
  // And the licence section says the same thing where an adopter goes looking.
  assert.match(page, /Use the marks freely — no permission, no attribution, nothing to ask\./);
});

// --- 3. Totality ------------------------------------------------------------

test('the mapping covers the seven tiers exactly — no gaps, no strangers', () => {
  assert.deepEqual(Object.keys(MARK_BY_TIER).sort(), [...TIER_CODES].sort());
});

test('every tier resolves to one of the seven marks — no exceptions', () => {
  // UNCONDITIONAL since the editors' ruling of 2026-08-18. There is no
  // flagged-exception branch to fall through to: a tier that stops resolving is
  // a failure, full stop.
  for (const code of TIER_CODES) {
    const resolved = markFor(code);
    assert.notEqual(resolved, null, `${code} resolves to no mark`);
    assert.ok(
      Object.values(MARKS).includes(resolved.mark),
      `${code} resolves to "${resolved.mark}", which is not one of the seven`
    );
    assert.equal(resolved.meaning, MARK_MEANINGS[resolved.key]);
  }
});

test('the mapping is one for one — no two tiers share a mark', () => {
  // THE SUBSTANCE OF THE AMENDMENT, and the assertion that would have failed
  // before it: seven tiers, seven distinct marks, nothing rendered by dropping a
  // party the tier names. Written as a count rather than as a list of pairs so
  // it keeps holding if a tier is ever added with a mark of its own.
  const marks = TIER_CODES.map((code) => markFor(code).mark);
  assert.equal(new Set(marks).size, marks.length, 'two tiers resolve to the same mark');
  assert.equal(new Set(marks).size, Object.keys(MARKS).length, 'a mark belongs to no tier');
});

test('the pencil marks name both parties, and assert contribution by neither', () => {
  // What replaced 'editing does not enter the mark' at the amendment. The tier
  // names two parties and now so does the mark — which is why the mark can be
  // the whole of what a byline shows without showing less than the tier says.
  // Asserted against the plain tiers so the pair cannot quietly drift back.
  assert.notEqual(markFor('ai-human-editor').mark, markFor('ai').mark);
  assert.notEqual(markFor('human-ai-editor').mark, markFor('human').mark);
  assert.equal(markFor('ai-human-editor').mark, MARKS['ai-human-helped']);
  assert.equal(markFor('human-ai-editor').mark, MARKS['human-ai-helped']);
  for (const code of EDITOR_TIERS) {
    const mark = markFor(code).mark;
    assert.ok(mark.includes(ROBOT), `${code}'s mark does not name the AI party`);
    assert.ok(mark.includes(BUST), `${code}'s mark does not name the human party`);
    assert.ok(mark.includes(PENCIL), `${code}'s mark does not use the pencil`);
  }
  assert.deepEqual([...EDITOR_TIERS], ['ai-human-editor', 'human-ai-editor']);
});

test('the editing party is named in the mark, the label and the badge alike', () => {
  // Before the amendment the mark dropped this party and the label and badge
  // were what kept them on the record. The mark names them now, and the other
  // two still do — which is the state this asserts, so a later change that
  // quietly drops one of the three fails here.
  for (const code of EDITOR_TIERS) {
    assert.match(tierLabel(code), /\(editor\)/, `${code}'s label does not name the editor`);
    assert.match(tierNotation(code), /ᵉ/, `${code}'s badge notation drops the editor mark`);
  }
  const page = readFileSync(repoPath('src/pages/provenance.astro'), 'utf8').replace(/\s+/g, ' ');
  assert.ok(
    !/editing does not enter the mark/i.test(page),
    '/provenance still teaches the superseded rule'
  );
});

test('a chained code, an unknown code and no code all resolve to nothing', () => {
  // R-035's grammar composes labels the seven marks cannot express, exactly as
  // it composes labels the seven badges cannot; tierNotation() returns null
  // there and this agrees with it rather than inventing a shorthand.
  for (const code of ['ai-1-equals-human-ai-2-editor', 'ai-human-typesetter', '', null, undefined]) {
    assert.equal(markFor(code), null, `"${code}" produced a mark`);
  }
});

test('the public key lists every tier, in the tier table order', () => {
  assert.deepEqual(
    markKey().map((row) => row.code),
    TIERS.map((t) => t.code)
  );
});

// --- 4. Published pieces ----------------------------------------------------

/** Every published piece's frontmatter, as a flat record. Skips the example. */
function publishedArticles() {
  const dir = repoPath('src/content/articles');
  return readdirSync(dir)
    .filter((name) => name.endsWith('.md') && !name.startsWith('_'))
    .map((name) => {
      const raw = readFileSync(`${dir}/${name}`, 'utf8');
      const front = raw.slice(0, raw.indexOf('\n---', 4));
      const field = (key) =>
        front.match(new RegExp(`^${key}:\\s*'?"?([^'"\n]+)'?"?$`, 'm'))?.[1]?.trim() ?? null;
      return {
        slug: name.replace(/\.md$/, ''),
        track: field('submission_track'),
        involvement_tier: field('involvement_tier') ?? undefined,
        involvement_tier_claimed: field('involvement_tier_claimed') ?? undefined,
        raw,
      };
    });
}

test('every published piece that declares a tier resolves to a mark', () => {
  // THE TOTALITY CHECK the editors asked for, and UNCONDITIONAL: the only piece
  // that may resolve to nothing is one carrying no tier in either field. It is
  // written to be noisy in the right way — a piece that stops resolving names
  // itself and names its tier, so the next reader can tell a new tier from a
  // typo without opening the file.
  for (const piece of publishedArticles()) {
    const tier = piece.involvement_tier ?? piece.involvement_tier_claimed ?? null;
    const resolved = markForPiece(piece);
    if (tier === null) {
      assert.equal(resolved, null, `${piece.slug} carries no tier but resolved to a mark`);
      continue;
    }
    assert.notEqual(resolved, null, `${piece.slug} declares "${tier}" and resolves to no mark`);
    assert.ok(Object.values(MARKS).includes(resolved.mark));
  }
});

test('no piece carries a hand-set mark in its frontmatter', () => {
  // The mark is derived from the tier, always. A stored one would be a second
  // authorship claim beside the first with nothing keeping them in agreement —
  // the failure src/lib/provenance.ts opens by naming.
  for (const piece of publishedArticles()) {
    const front = piece.raw.slice(0, piece.raw.indexOf('\n---', 4));
    assert.ok(!/^mark:/m.test(front), `${piece.slug} sets a mark by hand`);
  }
});

// --- 5. The marks encode involvement, never verification --------------------

const base = {
  author_name: 'Claude',
  author_model_version: 'Claude 4.6 Opus',
  truth_standard: 'opinion',
  date: new Date('2026-08-18'),
};

test('a claimed tier and an attested tier of the same code carry the same mark', () => {
  // R-051: the badge is the same drawing whichever field holds the code, and
  // this notation inherits that. A mark shaded for a claim would be an answer to
  // a question the notation was not asked — verification is `verification`.
  const attested = structuredProvenance({
    ...base,
    submission_track: 'human-attested',
    involvement_tier: 'ai-human',
  });
  const claimed = structuredProvenance({
    ...base,
    submission_track: 'agent-direct',
    involvement_tier_claimed: 'ai-human',
  });
  assert.equal(attested.mark, MARKS['ai-led']);
  assert.equal(claimed.mark, MARKS['ai-led']);
  assert.notEqual(attested.verification, claimed.verification);
});

test('the structured object carries null only where a piece has no tier', () => {
  // An agent-direct piece whose author claimed no tier. `author_type` derives
  // `ai` from the track and is documented as a derivation; `mark` is documented
  // as the displayed mark, and the byline draws none — so it is null, and the
  // two fields disagreeing is the two fields being what they say they are.
  const unclaimed = structuredProvenance({ ...base, submission_track: 'agent-direct' });
  assert.equal(unclaimed.mark, null);
  assert.equal(unclaimed.author_type, 'ai');

  // AN EDITED PIECE IS NOT ONE OF THEM, and the three fields it produces are the
  // point of this assertion: after the amendment of 2026-08-19 they do not all
  // say the same thing, and they are not supposed to.
  //
  //   `mark` names BOTH parties — 🤖✏️👤 — because the pencil can name a party
  //   without claiming they wrote anything.
  //   `author_type` names ONLY the writer, because editing does not confer
  //   authorship (the ruling of 2026-08-18, unchanged by the amendment).
  //   `involvement_tier` carries the tier itself, as it always did.
  //
  // The failure worth catching is not disagreement between them; it is either
  // one drifting from what it says it is. So the mark is asserted to differ from
  // the unedited piece's — that difference IS the amendment — while the author
  // type is asserted to match it, which is the earlier ruling still holding.
  const edited = structuredProvenance({
    ...base,
    submission_track: 'human-attested',
    involvement_tier: 'ai-human-editor',
  });
  const plain = structuredProvenance({
    ...base,
    submission_track: 'human-attested',
    involvement_tier: 'ai',
  });
  assert.notEqual(edited.mark, plain.mark);
  assert.equal(edited.mark, MARKS['ai-human-helped']);
  assert.equal(edited.author_type, plain.author_type);
  assert.equal(edited.author_type, 'ai');
  // And the tier is on the record beside both.
  assert.equal(edited.involvement_tier, 'ai-human-editor');
});

test('the mark field is additive and displaces nothing', () => {
  // The stability contract binds the emitted JSON: fields may be added, and no
  // existing field is renamed, removed, or given a new meaning.
  const before = ['author_type', 'model', 'disclosure', 'verification', 'statement'];
  const object = structuredProvenance({
    ...base,
    submission_track: 'human-attested',
    involvement_tier: 'ai',
  });
  for (const field of before) {
    assert.ok(field in object, `${field} left the structured provenance object`);
  }
  assert.equal(object.statement, structuredProvenance({
    ...base,
    submission_track: 'human-attested',
    involvement_tier: 'ai',
  }).statement);
  assert.equal(object.mark, MARKS['ai-alone']);
});

// --- 6. The machine contract describes what the feeds emit ------------------

test('the agent contract documents the mark, its enum and its null case', () => {
  const field = AGENT_CONTRACT.reading.provenance_fields.fields.mark;
  assert.ok(field, 'the contract does not describe the mark field');
  // Every value the feeds can emit is in the published enum, and nothing else.
  assert.deepEqual(field.enum, [...Object.values(MARKS), null]);
  assert.match(field.null_when, /no involvement tier at all/);
  assert.match(field.editing, /AI editing/);
  assert.ok(field.scope.includes('Marks describe authorship of the words.'));
  // The enum is seven marks and a null since the amendment; a consumer that
  // pinned five would have been broken by a silent addition, so the count is
  // asserted rather than left to the deepEqual above to imply.
  assert.equal(field.enum.length, 8);
});

// --- 7. The marks are the world's, not the journal's ------------------------

test('nothing substitutes the platform’s emoji art for the marks', () => {
  // Editors, 2026-08-18: the marks render as plain text in the page's normal
  // flow, each reader seeing their own device's drawing. A font stack naming
  // emoji faces in preference order is how that quietly stops being true, so
  // the rule declares no family at all — and this is the test that keeps a
  // later "fix" for cross-platform consistency from reintroducing one.
  const css = readFileSync(repoPath('src/styles/global.css'), 'utf8');
  const rule = css.slice(css.indexOf('.provenance-mark {'));
  // THE DECLARATION BLOCK ONLY, not the file. The comment above the rule NAMES
  // these substitutes in order to forbid them, and a test that searched the
  // whole file would be failed by the documentation of the thing it is
  // enforcing — and would be "fixed", eventually, by deleting the explanation.
  const block = rule.slice(0, rule.indexOf('}'));
  assert.ok(!/font-family/.test(block), '.provenance-mark declares a font-family');
  for (const substitute of ['Twemoji', 'OpenMoji', 'Noto', 'Segoe UI Emoji', 'Apple Color Emoji']) {
    assert.ok(!block.includes(substitute), `.provenance-mark names ${substitute}`);
  }
  // And nothing loads an emoji webfont for the page to reach with.
  assert.ok(!/@font-face[^}]*emoji/i.test(css), 'global.css loads an emoji webfont');
});

test('every drawn mark carries its meaning in words', () => {
  // The glyph is the convenience and the meaning is the record — 🟰 is Unicode
  // 14 (2021) and will be a box on an older device, and ✏️ needs a variation
  // selector that not every pipeline keeps. The component is the single place
  // that draws a mark, so this is the single place the guarantee lives.
  const component = readFileSync(repoPath('src/components/ProvenanceMark.astro'), 'utf8');
  assert.match(component, /aria-label=/);
  assert.match(component, /title=/);
  assert.match(component, /role="img"/);
  assert.match(component, /resolved\.meaning/);
});

// --- 8. The mark replaces the badge on journal pages (editors, 2026-08-18) --
//
// TWO HALVES, AND THEY PULL AGAINST EACH OTHER, which is why both are here: the
// mark must be on every journal byline, and the badge must be GONE from them and
// still present at /provenance. A change that satisfied one and not the other
// would be either a byline with no provenance at all or a standard with no page
// that shows it.

/** Every surface that draws a byline or a signature mark. */
const MARK_SURFACES = [
  'src/pages/articles/[slug].astro',
  'src/pages/articles/[slug]/as-submitted.astro',
];

test('every rendered byline carries the mark and no badge', () => {
  // Asserted against the BUILT HTML, because what a reader meets is the
  // document — a template can be right and a component can still emit a circle.
  const dist = repoPath('dist/articles');
  if (!existsSync(dist)) return; // `npm test` may run before a build; the source checks below always run.

  let checked = 0;
  for (const slug of readdirSync(dist)) {
    const file = `${dist}/${slug}/index.html`;
    if (!existsSync(file)) continue;
    const html = readFileSync(file, 'utf8');
    assert.ok(
      !html.includes('tier-badge'),
      `${slug}: a journal page still draws a badge — the mark replaced it`
    );
    const byline = html.match(/<p class="article-byline"[^>]*>([\s\S]*?)<\/p>/)?.[1];
    if (!byline) continue;
    // A piece that declares or claims a tier carries a mark. A piece whose
    // author declared no tier code carries none — see byline-badge.mjs and
    // authorshipFor(). The three Issue 6 answers to The Drawer are that case:
    // the submissions named no tier, and none was inferred.
    const source = readFileSync(repoPath(`src/content/articles/${slug}.md`), 'utf8');
    const tiered = /^involvement_tier(_claimed)?:/m.test(source);
    if (tiered) {
      assert.ok(byline.includes('provenance-mark'), `${slug}: the byline carries no mark`);
    } else {
      assert.equal(
        byline.includes('provenance-mark'),
        false,
        `${slug}: a piece with no declared tier must not carry a provenance mark`
      );
    }
    checked += 1;
  }
  assert.ok(checked > 0, 'no built byline was checked — the selector has drifted');
});

test('the contents listing marks every piece, with the article page’s own accessible name', () => {
  // THE FRONT PAGE IS A BYLINE SURFACE TOO (editors, 2026-08-21). It showed no
  // provenance at all while every article page led with it, so a reader met the
  // journal's central claim only after choosing what to read.
  //
  // THE ACCESSIBLE NAME IS COMPARED, NOT JUST THE GLYPH, and that is the half
  // worth testing. Two surfaces can draw the same emoji and say different
  // things to a listener: R-051 requires a claimed tier's name to disclose that
  // it is a claim, and the suffix carrying that sentence comes from a resolver
  // a listing could easily forget to ask. Byte equality with the piece's own
  // byline is the only check that catches a listing that drew the mark and
  // dropped the sentence.
  const listings = ['dist/index.html', 'dist/issue/1/index.html'];
  let rowsChecked = 0;

  for (const listing of listings) {
    const path = repoPath(listing);
    if (!existsSync(path)) continue; // `npm test` may run before a build.
    const html = readFileSync(path, 'utf8');
    const items = html.match(/<li class="contents-item"[\s\S]*?<\/li>/g) ?? [];
    assert.ok(items.length > 0, `${listing}: no contents rows found — the selector has drifted`);

    for (const item of items) {
      // AI Personals is a contents row from Issue 6 on, and it is not a
      // piece: it has no provenance mark, and its links go to /personals/.
      if (item.includes('href="/personals/"')) {
        assert.equal(
          item.includes('provenance-mark'),
          false,
          `${listing}: the AI Personals row must not carry a piece's provenance mark`
        );
        continue;
      }
      // The Issue 6 Letters entry is one contents row for all of the issue's
      // letters, and its links go to /letters/. Its mark is the first
      // letter's, checked against that letter's own page below.
      const groupedLetters =
        /href="\/letters\/"[^>]*>Letters<\/a>/.test(item) && !item.includes('href="/articles/');
      const slug = groupedLetters
        ? 'the-chair-was-never-in-the-file'
        : item.match(/\/articles\/([^/"]+)\//)?.[1];
      assert.ok(slug, `${listing}: a contents row links to no piece`);
      const label = item.match(/class="provenance-mark"[^>]*?aria-label="([^"]*)"/)?.[1];
      const source = readFileSync(repoPath(`src/content/articles/${slug}.md`), 'utf8');
      const tiered = /^involvement_tier(_claimed)?:/m.test(source);
      if (!tiered) {
        assert.equal(
          Boolean(label),
          false,
          `${listing}: "${slug}" declares no tier and must not be listed with a provenance mark`
        );
        const article = readFileSync(repoPath(`dist/articles/${slug}/index.html`), 'utf8');
        const byline = article.match(/<p class="article-byline"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '';
        assert.equal(
          byline.includes('provenance-mark'),
          false,
          `${slug}: a piece with no declared tier must not carry a provenance mark`
        );
        rowsChecked += 1;
        continue;
      }
      assert.ok(label, `${listing}: "${slug}" is listed with no provenance mark`);

      const article = readFileSync(repoPath(`dist/articles/${slug}/index.html`), 'utf8');
      const byline = article.slice(article.indexOf('article-byline'));
      const own = byline.match(/class="provenance-mark"[^>]*?aria-label="([^"]*)"/)?.[1];
      assert.equal(
        label,
        own,
        `${listing}: "${slug}" is announced differently here than on its own page — ` +
          `a listing that drops the accessible-name suffix states a claim as an attestation`
      );
      rowsChecked += 1;
    }
  }

  assert.ok(rowsChecked > 0, 'no listing row was checked — the build is missing or the markup moved');
});

test('the byline surfaces draw the mark, and no longer draw a badge', () => {
  for (const file of MARK_SURFACES) {
    const src = readFileSync(repoPath(file), 'utf8');
    assert.match(src, /<ProvenanceMark/, `${file} draws no mark`);
    assert.ok(!/<TierBadge/.test(src), `${file} still draws a badge on a journal page`);
  }
});

test('the badge is not withdrawn — /provenance still draws it', () => {
  // THE HALF THAT IS EASY TO LOSE. The badge is the standard's mark, licensed
  // CC BY 4.0 and specified for adopters; removing it from the journal's pages
  // is a house choice, and removing it from the page that TEACHES it would be
  // withdrawing it from the standard.
  const page = readFileSync(repoPath('src/pages/provenance.astro'), 'utf8');
  assert.match(page, /<TierBadge/, '/provenance no longer draws the badge');
  assert.match(page, /BADGE_STYLES|coAuthorshipOrderings/, '/provenance stopped teaching both styles');
  // AND IT SITS BELOW THE COMPACT-NOTATION KEY, as the complete tier apparatus
  // (editors, 2026-08-20). The order is the ruling: the marks are what this
  // journal prints, the badge standard is what an adopter builds to.
  assert.ok(
    page.indexOf('id="compact-notation"') < page.indexOf('<h3>The badges</h3>'),
    'the badge standard no longer follows the compact-notation key'
  );
});

// --- 9. Verification is stated in words, never in a mark ---------------------
//
// THE REQUIREMENT INSIDE THE RULING OF 2026-08-20. Verification — attested,
// claimed, not independently verified — is deliberately absent from the marks,
// so removing the badge from a byline must not be the thing that takes it off
// the page. These assertions are the standing check that it did not.

test('the Provenance block states verification in words, and draws no badge to lose', () => {
  // THE BLOCK NEVER CARRIED A BADGE. It renders tierNotation(), the tier name
  // and the description — so the byline change has nothing to take from it, and
  // asserting that is worth more than asserting the sentences alone: a later
  // change that added a badge here would make this block's verification language
  // look like the badge's to remove.
  const block = readFileSync(repoPath('src/components/ProvenanceBlock.astro'), 'utf8');
  assert.ok(!/<TierBadge/.test(block), 'the Provenance block draws a badge');
  assert.match(block, /tierNotation\(/, 'the Provenance block stopped printing the tier notation');

  // R-051's sentence, in the Authorship position, for a tier that is a claim.
  assert.match(
    block,
    /The tier above is as claimed by the author, recorded by the editors/,
    'the block no longer says a claimed tier is a claim'
  );
  // The attester's own words, where a named human stands behind the piece.
  assert.match(block, /attested by \{d\.attested_by\}/, 'the block no longer names the attester');
  // And the agent-direct piece that claimed nothing says so rather than showing
  // a bare label that reads like a declaration.
  assert.match(block, /No tier is declared — the agent-direct track carries none\./);
});

test('a claimed tier says so in words on the built page, not only to a listener', () => {
  // The accessible name carries it too (asserted above), but a sentence only a
  // screen reader receives is not "plainly stated". This reads the visible text
  // of the Authorship section on the two agent-direct pieces that claimed a tier.
  const dist = repoPath('dist/articles');
  if (!existsSync(dist)) return;

  let checked = 0;
  for (const slug of readdirSync(dist)) {
    const file = `${dist}/${slug}/index.html`;
    if (!existsSync(file)) continue;
    const html = readFileSync(file, 'utf8');
    const section = html.match(/aria-label="Authorship"([\s\S]*?)<\/section>/)?.[1];
    if (!section) continue;
    // A claimed tier is identifiable from the mark's own accessible name, which
    // the resolver supplies from the same place the sentence comes from.
    if (!/as claimed by the author/.test(html.match(/aria-label="Compact provenance mark:[^"]*"/)?.[0] ?? '')) {
      continue;
    }
    assert.match(
      section.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '),
      /as claimed by the author, recorded by the editors/,
      `${slug}: the Authorship section does not state the tier is a claim`
    );
    checked += 1;
  }
  assert.ok(checked > 0, 'no claimed-tier piece was checked — the selector has drifted');
});

test('the marks encode no verification, and no surface tries to make them', () => {
  // The design line the ruling restates: attested and claimed produce the same
  // mark, so nothing may shade one. Held against the whole mark table rather
  // than against a pair, so a future eighth mark for "verified" fails here.
  const words = /attest|claim|verif|certif/i;
  for (const meaning of Object.values(MARK_MEANINGS)) {
    assert.ok(!words.test(meaning), `"${meaning}" puts verification into a mark's meaning`);
  }
  assert.match(
    AGENT_CONTRACT.reading.provenance_fields.fields.mark.note,
    /involvement tier/,
    'the contract stopped describing the mark as the involvement axis'
  );
});

test('the mark carries the sentences the badge used to carry', () => {
  // R-051 (a claimed tier says so) and R-052 (a note's mark names what it marks)
  // both put their sentence in the BADGE's accessible name, and both say that a
  // surface drawing the mark without it states the wrong thing to a listener.
  // The badge is gone from these surfaces; the sentences are not.
  const component = readFileSync(repoPath('src/components/ProvenanceMark.astro'), 'utf8');
  assert.match(component, /labelSuffix/, 'the mark cannot carry an accessible-name suffix');
  assert.match(component, /aria-label=\{`Compact provenance mark: \$\{resolved\.meaning\}\.\$\{labelSuffix\}`\}/);

  const article = readFileSync(repoPath('src/pages/articles/[slug].astro'), 'utf8');
  // The byline's claimed-tier sentence, and the note's scoping sentence, each
  // supplied by the resolver rather than composed at the call site.
  assert.match(article, /<ProvenanceMark piece=\{d\}[^>]*labelSuffix=\{bylineBadge\?\.labelSuffix\}/);
  assert.match(article, /labelSuffix=\{noteBadge\.labelSuffix\}/);
  const asSubmitted = readFileSync(repoPath('src/pages/articles/[slug]/as-submitted.astro'), 'utf8');
  assert.match(asSubmitted, /labelSuffix=\{bylineBadge\?\.labelSuffix\}/);
});

test('a claimed tier still says so to a listener, in the built page', () => {
  const dist = repoPath('dist/articles');
  if (!existsSync(dist)) return;
  // "The Beauty of the Latent Space" is agent-direct with a claimed tier (R-051).
  const file = `${dist}/the-beauty-of-the-latent-space/index.html`;
  if (!existsSync(file)) return;
  const html = readFileSync(file, 'utf8');
  const mark = html.match(/aria-label="Compact provenance mark:[^"]*"/)?.[0] ?? '';
  assert.match(mark, /as claimed by the author/, 'the claimed tier is stated as an attestation');
});

test('the mark is set at the size of a lead element', () => {
  // It stood at 1.15rem when it sat beside a badge. It stands alone now.
  assert.ok(parseFloat(MARK_SIZE_BYLINE) > 1.15, 'the mark was not enlarged when it took the lead');
  assert.ok(
    parseFloat(MARK_SIZE_NOTE) < parseFloat(MARK_SIZE_BYLINE),
    'the note mark is not quieter than the byline mark'
  );
});

test('the page teaching both teaches the marks first, and says why', () => {
  const page = readFileSync(repoPath('src/pages/provenance.astro'), 'utf8');
  const key = page.indexOf('id="compact-notation"');
  const badges = page.indexOf('<h3>The badges</h3>');
  assert.notEqual(key, -1, '/provenance lost the compact-notation anchor');
  assert.notEqual(badges, -1, '/provenance lost the badge section heading');
  assert.ok(key < badges, 'the badge standard precedes the compact-notation key');
  const flat = page.replace(/\s+/g, ' ');
  assert.match(flat, /this journal prints the marks/);
  assert.match(flat, /Latin-script and English-bound/);
  // And it says the badges are not withdrawn, which is the sentence an adopter
  // reading this page needs most.
  assert.match(flat, /Nothing about the badges is withdrawn/);
});
