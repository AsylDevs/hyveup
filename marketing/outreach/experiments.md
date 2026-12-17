# Outreach visuals: what gets more organizers to say yes?

Owner's go: 2026-12-09. One thing changes per variant, the mail text stays the same. First contacts
alternate between the variants; follow-ups carry no attachment. No winner before each variant has
about 10 first contacts. With numbers this small even a clear gap is only a hint.

| Variant | What it is | First contacts | Replies | Yes | Last updated |
| --- | --- | --- | --- | --- | --- |
| Before the test | v1 with its old screenshots, 29 Nov – 9 Dec | 27 | 6 (22 %) | 4 (15 %): Sing Circle, Bake This, Substanz, Glockenbachwerkstatt (after the follow-up) | 2026-12-17 |
| v1 | Today's full page (offer, three steps, why, when), fresh screenshots | 1 | 0 | 0 | 2026-12-17 |
| v2 | Short page: one question, three facts, "Ihr Event" as it looks in the app | 2 | 0 | 0 | 2026-12-17 |

The first row is background only: those mails went out with changing texts (permission-first only
since 4 Dec) and partly with follow-ups still open, so don't compare v2 against it.

## v2: why this idea

- **Change:** length. v1 is a full page of text, v2 about 50 words and one large picture.
- **Reason:** Sing Circle's first answer to v1 was that he "wasn't able to understand your offer
  and what it is expected". v2 asks the question as the headline and shows the result.
- **Bet:** more replies of any kind, because the page can be read on a phone in five seconds.
- Files: `visuals/v2.pdf` and `visuals/v2-en.pdf` (source `v2.html`, `v2-en.html`, `v2.css`).
  The phone shows the date 15.01.2027: render a new one once that has passed.

v1 changed once before the test: its screenshots still showed "Freigetränk" and dates from 2025,
which the current offer (no deals) rules out. Both PDFs now show January 2027 events without deals.

## How to send

Add `-f 'inputs[one_pager_variant]=v2'` to the workflow call (default v1; works with
`one_pager_lang=en` too). The annotation then says `[one-pager v2 de]`. Write the variant into the
"Visual" column of `sent-log.md` and update the table above. Next first contact: **v1** (17 Dec ended
with v2), then v2 and so on.

Next ideas, one at a time against the winner: a real event photo of the organizer's own genre
(club, workshop, stage) instead of the concert; the app's map as the hero picture.
