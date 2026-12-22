# Instagram content experiment

Started 2026-12-21 (growth run), as the owner asked on 2026-12-17: try other visuals and content
for the Reels and find out what reaches more people. Rules: `marketing/content/plan.md` ("Rules that
keep the account safe") and `marketing/social/README.md`. Only own footage, the app's own screens,
the cleared Figma photos, or partner material with the partner's written OK.

## How it is measured

- The workflow **"Instagram stats"** (`.github/workflows/instagram-stats.yml`, Tue and Sat morning,
  or by hand) reads every Reel of the last 60 days and writes one annotation "Stats (<n> posts)" with
  one line per post:
  `<queue id> · posted <date> · <likes> · <comments> · <views> · <reach> · <saved> · <shares> · <link>`.
  Read it like the posting results: newest run of `instagram-stats.yml` → its job →
  `gh api repos/AsylDevs/hyveup/check-runs/<job id>/annotations`.
- Likes and comments work with the current token. Views, reach, saves and shares need the
  permission `instagram_business_manage_insights`; without it the run adds the warning
  "Insights not allowed" (then: owner, when renewing the token).
- Like the other workflows it only runs once it is on `main`.
- Compare like with like: a roundup (format A) with a roundup, posted on the same weekday and time.
  No winner before each variant has about 4 posts; say how sure we are.

## Standard (what every Reel has looked like so far)

Format A roundup by `marketing/video/roundup.py`: a hook card with one of our own photos and a
statement headline ("Letzte Chance vor Weihnachten: 5 Events am Wochenende"), five text cards
(name, place, day, price) on the purple background, end card with the call to action, 21 s, no
music (API), caption with a numbered list, a question and 8 hashtags, Thursday 18:00.

## Variants

| Variant | What changes (one thing) | Posts so far | Status |
| --- | --- | --- | --- |
| S (standard) | – | roundups #1–#5, #7 | baseline |
| V1 hook as a question | The hook card asks the viewer something ("Was machst du am ersten Wochenende 2027?") instead of stating the topic; everything else as S | 0 | planned from Roundup #9 (Thu 7 Jan), alternating with S on the roundups |

Ideas for later (one at a time, against the winner): a partner's own photo on the hook card (needs
their written OK), a 12-second cut with three cards, a screen recording of the app instead of text
cards (post 25), posting at 12:00 instead of 18:00.

## Results

Numbers from the "Instagram stats" annotations (first run 22 Dec, by hand; the token already has
`instagram_business_manage_insights`, so views, reach, saves and shares come through). GitHub keeps
at most 10 annotations per step, so the first run lost the 11th post there (it is in the job log);
since 22 Dec all posts come in one annotation.

| Post id | Posted | Format | Variant | Views | Reach | Likes | Comments | Saves | Shares | Updated |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-10-29-promo-a | 29 Oct | promo | – | 50 | 37 | 1 | 0 | 1 | 0 | 22 Dec |
| 2026-11-05-roundup-1 | 5 Nov | A | S | 57 | 47 | 2 | 0 | 0 | 0 | 22 Dec |
| 2026-11-12-roundup-2 | 12 Nov | A | S | 33 | 25 | 0 | 0 | 0 | 0 | 22 Dec |
| 2026-11-15-studi-gratis | 15 Nov | D | – | 43 | 33 | 0 | 0 | 0 | 0 | 22 Dec |
| 2026-11-19-roundup-3 | 19 Nov | A | S | 38 | 32 | 1 | 0 | 0 | 0 | 22 Dec |
| 2026-11-26-roundup-4 | 26 Nov | A | S | 32 | 27 | 1 | 0 | 0 | 0 | 22 Dec |
| 2026-11-24-weihnachtsmaerkte | 28 Nov | D | – | 45 | 40 | 0 | 0 | 0 | 0 | 22 Dec |
| 2026-12-03-roundup-5 | 4 Dec (a day late) | A | S | 15 | 13 | 1 | 0 | 0 | 0 | 22 Dec |
| 2026-12-06-winter-unter-10 | 6 Dec | D | – | 25 | 20 | 0 | 0 | 0 | 0 | 22 Dec |
| 2026-12-17-roundup-7 | 17 Dec 20:21 | A | S | 10 | 7 | 0 | 0 | 0 | 0 | 22 Dec |
| 2026-12-20-feiertage | 20 Dec | D | – | 19 | 17 | 1 | 0 | 0 | 0 | 22 Dec |

**First reading (22 Dec):** reach is small and falling. Roundups reached 47 → 25 → 32 → 27 → 13 → 7
people (#1 to #7); the tips posts (format D) did better than the roundups of the same weeks (33, 40,
20, 17 after 2 days). Almost nobody likes, saves or shares (8 likes and 1 save over 11 Reels), so
Instagram has no signal to show them to more people. Two things follow, both still guesses with so few
numbers: (1) the hook is where the Reels lose people, so V1 (hook as a question) stays the first
test; (2) format D (useful tips with a "send this to …" line) may beat format A; compare once V1 has
run. The Christmas weeks are quiet anyway, so read January against January.

Roundup #6 (10 Dec) was never posted. Which of the Nov posts went out is from the run logs and the
nightly log; the stats run will confirm it.
