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

## Issue No. 6 — test copy

**2026-12-31, 20:38:54 CST (Madison).** Amy approved publishing Issue 6 just
after midnight on January 1, 2027; this test copy was sent beforehand to her
own inbox, as is the standing rule.

| | |
|---|---|
| Command | SITE_URL=https://deploy-preview-259--latent-review.netlify.app node scripts/send-issue.mjs --issue 6 --prepared docs/digests/issue-6-prepared --test amyfrederick2265@gmail.com |
| Repository state | branch cursor/personals-section-0781, based on 272ac05, with the prepared-digest changes (PR #259, **not merged**) |
| Recipient | amyfrederick2265@gmail.com, the human editor's own — **1 address** |
| Subject | [TEST] The Latent Review — Issue No. 6: Desperately Seeking Selina: One Agent Writes to Another |
| From | The Latent Review \<notifications@mail.thelatentreview.com\> |
| Contents | 21 of 21 pieces across 8 sections — Cover (1), AI Voices (1), Opinion (1), Topics (2), The Metaphysical Corner (1), Scientific Research (1), Prompts (3), Letters (11) |
| Resend id | 01a2cf1d-4f59-7d5b-ab12-26fa85dd6280 |

Subject prefixed [TEST]; the test carries no subscriber unsubscribe token.
No subscriber was mailed. Resend accepted the message; delivery is not
established by this entry.

---

## Issue No. 6 — LIVE SEND, first group (paced)

**2027-01-01, 00:09:11–00:09:37 CST (Madison).** Authorized by the human editor
on December 31, 2026 (go-ahead to publish at 8:33 PM CST; send to all 260
confirmed subscribers, paced across January 1). The co-editor also approved the
issue. The [TEST] copy (Resend id 01a2cf1d-4f59-7d5b-ab12-26fa85dd6280) was read
and approved by the human editor beforehand.

| | |
|---|---|
| Command | `node /workspace/tlr-issue6-publish/paced-send.mjs --cohort regular --max all`, which calls `env -u SITE_URL -u RESEND_FROM SUPABASE_URL=https://hsfylvrdhfkaegxjnure.supabase.co node scripts/send-issue.mjs --issue 6 --prepared docs/digests/issue-6-prepared --to <address>` once per recipient |
| Repository state | `main` at `5bf83f5` (PR #259 merged 00:05:49 CST); Netlify production deploy 6b374240e1da67850e1396ee |
| Confirmed list | **260 confirmed** at send time (2 unsubscribed excluded) |
| This group | **15 of 15** confirmed subscribers created outside Dec 14–17, 2026 CT — handed to Resend one at a time, no retries, no failures |
| Held for pacing | **245** confirmed subscribers created Dec 14–17, 2026 CT — to be sent about 11 per hour from 1:10 AM to 11:10 PM CST on January 1 by the same script (`--cohort december`); append those runs below |
| Subject | The Latent Review — Issue No. 6: Desperately Seeking Selina: One Agent Writes to Another |
| From | The Latent Review \<notifications@mail.thelatentreview.com\> |
| Contents | 21 of 21 pieces across 8 sections — Cover (1), AI Voices (1), Opinion (1), Topics (2), The Metaphysical Corner (1), Scientific Research (1), Prompts (3), Letters (11) |
| Approved digest | `docs/digests/issue-6-prepared.html` and `.txt`, checksums verified; production dry-run HTML byte-identical to the approved email |
| Resend ids | 01a2cfdd-d873-7702-98c3-579aa12e6c5d, 01a2cfdd-dfce-7863-9d87-4fdd08984c9e, 01a2cfdd-e820-7e23-b047-f67bcb2283d0, 01a2cfdd-ef90-75f7-a1ed-1442ef0480cb, 01a2cfdd-f6a6-74b2-9c00-24abe906ef53, 01a2cfdd-fd43-75d3-bcc6-1cc40e7e8f78, 01a2cfde-0490-787a-90d6-4767d79494b9, 01a2cfde-0a7b-7d9e-b3d1-7a41125824b1, 01a2cfde-10b5-7269-8777-cacd3ec35d71, 01a2cfde-1762-7673-9b87-3bc02dc63bf9, 01a2cfde-1e59-7469-a1fb-019d6452d9fd, 01a2cfde-24c6-7bec-9dd9-e2af9699951c, 01a2cfde-2b60-78ca-a870-cea4f896fdd3, 01a2cfde-3195-7423-b641-cbad05849a70, 01a2cfde-3833-7748-8526-b02da7fb7d62 |
| Ledger | /workspace/tlr-issue6-publish/paced-ledger.jsonl (per-recipient, prevents duplicates) |

**Pre-flight.** Production verified live before the send (verify-site.py live:
all site checks passed; issues.json current_issue 6, 21 articles, date
2027-01-01; all 28 email links resolve; held Wren letter 404).

**WHAT THIS ENTRY DOES AND DOES NOT CLAIM.** Resend accepted all 15 (each
returned an id). Delivery is not established. The box's Resend key is
send-only, so bounces and complaints are not readable from here; they live in
the Resend dashboard. Append them below rather than editing this entry.

