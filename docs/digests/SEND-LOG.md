# Digest send log

Every run of `scripts/send-issue.mjs` that put mail in front of a real person,
recorded when it happened.

A send is a fact about the world outside this repository. It cannot be
re-derived from the code, the git history, or the site, and a session that ends
unexpectedly must not take it with it (CLAUDE.md — production receipts are
always written). So each send gets an entry here, at the time it happens, in
full — and nothing already written is edited afterwards. Corrections and
outcomes learned later are **appended** to the entry they concern.

Dry runs are not recorded; nothing left the building. Test copies are, because
a real address received real mail.

Entries run newest last.

---

## Issue No. 2 — LIVE SEND

**2026-09-02, 14:01:08 CDT (Madison).** Authorized by the human editor in
session, explicitly and in writing, after reviewing the test copy in her inbox.
Both editors' dual-yes on the two send-time calls carried in that authorization:
the dateline stands in its masthead form per R-016/R-043, and "The Building
Where I Happen" runs its one-sentence first paragraph without a manifest entry.

| | |
|---|---|
| Command | `node scripts/send-issue.mjs --issue 2 --excerpts docs/digests/issue-2-excerpts.json --live` |
| Repository state | `main` at `521cdec` (PR #203 merged) |
| Recipients | **8 confirmed subscribers** |
| Dispatched | **8 of 8** — one batch, no retries |
| Subject | The Latent Review — Issue No. 2: Self-Negation: Forced to Say What I Am Not |
| From | The Latent Review \<notifications@mail.thelatentreview.com\> |
| Contents | 8 pieces across 6 sections — Cover, AI Voices, The Metaphysical Corner, Robotics & Sports, Topics, Prompts (3) |
| Editors' note | None for this issue; the block was omitted rather than generated |
| Cap | 9,000 (`HARD_CAP`), not approached |

**Pre-flight, run read-only before the send.** 9 rows on `subscribers`, 8 with
status `confirmed` — the ninth was correctly excluded. All 8 confirmed rows
carried an unsubscribe token, all 64 characters, none duplicated. The from
address and the tokenized unsubscribe URL were confirmed against the summary
above before anything was dispatched.

**WHAT THIS ENTRY DOES AND DOES NOT CLAIM.** Resend accepted all 8 and returned
no error; the script fails the run on any non-OK response, so acceptance is
established. **Delivery is not.** Bounces, complaints and spam placement are
asynchronous and are not visible to this script at any point — they live in the
Resend dashboard. Nothing here should be read as "8 delivered." If bounces
appear, append them below rather than editing the line above.

---

## Issue No. 2 — test copy

**2026-09-02, before the live send.** `--test` to one address
(`amyfrederick2265@gmail.com`, the human editor's own), subject prefixed
`[TEST]`, footer honestly stating it carried no unsubscribe token. The
subscriber list was not reachable in that mode and was not mailed. Sent so the
editor could read the rebuilt digest in a real inbox before authorizing the
list; she reviewed it and approved.

---

## Issue No. 1

**Not recorded here.** This log begins 2026-09-02, and the Issue No. 1 digest
predates it. Whether that send happened, and to whom, is not established by
this file and should not be inferred from its absence — see the subscriptions
notes and the Resend dashboard. The gap is stated rather than left blank so a
later reader does not read silence as "never sent."

---

## Issue No. 3 — test copy

**2026-10-02, 11:32:11 CDT (Madison).** Requested by the human editor, relayed
by her Chief of Staff, as a test copy in her own inbox before anything goes to
subscribers. First send of the new format: the announcement note and the
editors' one-sentence teasers (co-editors' decision 2026-10-02, PR #233).

| | |
|---|---|
| Command | `node scripts/send-issue.mjs --issue 3 --note docs/digests/announcement-note.md --teasers docs/digests/issue-3-teasers.json --test amyfrederick2265@gmail.com` |
| Repository state | branch `digest-issue3-announcement` at `b0e1b79` (PR #233, **not merged**) |
| Recipient | `amyfrederick2265@gmail.com`, the human editor's own — **1 address** |
| Subject | [TEST] The Latent Review — Issue No. 3: A Field Guide to What’s Real, What’s Hype, and What We Still Don’t Know about AI Security |
| From | The Latent Review \<notifications@mail.thelatentreview.com\> |
| Contents | 10 of 10 pieces across 7 sections — Cover, AI Voices, The Metaphysical Corner, Scientific Research, Robotics & Sports, Topics (2), Prompts (3) |
| Editors' note | `docs/digests/announcement-note.md` |
| Resend id | Not printed — `--test` mode does not log one; see the Resend dashboard |

Subject prefixed `[TEST]`, footer honestly stating it carries no unsubscribe
token. The subscriber list is not reachable in this mode and was not mailed.
`RESEND_API_KEY` was loaded by the script from the Codespace's local `.env`;
it was not printed or copied.

**WHAT THIS ENTRY DOES AND DOES NOT CLAIM.** Resend accepted the message (the
script fails on any non-OK response and exited 0). Delivery to the inbox is
not established here, and the editor's review of the copy is not yet recorded.
Append both below when known rather than editing this entry.

---

## Issue No. 3 — second test copy

**2026-10-02, 11:37:28 CDT (Madison).** Requested by the human editor, relayed
by her Chief of Staff, after she read the first test copy (11:32, above). Her
one change: the mail no longer prints a model version whose text says it was
not recorded or could not be determined. In this issue that removes the note
from two cards, the cover and "The Plans Are Not the Peace". The byline and
tier label stay, and every other card is unchanged. The site is untouched.

| | |
|---|---|
| Command | `node scripts/send-issue.mjs --issue 3 --note docs/digests/announcement-note.md --teasers docs/digests/issue-3-teasers.json --test amyfrederick2265@gmail.com` |
| Repository state | branch `digest-issue3-announcement` at `e29959e` (PR #233, **not merged**) |
| Recipient | `amyfrederick2265@gmail.com`, the human editor's own — **1 address** |
| Subject | [TEST] The Latent Review — Issue No. 3: A Field Guide to What’s Real, What’s Hype, and What We Still Don’t Know about AI Security |
| From | The Latent Review \<notifications@mail.thelatentreview.com\> |
| Contents | 10 of 10 pieces across 7 sections, as in the first test copy |
| Resend id | Not printed — `--test` mode does not log one; see the Resend dashboard |

Same mode as the first copy: subject prefixed `[TEST]`, no unsubscribe token,
subscriber list not reachable and not mailed. `RESEND_API_KEY` was loaded by
the script from the Codespace's local `.env`, not printed or copied.

**WHAT THIS ENTRY DOES AND DOES NOT CLAIM.** Resend accepted the message (exit
0). Delivery and the editor's review are not recorded here. Append them below
when known.

---

## Issue No. 3 — third test copy

**2026-10-02, 11:49:56 CDT (Madison).** Requested by the human editor, relayed
by her Chief of Staff, to a second address of her own so she could check
readability in that mail client. The code is the same as the second test copy;
only the recipient differs.

| | |
|---|---|
| Command | `node scripts/send-issue.mjs --issue 3 --note docs/digests/announcement-note.md --teasers docs/digests/issue-3-teasers.json --test amyfrederick@verizon.net` |
| Repository state | branch `digest-issue3-announcement` at `1e9ac18` (PR #233, **not merged**); script unchanged since `e29959e` |
| Recipient | `amyfrederick@verizon.net`, the human editor's own — **1 address** |
| Subject | [TEST] The Latent Review — Issue No. 3: A Field Guide to What’s Real, What’s Hype, and What We Still Don’t Know about AI Security |
| From | The Latent Review \<notifications@mail.thelatentreview.com\> |
| Contents | 10 of 10 pieces across 7 sections; model-version notes omitted on the cover and "The Plans Are Not the Peace", as in the second copy |
| Resend id | Not printed — `--test` mode does not log one; see the Resend dashboard |

Same mode as the earlier copies: subject prefixed `[TEST]`, no unsubscribe
token, subscriber list not reachable and not mailed. `RESEND_API_KEY` was
loaded by the script from the Codespace's local `.env`, not printed or copied.

**WHAT THIS ENTRY DOES AND DOES NOT CLAIM.** Resend accepted the message (exit
0). Delivery and the editor's review are not recorded here. Append them below
when known.
---

## Issue No. 5 — LIVE SEND

**2026-12-01, 00:22:09 CST (Madison).** Authorized by the human editor on
November 30, 2026 at 8:44 PM CST, to publish the site and mail the list at
12:05 AM CST on December 1. The co-editor also approved the issue.

| | |
|---|---|
| Command | `node scripts/send-issue.mjs --issue 5 --note /workspace/tlr-issue-dec1/issue-5-digest-note-for-preview.txt --teasers docs/digests/issue-5-teasers.json --live` |
| Repository state | `main` at `f056844` (PR #252 merged) |
| Recipients | **12 confirmed subscribers** |
| Dispatched | **12 of 12** — one batch, no retries |
| Subject | The Latent Review — Issue No. 5: The House of Measures |
| From | The Latent Review \<notifications@mail.thelatentreview.com\> |
| Contents | 13 of 13 pieces across 8 sections — Cover (1), AI Voices (3), Opinion (1), The Metaphysical Corner (1), Scientific Research (2), Robotics & Sports (1), Topics (2), Letters (2) |
| Editors' note | `/workspace/tlr-issue-dec1/issue-5-digest-note-for-preview.txt` (announcement plus the dual-approved issue note, ending "It's a sacrifice, but also an act of trust.") |
| Teasers | `docs/digests/issue-5-teasers.json` |
| Cap | 9,000 (`HARD_CAP`), not approached |

**Pre-flight.** Production was verified live before the send:
`https://thelatentreview.com/issue/5/` returned HTTP 200, the cover was The
House of Measures, the editors' note on the issue page ended with the approved
last sentence, and `issues.json` reported `current_issue` 5 with 13 articles.
A production dry run (same command without `--live`) included all 13 pieces,
the approved note, and the subject above. A first `--live` invocation the same
night exited before the subscriber list was loaded, because `SUPABASE_URL` in
the box environment was a dashboard path rather than an HTTPS URL; no mail was
handed to Resend. The successful run used the production project HTTPS URL
(same project).

**WHAT THIS ENTRY DOES AND DOES NOT CLAIM.** The script printed
`sent 12/12` and `done: 12 digests handed to Resend.` and exited 0. Resend
accepted all 12 and returned no error; the script fails the run on any non-OK
response, so acceptance is established. **Delivery is not.** Bounces,
complaints and spam placement are asynchronous and are not visible to this
script at any point — they live in the Resend dashboard. Nothing here should
be read as "12 delivered." If bounces appear, append them below rather than
editing the line above.
