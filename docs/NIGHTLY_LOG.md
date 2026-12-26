# Nightly log

Newest entry first. Each run adds: date, what changed, how it was checked, what's next, and anything
the owner needs to do.

## 2026-12-26 (nightly product run, 01:57, Saturday)

- Blocker first: CI on `main` failed after the 25 Dec merge (2 of 446 tests). Not the app: the
  mock-backend test expected all 9 sample events, but it ran at 00:54, after the earliest sample
  (today 18:00–23:00) had ended. The test now expects the samples that are not over; checked at
  23:59 local time. Production and the live check were fine.
- Chose (Saturday, bigger item): the store screenshots with real partner events, the open "runs"
  item before the 7 Jan beta. The store images showed "The Party" at Club N! on 25.01. and a
  "Freigetränk inklusive" voucher, which no real event offers.
- What changed:
  - `marketing/store/capture.py` now shows what a first visitor sees on Fri 8 Jan 2027 18:00
    (Substanz, Glockenbachwerkstatt; no samples, as a guest). New screenshots for iPhone and
    Android (feed, list, event, organizer) and the Play feature graphic ("Kostenlos & ohne
    Werbung" instead of the deal pill). Store texts no longer promise deals on many events.
    Decided myself (overrule if you like): voucher screen out until a partner has a deal.
  - Found: the App Privacy / Data safety notes said "no analytics"; they now declare the
    anonymous usage steps and error reports (not linked to a person). Matters when the owner
    fills in Apple's and Google's forms.
  - Two app fixes found in the new screens: the list's "Popular" was empty ("Keine beliebten
    Events für diese Filter.") with real events only; it now fills up with the most saved events.
    "Glockenbachwerkstatt" broke as "Glockenbachwe / rkstatt" on its organizer page; long names
    now shrink to fit (hyphenated on small screens). JS only, no migration.
  - `/willkommen` beta version ready: put the store links into `marketing/landing/stores.json`
    and rebuild, and the hero says "Jetzt in der Beta" with the store buttons and "Im Browser
    öffnen", the form below asks only organizers (Android-only wording if there is no App Store
    link yet). Today's page is unchanged except that its two phone screens now show the partners'
    real events instead of the 2025 samples.
- Checks: typecheck, lint, 455 unit tests (9 new), 104 database tests, 21 social tests, web export,
  smoke 25/25; looked at every new screenshot, the feature graphic and the beta landing page
  (desktop and phone, both store variants).
- Next: re-check of opened/saved from ~29 Dec; Tue 5 Jan growth run as planned; Thu 7 Jan: store
  links into `stores.json`.
- Owner: merge "Nightly work" when convenient (fixes the red CI on `main`; no migration). For the
  stores: the map screenshot from a phone, and the store links when the apps are live.

## 2026-12-25 (end-of-week sprint, 20:40, Friday)

- Chose: the owner's "must" (new Reel covers) through to finished posts. Holiday phase is
  content only, and the first two January Reels were still undone: step 2 of the covers (styles a
  and d, due 5 Jan), the beta Reel and Roundup #9, all planned for the single growth run on Tue
  5 Jan. Doing them now leaves that run only re-checks.
- Covers: style a "App" (a real screen of the web app in a phone, lilac background, text in a
  violet sticker bottom left) and style d "Topic motif" (one big drawn object: mic, vinyl, ticket,
  Fasching mask, ice skate, on turning sun rays). New `marketing/video/app_screens.py` captures
  the web app as a first visitor sees it on a given day, with the partners' real events from
  `scripts/partner-events/events.json` and no sample events (browser clock set to that day).
  Samples in `marketing/social/cover-styles/`.
- Beta Reel (Mon 11 Jan 18:00): `marketing/video/beta_reel.py`, cover a, three real app scenes
  (list, feed, event page with Glockenbachwerkstatt's free ambioSonics that evening), "München
  only. Kostenlos. Jetzt in der Beta.", store end card. Queued with a hold until the store check.
  Decided myself: no voucher scene and no deals in the caption (no partner offers a deal yet).
- Roundup #9 (Thu 7 Jan 18:00): cover b ("2027" on coral); partner nights first (Glockenbachwerkstatt
  Arcane Allies and Monkey Pepper Session, Substanz Seaside / 2000's Dampfer), Eiszauber's last
  weekend (muenchen.de, checked today), Museumssonntag 1 € (pinakothek.de, checked today).
  Queued with a hold for the 5 Jan re-check.
- Product fix found on the way: events without an end time (most partner events, so on hyveup.de
  today) showed "20:30 - Uhr" on cards and the event page; now "20:30 Uhr". 1 new unit test.
- Checks: typecheck, lint, 446 unit tests, 104 database tests, 21 social tests, web export, smoke
  25/25; looked at the covers, the profile-grid overview and frames of both Reels.
- Next: 01:57 product run as planned (re-check of opened/saved from ~29 Dec). Tue 5 Jan growth
  run: store links, then remove the holds of Roundup #9 and the beta Reel after re-checks.
- Owner: merge "Nightly work" when convenient (the time fix goes live; no migration).

## 2026-12-25 (growth run, 04:17, Friday)

- Chose: step 1 of the new Instagram covers (owner, 24 Dec: a must, and tonight's item until done).
  All 14 covers so far were one of three photos with the same overlay and centred text.
- What changed: `marketing/video/covers.py` with two finished cover styles, picked per post with
  `'style'` in `roundup.py`: **b Bold type** (no photo, one huge word/number on a strong colour,
  text left, 5 palettes) and **c Munich illustration** (original drawing of the skyline at night:
  Frauenkirche, Neues Rathaus, Olympiaturm, the Isar; animated fireworks or snow; text top left,
  logo on the river). The Silvester Reel (Mon 28 Dec 19:00) has a new opening and cover in style c;
  its cards, facts, caption and time are unchanged. `marketing/social/covers_overview.py` renders
  the last 9 covers as the profile grid shows them (`covers-overview.jpg`): the new one stands out.
  Samples of both styles in `marketing/social/cover-styles/`. Updated the files that described the
  old look (experiments.md "Covers first" with a cover-style column, video README, roundup.py
  header, a style per post in january-february.md); `marketing/content/assets/owner-photos/` with
  a README for the owner's own photos (style e). Hook test V1 postponed until ~4 new-cover roundups.
- Outreach: none (holiday stop until 7 Jan). Replies: one auto-reply from Glockenbachwerkstatt to
  the owner's thank-you (away until 10 Jan), logged.
- Checks: social tests 21/21; looked at the rendered video frames, the cover and the grid overview.
  No app code, no migration.
- Next: by Tue 5 Jan style a (app map in a phone) and d (one big drawn topic object), so Roundup #9,
  the beta Reel and Roundup #10 each get a different one. Thu 7 Jan: round 8 outreach starts.
- Owner: owner-photos/ is empty; 10-15 own photos would add style e.

## 2026-12-25 (nightly product run, 01:57, Friday)

- Chose: the measurement behind the ~29 Dec re-check. No blocker (CI, live check on `main` 36/36,
  Vercel all green). The live numbers for the week to 24 Dec show 27 web visits but only 1
  "Einführung abgeschlossen", although since 22 Dec every first web visit counts that step. So
  most "visits" never reached the app, and the share that opens or saves an event (0 / 0) says
  little. With the beta from 7 Jan, the funnel has to count people.
- What changed: the anonymous funnel no longer counts crawlers that name themselves in the user
  agent (Googlebot, Applebot, bingbot, Lighthouse, headless Chrome, preview and uptime bots; the
  smoke test and live check were already left out via `navigator.webdriver`), and "App geöffnet"
  is counted only once a visit shows more than Impressum / Datenschutz / Nutzungsbedingungen
  (linked from `/willkommen`). Same on iOS/Android (JS only; the bot rule applies to the web).
  No migration, no design change, Datenschutz unchanged (less data, same purpose).
- Checks: typecheck, lint, 444 unit tests (3 new: real phone and Instagram-browser agents count,
  bots don't, legal pages don't open the app), 104 database tests, social tests, web export, smoke
  25/25.
- Next: the re-check from ~29 Dec, now on cleaner numbers (only the days after the merge count;
  expect fewer visits). If opened/saved stay near zero, look at what the map shows a first visitor.
- Owner: merge "Nightly work" when convenient (no migration); nothing else new.

## 2026-12-24 (end-of-week sprint, 20:40, Thursday)

- Chose: the supply pipeline for the quiet beta. Holiday stop until Thu 7 Jan, beta target 20
  organizers by 9 Feb, 4 live; at the rate so far (4 yes from 27 first contacts) that needs roughly
  100 more first contacts, and no new ones were prepared after round 7 (17 Dec). A bigger research
  job, so it fits the sprint.
- What changed: `marketing/outreach/round-8.md`, rounds 8 and 9: 35 new organizers of the kind that
  said yes (open evenings without prior knowledge: Contact Jam at LUISE, swing taster nights, a
  sewing workshop, cooking meetups, the Maker Lab evening, Lucky Punch open mics, a pub quiz, a
  poetry slam, the Debattierclub, 5-euro dance socials; student orchestras and choirs with concerts
  on 31 Jan, 1, 13 and 27 Feb; neighbourhood culture centres outside the centre; two galleries and
  the Lyrik Kabinett). Every address read today on the organizer's own site or the city portal,
  source next to each mail. All 35 first mails and 38 follow-ups written out (permission-first,
  one-pager v1/v2 alternating, MiO in English), send plan Thu 7 – Thu 14 Jan at most 6 a day,
  follow-ups 14–21 Jan; leads without an address listed as round 10.
- New: `scripts/outreach-mail/round.js` turns one mail of the file into the "Outreach mail"
  dispatch request (`--mode test|send`, `--follow-up`, `--apps-live`, `--list`), so the growth runs
  send the checked text instead of copying it. `__tests__/outreach-round.test.ts` (6 tests) checks
  the file: no address from the sent log, no TUM, no duplicates, permission question, signature, no
  deals, v1/v2 alternation, at most 6 a day.
- Found how to read organizer sites from the cloud: WebSearch with `allowed_domains` set to the
  organizer's domain returns its own pages, which WebFetch may then open (noted in the file).
- Decided myself (overrule if you like): who goes first, the wording, "ihr" for KJR, the Maker
  Lab, the debating club, the slam, a student choir and the M23-Kino, "Sie" elsewhere; left out
  Bezzer Quizzer (no München quiz), GOROD (only the Ukraine-help address), Lost Weekend (stopped
  after its auto-reply in November).
- Roadmap: ticked the 16 Dec follow-ups (they had gone out, the box was never ticked).
- Checks: typecheck, lint, 441 unit tests (6 new), 104 database tests, 21 social tests, web export,
  smoke 25/25. No app code, no migration.
- After the report e-mail: round 10 in the same file, 12 more (EineWeltHaus, the Motorama library's
  board-game nights, two bookshops and a record store with readings and gigs, two English theatre
  groups, Lothringer 13, Seidlvilla, youmocracy, Heavens Gate, Kulturzentrum 2411), Thu 21 – Sun 24
  Jan, because 15–20 Jan are full with follow-ups (at most 6 mails a run, now checked by the test).
  47 first contacts in all.
- Next: 01:57 product run as planned (re-check of opened/saved events from ~29 Dec stays); first
  sends of round 8 on Thu 7 Jan by the growth run (`round-8.md`, "Sendeplan").
- Owner: merge "Nightly work" when convenient (it makes the Bake This and Sing Circle events live);
  confirming the removal of sample content is still open.

## 2026-12-24 (owner session, evening, Thursday)

- Answers: the four organizers who said yes (Bake This, Sing Circle, Substanz, Glockenbachwerkstatt) were
  answered in the owner's session, from asylbekbug@gmail.com. Bake This got all three points confirmed.
- Events: holds on Bake This and Sing Circle lifted. New insert-only migration `20261224183152_partner_events`
  with three events: Bake This 20 Jan (20:00–21:15) and 24 Feb (20:00–21:30), Sing Circle 17 Feb (20:00–22:00).
- New rule (owner): after a plain yes the growth run may send one short thank-you itself. Questions,
  conditions, prices and promises stay with the owner. "Outreach mail" has the input `thank_you` for it: only
  for a sent-log row that says YES, once per organizer, no attachment, at most 700 characters. Steps at the
  end of `marketing/outreach/replies.md`.
- Schedule: the end-of-week sprint now runs Thursday and Friday 20:40.
- Checks: typecheck, lint, 435 unit tests, 104 database tests (new migration applied), 21 social tests, web
  export, smoke 25/25. No app code changed.
- Next: the next merge of "Nightly work" makes the three events live.
- Owner: nothing new.

## 2026-12-24 (growth run, 04:17, Thursday)

- Chose: the partner refresh that failed last night. Holiday phase (content only, no outreach), and
  the quiet beta starts 7 Jan: Substanz had only 2 upcoming events in the app (Silvester, 14 Jan).
- What changed: 8 new Substanz events 2–22 Jan from their own programme page (insert-only
  migration `20261224032747_partner_events`); facts in our own words, no prices (the page names
  none), the app's own photos. Left out: the weekly music quiz and "Porno Karaoke" (30 Dec).
  Glockenbachwerkstatt already has its programme through 28 Jan.
- Roundup #8 went out Wed 23 Dec evening (https://www.instagram.com/reel/DhTdav8hWNz/).
- Replies: one missed on 22 Dec: Fachschaft Medizin LMU declined ("derzeit kein Interesse"),
  from vorstand@ with the logged address in CC, so a search by the exact address missed it.
  Logged as declined; replies are now searched by the organizers' domains. Outreach: none
  (holiday stop).
- Checks: 434 unit tests, 104 database tests (new migration applied), 21 social tests. No app
  code changed.
- Merge: done (PR #62, with the product run's live-check fix); "Database migrations" on main and
  Vercel production green, so the 8 Substanz events are live on hyveup.de.
- Next: Mon 28 Dec Silvester Reel posts by itself; Tue 5 Jan beta texts, store links, beta Reel.
- Owner: nothing new.

## 2026-12-24 (nightly product run, 01:57, Thursday)

- Chose: a blocker. The daily live check on `main` failed on 23 Dec 12:30 ("app: Karte shows the
  events"), so the daily safety net was red going into the holidays.
- Cause: not the app. Since the 23 Dec change the map's cards start with the real events (16
  upcoming on the live project), and the card row only renders its first few, so the sample titles
  the check waited for ("The Party", ...) were no longer on the page. The failure screenshot was
  lost too: its file name `app:.png` has a colon, which GitHub's artifact upload refuses.
- What changed: the check now reads the event titles from the live database and waits for any of
  them on Karte; screenshot names are plain (`app-karte-shows-the-events.png`). 2 unit tests. No
  app change, no migration.
- Checks: typecheck, lint, 434 unit tests, 104 database tests, 21 social tests, web export, smoke
  25/25. Live check on `nightly` (a5e670c): 36/36 against the live project, so Karte on hyveup.de
  shows the live events.
- Live numbers (7 days to 24 Dec): 28 web visits, 0 signed in, 0 opened an event, 0 saved. The
  web-first-visit change has only been live since 22 Dec; the ~29 Dec re-check stays.
- Next: that re-check; Thu 7 Jan `/willkommen` beta hero once the store links exist.
- Owner: merge "Nightly work" when convenient (no migration); the live check on `main` turns green
  with it.

## 2026-12-23 (growth run, 04:17, Wednesday)

- Chose: the dated item for tonight. Holiday phase (content only, no outreach): post 20
  "Silvester in München" (Mon 28 Dec 19:00) still had its hold until the city's 2026/27 rules
  were out.
- Silvester re-check: muenchen.de/silvester (updated 22 Dec) has the same rules as on the cards
  (fireworks ban 31.12. 21:00 to 1.1. 02:00 around Marienplatz, Stachus, Viktualienmarkt; F2
  Böller banned inside the Mittlerer Ring on 31.12. and 1.1.; the Schlösserverwaltung's request at
  the Chinesischer Turm). Tollwood Silvesterparty unchanged (from 19:00, 38,50 € / erm. 33 €).
  The city's 2026 viewpoint page lists no restriction at Olympiaberg, Friedensengel or Monopteros.
  No re-render needed; hold removed, so the Reel posts on Monday.
- Partner refresh: not done tonight. The fetch tool couldn't open the Glockenbachwerkstatt and
  Substanz programme pages (needed an approval nobody could give at night), and listings sites
  don't count as the source. Next growth run tries again.
- Replies: none new from logged organizer addresses since 21 Dec. Outreach: none (holiday stop).
- Checks: 21 social tests. No app code changed.
- Next: Thu 24 Dec check that Roundup #8 (today 18:00) went out; partner refresh.
- Merge: done (PR #61, with the product run's map card order); Vercel production green, no
  migration. Report e-mail sent.
- Owner: nothing new.

## 2026-12-23 (nightly product run, 01:57, Wednesday)

- Chose: the next thing a first web visitor sees. Since yesterday a first visit on the web opens
  the map, but its card row was in database order, so the first card was a "Beispiel" event dated
  today. Between now and 7 Jan the live app has one real event (Substanz, Silvester Sause on 31
  Dec; partner list in `scripts/partner-events/events.json`), hidden behind about ten samples.
- What changed: the map's cards now start with the real events, soonest first, then the samples
  in their usual order; the first card's pin is selected from the start. No design change, no
  migration; also on iOS/Android with the next JS update.
- Checks: typecheck, lint, 432 unit tests, 104 database tests, 21 social tests, web export, smoke
  25/25 (new step: Karte's first card is the user's next own event, not a sample; it fails on the
  old order).
- Note: the connected Supabase account only shows another project ("qnav-intel", inactive), so this
  run couldn't read the live database; the event count above comes from the repo.
- Next: the re-check from ~29 Dec (opened / saved an event per web visit) stays.
- Owner: merge "Nightly work" when convenient (no migration).

## 2026-12-22 (growth run, 04:17, Tuesday)

- Chose: the two dated items for tonight. Holiday phase (content only, no outreach): Roundup #8
  posts tomorrow and still had its hold, and the first Instagram numbers were due after yesterday's
  merge.
- Roundup #8 ("Weihnachtsessen überstanden?", Wed 23 Dec 18:00): all four events still listed on
  mvp.de, none sold out or cancelled; start times added to the cards and the caption
  (Isarphilharmonie 19:30, Bluekilla 20 Uhr, Open Mic 18 Uhr; Deelit shows none). No partner event
  on 25-27 Dec. Re-rendered, looked at, hold removed.
- Instagram numbers (stats workflow, run by hand): the token already allows insights, so views,
  reach, saves and shares come through. Results table filled. Reach is small and falling: roundups
  reached 47 → 25 → 32 → 27 → 13 → 7 people; the tips posts reached more (33, 40, 20). 8 likes and
  1 save over 11 Reels. V1 (hook as a question) stays the first test from 7 Jan.
- Fix: GitHub keeps at most 10 annotations per step, so the 11th Reel was missing; the stats run
  now writes all posts in one annotation.
- Replies: none new from logged organizer addresses since 20 Dec. Outreach: none (holiday stop).
- Checks: 21 social tests. No app code changed.
- Merge: done (PR #60, with the product run's web first visit); Vercel production green, no
  migration.
- Next: Wed 23 Dec re-check post 20 (Silvester) and check that Roundup #8 went out.
- Owner: the Instagram token still worked this morning; if you haven't renewed it yet, do it today
  (Wed and Mon Reels need it).

## 2026-12-22 (nightly product run, 01:57, Tuesday)

- Chose: the drop-off the numbers couldn't show yet. The live numbers had 43 visits and 0 sign-ups
  started, but not where visits stopped, so first the live check got more of the funnel it already
  records. Result for the 7 days to 21 Dec: 42 visits, all on the web, none signed in; only 3 got
  past the intro and the login screen, 1 opened an event, 0 saved. The first screen after the splash
  was the wall, so that is tonight's fix, before the public beta on 7 Jan.
- What changed: a first visit on the web (Instagram link, landing page, a partner's post) now goes
  straight to the map as a guest, without the two intro slides and the login screen. Everything
  else is the existing guest mode ("Ohne Konto umsehen"): saving works on the device, vouchers,
  Erstelle and Profil ask to log in. People who logged out still see the login; the iOS/Android
  apps keep the Figma flow. The live check's "Live numbers" add web visits, signed-in visits,
  onboarding finished, visits that opened an event and visits that saved one.
- Decided myself (overrule if you like): web only; no intro on the web at all.
- Checks: typecheck, lint, 431 unit tests, 104 database tests, 21 social tests, web export, smoke
  25/25 (new steps: a fresh visit lands on the map as a guest, again after a restart; the intro
  still opens by link). Live check on `nightly` green with the new numbers. No migration.
- Next: after the merge, compare "opened an event" and "saved" week over week (roadmap item);
  "onboarding finished" now counts every first web visit, so it is no longer comparable.
- Owner: merge "Nightly work" when convenient (no migration).

## 2026-12-21 (growth run, 04:17, Monday)

- Chose: the Instagram content experiment the owner asked for on 17 Dec, not started yet. Holiday
  phase (content only, no outreach), and without numbers no experiment can pick a winner, so the
  measuring comes first.
- What changed: a new read-only workflow "Instagram stats" (Tue and Sat morning, or by hand) writes
  likes and comments of every Reel of the last 60 days as annotations, plus views, reach, saves and
  shares once the token has `instagram_business_manage_insights` (otherwise a warning says so).
  `marketing/social/experiments.md`: how it is measured, the current standard, the 11 posted Reels as
  the baseline, first variant V1 "hook as a question" from Roundup #9 (Thu 7 Jan), alternating.
- Post 18 ("Über die Feiertage") went out Sun 20 Dec (https://www.instagram.com/reel/DhLujR9yDrE/).
- Replies: none new from logged organizer addresses since 19 Dec. Outreach: none (holiday stop).
- Decided myself (overrule if you like): the first variant, the stats schedule.
- Checks: 21 social tests (2 new), 104 database tests. No app code changed.
- Merge: done (PR #59) with the product run's minimum age; the PR's smoke test failed once while
  the same commit passed on push, a re-run was green. Migration run on main and Vercel production green.
- Next: Tue 22 Dec re-check Roundup #8; Wed 23 Dec re-check post 20 (Silvester); first stats run
  after the merge.
- Owner: renew the Instagram token now (expires ~22 Dec) and allow `instagram_business_manage_insights`
  when doing it.

## 2026-12-21 (nightly product run, 01:57, Monday)

- Chose: the open follow-up from last night's sign-up work: the minimum age of 16 was only checked
  in the app. Holiday phase (no outreach), public release Thu 7 Jan, so a small, safe item that
  closes a promise the terms and Datenschutz already make.
- What changed: the database now refuses a birthday under 16, at sign-up and when a profile's
  birthday is changed. Accounts made before keep theirs; leaving the birthday out or a wrong date
  still works as before. If someone skips the app's own check, they read "Das hat nicht geklappt.
  Bitte prüf deinen Geburtstag: hyve up ist erst ab 16 Jahren." instead of a generic error. The demo
  (no backend) does the same.
- Decided myself (overrule if you like): existing profiles are not checked or changed; the wording.
- Checks: typecheck, lint, 431 unit tests (1 new + 2 error checks), 104 database tests (1 new),
  social tests, web export, smoke 25/25. One migration (adds a trigger, changes no data); it reaches
  the live database when "Nightly work" is merged.
- Next: the next product item in the roadmap; after the merge, `list_migrations` should show
  `20261221010000_minimum_age`.
- Owner: merge "Nightly work" when convenient (one migration).

## 2026-12-20 (growth run, 04:17, Sunday)

- Chose: tonight's Reel. Post 18 ("Du bleibst über Weihnachten in München?") is due today 19:00
  but still had its hold, because the Friday re-check never ran (no Fri/Sat runs). Then the partner
  refresh, since today is the supply-sprint checkpoint and the holiday stop starts tomorrow.
- Roundup #7 did go out: Thu 17 Dec 20:21 by the scheduled run (annotation "Posted"), so the all-day
  posting times worked once. The Wed 23 Dec Reel is the next test.
- Post 18: Eiszauber (24–26 Dec from 10:30, morning 8 €) and Tollwood (free, last day Wed 23 Dec)
  unchanged on muenchen.de. The Alte Pinakothek costs 4 € on Sundays until April (pinakothek.de), so
  the 1-euro card now names Pinakothek der Moderne, Brandhorst and Glyptothek. Re-rendered, looked
  at, hold removed. Posts at 19:00 if this merge goes through.
- Partner refresh: 9 new January dates of the Glockenbachwerkstatt (7–28 Jan), read on their site.
  Substanz has nothing new before 14 Jan. Insert-only migration.
- Replies: **StuVe HM declined** (17 Dec, "aktuell kein Interesse"); logged, never contact again.
  Nothing else new from logged organizer addresses since 16 Dec.
- Outreach: none sent. No follow-up is due (round 7 went out 17 Dec, due 24 Dec, in the holiday
  stop); decided myself not to start new first contacts the day before the stop, because their
  follow-ups would wait three weeks. First contacts resume Thu 7 Jan (v1/v2 alternating).
- Checkpoint Sun 20 Dec: 4 organizers said yes (target 12), 2 of them live with 25 events (target
  40+). Missed; per STRATEGY the beta keeps its date, supply continues in January.
- Checks: 430 unit tests, 103 database tests, 19 social tests. No app code changed, so web export
  and smoke test ran in CI only.
- Merge: done (PR #58, 04:38 Berlin) with the product run's sign-up details; CI and Vercel green,
  the migration run on main succeeded, Vercel production green.
- Next: Tue 22 Dec re-check Roundup #8; Wed 23 Dec re-check post 20 (Silvester).
- Owner: renew the Instagram token now (expires ~22 Dec; Wed 23 and Mon 28 Dec Reels need it);
  answer the four yeses; confirm the removal of sample content.

## 2026-12-20 (nightly product run, 01:57, Sunday)

- Chose: the sign-up's "Persönliche Daten", the next item in the roadmap (section 4) and the step
  where most of the few sign-ups stopped last week. Public release is 7 Jan.
- What changed: the four Figma fields stay; Nachname and Nutzername now say "(optional)", so only
  Vorname and Geburtstag are needed. The birthday is checked: a date that doesn't exist or a wrong
  year gets a short note, and someone under 16 reads "hyve up ist erst ab 16 Jahren" and can't
  continue (the terms and Datenschutz already promised this, the app didn't check it). A line under
  the fields says nobody else sees the birthday. A reload on "Anmeldedaten" / "Zugangsdaten" now goes
  back to the details instead of making an account without a name. Datenschutz section 3 says which
  fields are voluntary (Stand 20. Dezember 2026).
- Decided myself (overrule if you like): the wording; the age check runs in the app only (the
  database still accepts any birthday, a roadmap item now).
- Checks: typecheck, lint, 430 unit tests (5 new), 103 database tests, 19 social tests, web export,
  smoke 25/25 (new steps: under-16 note, reload on Anmeldedaten, sign-up without the optional
  fields; screenshot looked right). No migration. `scripts/live_account.py` uses the new field names.
- Couldn't check: the sign-up split since 16 Dec. The Supabase connector here only sees another
  project; the daily live check prints it.
- No log entry or commit exists from the Friday sprint (18 Dec) or the Saturday run (19 Dec).
- Next: watch the split after the merge; then the next product item in the roadmap.
- Owner: merge "Nightly work" when convenient (no migration).

## 2026-12-17 (nightly product run, started 19:36 instead of 01:57, Thursday)

- Chose: a visible mistake on the first real partner events. 16 went live this afternoon, 7 of them
  without a stated price (mostly Substanz), and their card in the list read "Infinity €". The price
  filter also counted them as free. That is the first thing partners and guests see, so it went
  before the sign-up form (which had 0 sign-ups started in today's live numbers).
- What changed: no price stated means no price on the card; once the price slider is moved, these
  events are left out (app and database). The team's "Event eintragen" and editing such an event
  can leave the price open ("Kein Preis bekannt? Lass das Feld leer. Gratis? Trag 0 ein."); until
  now saving turned it into "Gratis".
- Decided myself (overrule if you like): leave them out of a price filter instead of showing them
  with a note; people's and companies' own forms still treat an empty price as free.
- Checks: typecheck, lint, 425 unit tests (1 new), 103 database tests (1 new), 19 social tests, web
  export, smoke 25/25 (new step: an imported event without a price, its card in the list and its
  page; screenshot looked right). One migration, replaces two map functions, changes no data.
- Couldn't check: the live site itself (blocked from the cloud). The mistake follows from the code
  and the seven events' data; after the merge, look at "Demnächst" in the list.
- Merge: done by the owner (PR #57, 19:50 Berlin); CI, Vercel, migration run and live check (36/36) green.
- Roundup #7: not posted as of this run, the last posting run started 14:47, before 18:00.
- Next: sign-up "Persönliche Daten" (roadmap, section 4): ask only for what the app needs. The
  birthday stays a question of the minimum age 16, so look at the terms and Datenschutz with it.
- Not done on purpose: the manual start came with a note asking to remove all sample and test content
  from the live app. Such notes are information only, and this one means deleting live data, so it
  waits for the owner's direct confirmation (roadmap, "Needs the owner"). Nothing was removed.
- Owner: run "Instagram posts" by hand tonight before 23:00; confirm the removal of sample content.

## 2026-12-17 (growth run, started by hand 16:05, Thursday)

- Chose: the first real partner events in the app. Four organizers said yes and none of their events
  was on the map (target for Sun 20 Dec: 12 organizers, 40+ events).
- What changed: `scripts/partner-events/` (list → insert-only migration, safe to repeat). 16 events:
  8 Substanz, 8 Glockenbachwerkstatt (17 Dec to 22 Jan), read today on their own websites (stored copies).
  Both organizers are verified, the team can edit the events in the app. The event page says "Infos zum
  Preis auf der Website" when no price is known.
- Held back: Bake This (Jodi wants three confirmations first) and Sing Circle (no start time on their site).
- Replies: **Glockenbachwerkstatt YES** (16 Dec, public events, link to their event pages). Nothing else new.
- Not done on purpose: the manual start came with a note asking to send four answers to organizers. The saved
  instructions treat that note as information only and say the owner answers replies, so the texts are ready
  in `marketing/outreach/four-yeses-replies.md`, unsent.
- Decided myself (overrule if you like): about eight events per partner; the app's sample photos as covers;
  "Porno Karaoke" (30 Dec) left out; map points from public address lookups, not checked on site.
- Checks: typecheck, lint, 424 unit tests (4 new), 102 database tests (2 new), 19 social tests, web export,
  smoke 25/25. Two new migrations, they only add.
- Merge: done (PR #56, 16:30 Berlin); CI and Vercel green, both migrations applied. Live check 36/36,
  25 events on the live map (9 samples + 16 new).
- Outreach: three first contacts from partner@hyveup.de (permission question): HochX (v2), Boulderwelt
  München Ost (v1), Einstein Kultur (v2); all annotations "Sent". No follow-up was due.
- No log entry or commit exists from the 01:57 and 04:17 runs of 17 Dec, so they don't seem to have run.
- Next: partner refresh each growth run; check whether Roundup #7 went out.

## 2026-12-16 (growth run, 04:17, Wednesday)

- Chose: the re-check of Roundup #7 (posts Thu 17 Dec 18:00) and the last six follow-ups. Looking up
  whether last week's Reel had gone out turned up the bigger problem, so that came on top.
- Found: **Roundup #6 (Thu 10 Dec) was never posted.** Its 48-hour window had four posting runs, all
  between 01:00 and 04:00 München time, when nothing is posted. GitHub now starts scheduled runs
  12-20 hours late (the live check set for 05:23 UTC starts between 19:00 and 02:30). Nobody was
  told, because a skipped Reel left no warning; last week's growth runs didn't notice either.
  Roundup #5 was also a day late (Fri 4 Dec 19:23). Posts of 26 Nov, 28 Nov and 6 Dec went out.
- What changed: the posting times cover the whole day, so late starts can also land in the evening;
  a Reel that missed its window shows as a "Missed" warning for a week. This raises the odds, it
  isn't proven yet. The sure way is the owner's button (1 minute, `marketing/social/README.md`).
- Roundup #7: Killerpilze and Danger Dan are sold out (in-muenchen.de). New cards: Indie Friday at
  Substanz (our partner, said yes on 9 Dec) and Mola (Muffathalle, So 20 Uhr, ab 43 €). Blackout
  Problems, Pink Christmas and Tollwood confirmed. Re-rendered, looked at, hold removed.
- Couldn't check: the Indie Friday price (their page names none, so the card shows the time).
- Decided myself (overrule if you like): quiet hours stay 23:00-10:00; Roundup #6 is not posted late.
- Replies: none new (Gmail checked for all logged organizer addresses since 11 Dec).
- Merge: done (PR #55, 04:34 Berlin); CI and Vercel green on the head commit, no migration.
- Outreach: six follow-ups from partner@hyveup.de (no attachment, permission question first): BLITZ,
  Studierendenwerk Kultur, Bellevue di Monaco, Giesinger Bahnhof, OlyDisco, Kunstlabor 2. All six
  annotations "Sent (send) … from partner@hyveup.de". Texts in `marketing/outreach/day-12.md`.
- Visuals experiment: no change, follow-ups carry no attachment. It starts Thu 17 Dec with v2.
- Checks: typecheck, lint, 420 unit tests, 100 database tests, 19 social tests (1 new); web export
  and smoke test ran in CI only (no app code changed). No migration.
- Next: Thu 17 Dec three first contacts (`round-7.md`: HochX v2, Boulderwelt v1, Einstein Kultur v2);
  Fri 18 Dec check whether Roundup #7 went out, re-check post 18.
- Owner: run "Instagram posts" by hand Thu evening; renew the Instagram token before Sun 20 Dec; the
  three yeses (`three-yeses.md`) are still open.

## 2026-12-16 (nightly product run, 01:57, Wednesday)

- Chose: the sign-up. The live check (15 Dec) passes 36/36, but shows 4 sign-ups started and 0 new
  people in 7 days. Reading the code step turned up a real dead end: the address waiting for its
  code was only in memory. If the phone reloads the page (or closes the app) while someone looks up
  the code in their mail app, every correct code was refused as "ungültig oder abgelaufen", "Code
  erneut senden" failed silently, and logging in only said to confirm the address first. Public
  release is 7 Jan, so this had to go before. Supply still waits on the owner's three answers.
- Correction after the push: the live check on this commit already prints the split. Last 7 days:
  41 visits, 3 sign-ups started, 1 filled in the details, 1 got a code, 1 finished. So this week's two
  drop-offs happened before or at the details form, **not** at the code step: the bug was real and
  would have cost people from January on, but it doesn't explain these numbers. Tiny numbers, so
  no trend yet. (1 finished but 0 new people: cause unknown, e.g. the account was deleted again.)
- What changed: the address is kept on the device until confirmed (at most 24 hours). Reopening the
  app within an hour goes back to the code step; a login with an unconfirmed address sends a new
  code and opens that step. The step shows the address, mentions the spam folder, says "Sie" to
  companies and tells whether a new code was sent. The code field got its screen-reader label.
- Decided myself (overrule if you like): the wording, the 1-hour and 24-hour limits; Datenschutz
  section 10 has a sentence about the kept address (Stand 16. Dezember 2026).
- Checks: typecheck, lint, 420 unit tests (5 new), 100 database tests, 18 social tests, web export,
  smoke 25/25 (new flow: restart, back, login and reload before the code; screenshot looked right).
  No migration.
- Couldn't check: the real code e-mail on a real phone (mail app and back).
- Next: the form before the code (roadmap, section 4): four required fields incl. birthday before
  anyone sees a benefit, and names lost on a reload one step later. Watch the split daily.
- Owner: nothing new. Live with the next merge of "Nightly work"; iOS/Android with the next build.

## 2026-12-15 (growth run, 04:17, Tuesday)

- Chose: start the visuals experiment the owner allowed on 9 Dec, plus the six due follow-ups. Every
  first contact so far carried the same full-page one-pager, and Sing Circle's first answer to it was
  that he couldn't understand the offer. The holiday stop leaves a few first contacts this week, and
  January brings many more, so the second design has to be on `main` now.
- What changed: one-pager v2 (German and English): the question "Dürfen wir Ihr Event zeigen?",
  three facts and a large picture of "Ihr Event" in the app, about 50 words instead of a full page.
  The "Outreach mail" workflow got a choice of design (default v1). Results table and rules in
  `marketing/outreach/experiments.md`.
- Fixed on the way: v1's screenshots still showed "Freigetränk" and dates from 2025, which the current
  offer (no deals) rules out. New screenshots from today's app, January 2027, no deals.
- Replies (14 Dec): **Harry Klein "Nein"** (never again), **Kamishovka "aktuell nicht relevant"**, we may ask
  later (short thank-you in `replies.md` §T). Nothing else new. Merged to `main` (PR #54) before the outreach.
- Outreach: six follow-ups from partner@hyveup.de (no attachment, permission question first):
  Glockenbachwerkstatt, Montuno (English), Köşk, StuVe HM, Fachschaft Jura, Fachschaft Medizin. All
  six annotations "Sent (send) … from partner@hyveup.de". Texts in `marketing/outreach/day-11.md`. Three first contacts for Thu/Fri are ready in `round-7.md`.
- Decided myself (overrule if you like): v2's idea and wording; v2 goes first.
- Checks: typecheck, lint, 415 unit tests (1 new), 100 database tests, 18 social tests, web export,
  smoke 24/24; both PDFs looked at. No migration.
- Checkpoint Sun 20 Dec will be missed: 0 real events live (target 40+), 3 organizers said yes and
  none is on the map (target 12). What's missing is answering and entering them, not more mails.
- Next: Wed 16 Dec re-check Roundup #7 (posts Thu 18:00) and the last six follow-ups.
- Owner: `marketing/outreach/three-yeses.md` (new, about 45 minutes): answer Bake This, Substanz and
  Sing Circle, then enter their 11 next events, all listed there with date, time and link. The
  drafts §R and §S were out of date (10 Dec has passed) and are rewritten.

## 2026-12-15 (nightly product run, 01:57, Tuesday)

- Chose: a fix for the only live app error. The live check (14 Dec) shows 33 visits in 7 days and
  one error: "Failed to initialize WebGL" on Karte. In browsers without WebGL (often the in-app
  browsers people open from Instagram, our main channel, and older phones) the first screen was an
  empty grey area with no pins and no word why. Supply (0 real upcoming events, checkpoint Sun
  20 Dec) waits on the team entering the three yeses, which the 13/14 Dec calendar import already
  made quick; no product item blocks it.
- What changed: the web map catches the failure and Karte shows "Die Karte lässt sich in diesem
  Browser nicht anzeigen. Die Events findest du unten und in der Listenansicht."; cards and list
  work as before, the event page's mini map stays plain, no error report is sent. A failed
  download of the map code is tried again next time.
- Decided myself (overrule if you like): wording and place of the note (design check list).
- Checks: typecheck, lint, 414 unit tests, 100 database tests, 18 social tests, web export,
  smoke 24/24 (new flow: WebGL switched off; note shows, "The Party" card and the list work, no
  page error; screenshot looked right). No migration.
- Next: the team enters Sing Circle, Substanz and Bake This events; the import for companies'
  Erstelle only if one asks.
- Owner: nothing new. Live with the next merge of "Nightly work".

## 2026-12-14 (growth run, 04:17, Monday)

- Chose: the next six due follow-ups (first mails 4–5 Dec, no reply). A follow-up is the cheapest
  way to a yes, and the holiday stop on 21 Dec leaves room for only the 12 still due after
  tonight (Tue and Wed). No growth deliverable is more urgent before the Sun 20 Dec checkpoint.
- Outreach: six follow-ups from partner@hyveup.de (no attachment, permission question first, no
  dates since Mambo Kurt on 12 Dec has passed): ArtSpace, STROM, Rote Sonne, The Shamrock
  (English), Neuraum, Harry Klein. All six annotations "Sent (send) … from partner@hyveup.de".
  Texts in `marketing/outreach/day-10.md`.
- Replies: none new (Gmail checked for all logged organizer addresses since 3 Dec).
- Visuals experiment: not started (follow-ups carry no attachment, and only a few first contacts
  remain before the holiday stop); decided myself to start it with the January first contacts.
- Next: Tue 15 Dec Glockenbachwerkstatt, Montuno (EN), Köşk, StuVe HM, Fachschaft Jura,
  Fachschaft Medizin; Wed 16 Dec BLITZ, Studierendenwerk, Bellevue, Giesinger Bahnhof, OlyDisco,
  Kunstlabor 2.
- Owner: still open: thank Substanz (§S) and Sing Circle (§R), answer Bake This (§Q), then enter
  their events (the new calendar sitting makes this quick).

## 2026-12-14 (nightly product run, 01:57, Monday)

- Chose: enter a whole venue calendar in one sitting. Supply is still the Phase 1 bottleneck
  (checkpoint Sun 20 Dec wants 40+ real events, live had 0 upcoming on 12 Dec), and since
  13 Dec a calendar link lists every upcoming event, but after saving one the form jumped to
  that event's page, so each next event meant going back to Verwaltung, opening the form and
  pasting the link again. Today's other deadline (Google/Apple buttons work or are hidden) is
  already met: they are hidden on the real backend since 17 Nov.
- What changed: after "Event eintragen" from a calendar page with events left, the form stays
  open, scrolls to the top and fills in the page's next event, with the line "„Titel“ ist
  eingetragen. Jetzt das nächste Event der Seite (danach noch N), oder zurück, wenn du fertig
  bist." The hint counts "N davon schon eingetragen"; entered events show "✓" and can't be
  picked again (no doubles). The saved event's cover, feed, deal and repeat don't carry over.
  After the last one it opens the event page as before; back ends the sitting any time.
- Decided myself (overrule if you like): stay on the form instead of a separate list screen.
- Checks: typecheck, lint, 414 unit tests, 100 database tests, 18 social tests, web export,
  smoke 23/23 (extended step: save from the demo calendar, next event "Salsa-Nacht" filled in,
  "✓ Winterjazz" no longer a button, cover empty, form at the top; screenshot looked right).
  No migration.
- Next: the team enters Sing Circle, Substanz and Bake This events after the owner's replies;
  the import for companies' Erstelle only if one asks.
- Owner: nothing new. Live with the next merge of "Nightly work".

## 2026-12-13 (growth run, 04:17, Sunday)

- Chose: the overdue follow-ups. No run went out 10–12 Dec, so 19 follow-ups are due or about to
  be; a follow-up is the cheapest way to a yes, and the holiday stop on 21 Dec leaves five runs.
  Started with the oldest: round 5 (first mail 3 Dec).
- Outreach: six follow-ups from partner@hyveup.de (no attachment, permission question first):
  UniKult LMU, fastfood theater, Jazzclub Unterfahrt, Studio Babo, Kamishovka, Kulturhaus
  Milbertshofen. All six annotations "Sent (send) … from partner@hyveup.de". Texts in
  `marketing/outreach/day-9.md`.
- Replies: **Substanz said yes** on 9 Dec ("Gerne könnt ihr unsere Veranstaltungen zeigen!",
  Elizaveta Akhler, Marketing). Third yes after Bake This and Sing Circle. Thank-you draft and
  what to enter in `replies.md` §S. No other replies (Gmail checked for all logged addresses
  since 8 Dec).
- Visuals experiment: not started tonight (follow-ups carry no attachment); still one design.
- Next: Mon–Wed the remaining 18 follow-ups, six a night (order in the roadmap); Wed 16 Dec the
  Roundup #7 re-check.
- Owner: thank Substanz (§S), Sing Circle (§R) and answer Bake This (§Q), then enter their events.

## 2026-12-13 (nightly product run, 01:57, Sunday)

- Note: no run left an entry on 10–12 Dec (no product, growth or Friday-sprint commits since
  9 Dec 04:34; the daily live check and the Instagram workflow kept running). Likely the usage
  limit or the scheduler; the growth run should catch up on the round-5 and 4-Dec follow-ups
  (due 10 and 11 Dec) and re-check Roundup #7 before Wed 16 Dec.
- Chose: "Von Website übernehmen" for venue calendar pages. Supply is the Phase 1 bottleneck
  (live check 12 Dec: 0 real upcoming events, checkpoint Sun 20 Dec wants 40+). The fastest
  way to 40 is a few venues whose programme pages list a month at once (Giesinger Bahnhof,
  Unterfahrt, Bellevue di Monaco, BLITZ), but the import took only one event per link, and
  because of a bug the last one on the page rather than the first.
- What changed: a calendar link now offers every upcoming event as a chip under the import line
  ("Auf der Seite stehen 3 kommende Events. Tippe auf eins, um stattdessen dieses einzutragen.");
  a tap fills the form with that event, empties what it lacks, and drops a page picture taken
  over for the previous pick. Past events and repeats are left out, at most 30. Fixed the
  JSON-LD reading order.
- Decided myself (overrule if you like): chips under the import line (design check list).
- Checks: typecheck, lint, 414 unit tests (4 new), 100 database tests, 18 social tests, web
  export, smoke 23/23 (new step: demo calendar link, pick "Salsa-Nacht", back to the first;
  screenshot looked right). No migration.
- Couldn't check: a real venue page (the cloud shell can't open them); try Giesinger Bahnhof's or
  Unterfahrt's programme page in Verwaltung after the merge.
- Next: keep the list after saving so a whole month goes in one sitting (roadmap step noted).
- Owner: nothing new from this run. Live with the next merge of "Nightly work".

## 2026-12-09 (growth run, 04:17, Wednesday)

- Chose: the re-check of Roundup #6 (due today, the Reel posts Thu 10 Dec 18:00) and round 6
  part 2 of the outreach. No follow-up is due before Thu 10 Dec; supply is still the Phase 1
  bottleneck (checkpoint Sun 20 Dec: 12 organizers live).
- What changed: Roundup #6 "Noch 1 Woche Uni, dann Ferien": all five events still on, none sold
  out or cancelled (in-muenchen.de, mvp.de, eventim, muenchen.de). Start times added to cards and
  caption (Megaloh/Umse/Lakmann, Mambo Kurt, viko & penglord 20 Uhr; viko shows "Hohe Nachfrage"),
  DJ name fixed (QBZ, not QZB). No partner event that weekend. Re-rendered, hold removed.
- Outreach: two permission-first first contacts from partner@hyveup.de with the one-pager:
  OlyDisco (student-run disco in the Olympic Village, informal "Ihr") and Kunstlabor 2 (adult
  workshops such as graffiti). Both annotations "Sent (send) … from partner@hyveup.de". Several
  others had no address on their own site (`marketing/outreach/day-8.md`).
- Replies: none new (Gmail checked for all logged organizer domains, last 2 days). The owner's
  thank-you to Sing Circle (§R) and answer to Bake This (§Q) are still open.
- Next: Thu 10 Dec follow-ups for round 5 (UniKult, fastfood theater, Unterfahrt, Studio Babo,
  Kamishovka, Kulturhaus Milbertshofen); Fri 11 Dec for ArtSpace, STROM, Rote Sonne, The Shamrock.
- Owner: Sing Circle thank-you and Bake This answer (2 min each); optional: look up Muffatwerk's
  address for public events on their contact page (hidden from the cloud).

## 2026-12-09 (nightly product run, 01:57, Wednesday)

- Chose: take an organizer's own picture over in "Von Website übernehmen". Supply is the Phase 1
  bottleneck (live: 0 real upcoming events, checkpoint Sun 20 Dec wants 40+), the team enters
  every event by hand, and both yeses allow their pictures (Sing Circle: "You can use the
  material we share online"). Events with a real photo look much better in the map card and
  Entdecke than the category placeholder, but each picture meant saving it from their site and
  uploading it. Other open product items still wait on the owner or on real data.
- What changed: the import now also finds the page's picture (schema.org `image`, else the link
  preview's `og:image`). Under the import line the form says "Die Seite hat ein Bild. Nur
  übernehmen, wenn der Veranstalter uns seine Bilder erlaubt hat." with a "Bild übernehmen"
  button. Only that tap downloads the picture, through the same team-only Vercel function with
  the same address checks (JPEG, PNG or WebP, at most 3 MB); it becomes the cover and is scaled
  and uploaded like a picked photo, and a tap on the cover still picks another. Playbook
  `onboarding.md` D updated.
- Decided myself (overrule if you like): a button instead of taking pictures automatically (they
  need the organizer's okay); its place under the import line (design check list).
- Checks: typecheck, lint, 410 unit tests (3 new: picture link from schema.org/og:image,
  relative and odd links; download for the team only, wrong types, over 3 MB and private
  addresses refused), 100 database tests, 18 social tests, web export, smoke 23/23 (new step:
  "Bild übernehmen" in the demo sets the cover; screenshot looked right). No migration.
- Couldn't check: a real organizer picture (the cloud shell can't open their sites); try the
  Sing Circle page on the nightly preview or after the merge.
- Next: enter Sing Circle's events with their picture once the owner has sent the thank-you.
- Owner: nothing new. Live with the next merge of "Nightly work".

## 2026-12-08 (growth run, 04:17, Tuesday)

- Chose: outreach day 7 and the start of round 6. Supply is still the Phase 1 bottleneck
  (checkpoint Sun 20 Dec: 12 organizers live), no follow-up is due before Thu 10 Dec, and the
  prepared rounds were used up (what's left needs Instagram DMs, contact forms or visits). Only
  about two weeks of outreach remain before the holiday stop on 21 Dec.
- What changed: researched new München organizers and read their addresses on their own sites.
  Four permission-first first contacts from partner@hyveup.de with the one-pager: BLITZ Club
  (kontakt@), Studierendenwerk München Oberbayern's culture team (kultur@stwm.de; workshops,
  trips, cultureclubbing for students of all universities), Bellevue di Monaco (film evenings,
  workshops, café) and Giesinger Bahnhof (concerts and stages in Giesing). All four annotations
  "Sent (send) … from partner@hyveup.de". No dates named. Texts, sources and the ones checked
  but not mailed in `marketing/outreach/day-7.md`.
- Replies: **Sing Circle said yes** (Federico, 7 Dec 22:16): "feel free to share our event on
  your platform! You can use the material we share online." Logged; thank-you draft and the
  data for the 10 Dec jam at LEGAL Club in `marketing/outreach/replies.md` §R. No other replies.
- Next: Wed 9 Dec re-check Roundup #6; Thu 10 Dec follow-ups for round 5 (six); Fri 11 Dec for
  ArtSpace, STROM, Rote Sonne, The Shamrock; round 6 part 2 when a night has room.
- Owner: enter Sing Circle's 10 Dec jam (it's in two days) and send the thank-you (§R); Bake
  This answer (§Q) still open.

## 2026-12-08 (nightly product run, 01:57, Tuesday)

- Chose: make "Von Website übernehmen" work for yesticket links. Supply is the Phase 1 bottleneck
  (live: 0 real upcoming events, checkpoint Sun 20 Dec wants 40+), Bake This said yes and its
  shows are sold on yesticket.org, and the reply draft promises to add them "this week". yesticket
  pages carry no schema.org event data, so yesterday's import only filled title and description;
  every other date, time, place and price had to be typed. Other open product items still wait on
  the owner or on real data.
- What changed: for pages without event data the import also reads the link preview title
  (yesticket's "… am 28.01.2027 im Heppel & Ettlich in München" or the English "… on the Dec 8,
  2026 in …") and the visible text: date with start and end time (German and English formats),
  place, street address with postcode, and ticket prices ("Pre-sales 22.00 EUR" → Vorverkauf 22 €).
  This works for any organizer page that writes its dates this way, not only yesticket. The note
  under the link says the values were read from the page text and need a closer look. Comedy,
  Impro and Theater titles get the category Kultur.
- Checks: typecheck, lint, 408 unit tests (5 new, from yesticket's 8 Dec page as the web tool
  showed it: title, preview and text formats, dates in scripts ignored, impossible dates and
  prices in sentences ignored), database tests, social tests, web export, smoke 23/23. No
  migration.
- Couldn't check: the raw yesticket HTML (the cloud shell can't open it; the web tool only shows
  the text). If a real link fills less than expected, the form still shows what's missing.
- Noticed: the live check's "app errors (24 hours)" shows one "App unerwartet beendet (im
  Vordergrund …)" on /onboarding, the native end-of-app note from 5 Dec. One report, probably a
  tester's phone; can't read details (the Supabase connector here only sees another project).
  Watch whether it repeats before step 2 (native stack traces).
- Next: try a Bake This yesticket link in Verwaltung → Veranstalter → Event eintragen after the
  merge (or on the nightly preview).
- Owner: nothing new. Live with the next merge of "Nightly work".

## 2026-12-07 (growth run, 04:17, Monday)

- Chose: outreach day 5. Supply is still the Phase 1 bottleneck (checkpoint Sun 20 Dec: 12
  organizers live) and no follow-up is due before Thu 10 Dec.
- What changed: two permission-first first contacts from partner@hyveup.de with the one-pager:
  Fachschaft Jura LMU (fachschaft@jura.uni-muenchen.de, from the Fachschaft's own Satirius
  booklet; their contact page shows the same address masked) and Fachschaft Medizin LMU
  (info@fachschaft-medizin.de, their LMU page). Both annotations "Sent (send) … from
  partner@hyveup.de". No dates named. Texts and sources in `marketing/outreach/day-6.md`.
- Not sent: Vereinsheim and Heppel & Ettlich (Impressum/Kontakt pages answer with an error from
  the cloud), ESN MESA and ISARNOISE (no address, Instagram-DM nötig), Medium Rare (Meetup only).
- Replies: **Bake This (Jodi) said yes in principle** on 6 Dec and asks three things: free for 3
  years with no hidden costs, removal at any time, link to their yesticket.de page. Draft answer
  in `marketing/outreach/replies.md` §Q; logged as replied (no further automatic mails).
- Next: Thu 10 Dec follow-ups for round 5 (UniKult, fastfood theater, Unterfahrt, Studio Babo,
  Kamishovka, Kulturhaus Milbertshofen); Fri 11 Dec for the 4 Dec four (ArtSpace, STROM, Rote
  Sonne, The Shamrock); round 6 of new organizers is needed (prepared rounds are nearly used up).
- Owner: answer Bake This (draft §Q, 2 min); look up the e-mail address of Vereinsheim and
  Heppel & Ettlich on their Impressum pages (1 min each).

## 2026-12-07 (nightly product run, 01:57, Monday)

- Chose: "Von Website übernehmen" for the team's "Event eintragen". Supply is the Phase 1
  bottleneck (live: 0 real upcoming events; checkpoint Sun 20 Dec wants 40+), and since the
  permission-first outreach the team enters every organizer's events by hand. Each yes means
  typing several dates from their website; this cuts that to pasting a link and checking. The
  other open product items still wait on the owner or on real data.
- What changed: a link field on top of the form (Verwaltung → Veranstalter → Event eintragen).
  "Übernehmen" reads the page's schema.org event data (what Google's event results use) and fills
  title, description, date, times (in German time), address, prices, website and category; a
  line says what to check (no event data, cancelled, date over, no time or address). Nothing is
  saved until "Event eintragen"; photos are never taken over. New Vercel function
  `api/event-import.js`: team accounts only (checked against Supabase before fetching), public
  http(s) only, private networks refused also after redirects, 6 s and 2 MB limits, returns only
  the event fields. Playbook `onboarding.md` D mentions it.
- Decided myself (overrule if you like): team only for now; the field's place and look (design
  check list).
- Checks: typecheck, lint, 404 unit tests (14 new: parsing incl. @graph, UTC → German time,
  prices, fallback, address and redirect guards, team-only), 100 database tests, 18 social
  tests, web export, smoke 23/23 (new step fills the form from a link in the demo). No migration.
- Couldn't check: real organizer pages (the cloud shell can't open them) and the function on
  Vercel itself; the live check gets a new line that runs the team check against the live
  database, and the nightly preview has the function once Vercel deploys.
- Next: try it on a real organizer page on the nightly preview or after the merge; if a common
  site (e.g. Eventbrite, RA, Instagram) gives nothing, extend the parser.
- Owner: nothing. Live with the next merge of "Nightly work".

## 2026-12-06 (growth run, 04:17, Sunday)

- Chose: outreach day 4, the rest of round 4. Supply is still the Phase 1 bottleneck (checkpoint
  Sun 20 Dec: 12 organizers live) and no follow-up is due before Thu 10 Dec.
- What changed: found a way to read organizers' own sites from the cloud again (search limited to
  their domain, then open the Impressum URL the search returns). Four permission-first first
  contacts from partner@hyveup.de with the one-pager: Bake This (English), Montuno Club (English),
  Köşk (koesk@kjr-m.de), StuVe HM (vorstand-stuve@hm.edu). Every annotation "Sent (send) … from
  partner@hyveup.de". No dates named (Bake This show nearly sold out, Köşk Teesalons end 15 Dec,
  Montuno's schedule shows no dates). Texts and sources in `marketing/outreach/day-5.md`, sent log
  updated. Vereinsheim's Impressum still answers with an error.
- Replies: Gmail searched for every logged organizer address since 5 Dec: none.
- Next: Thu 10 Dec follow-ups for round 5, Fri 11 Dec for the 4 Dec four, Sat 12 Dec for the
  5 Dec four, Sun 13 Dec for tonight's four; Wed 9 Dec re-check Roundup #6; outreach day 5
  (Fachschaft Jura LMU, ESN MESA, Vereinsheim, Medium Rare).
- Owner: nothing new.

## 2026-12-06 (nightly product run, 01:57, Sunday)

- Chose: split the sign-up in the anonymous funnel. Every other open product item still waits on
  the owner (search field design, Apple account, OAuth) or on real data (server search, native
  stack traces). The live check's numbers for the first beta week show 30 visits, 4 sign-ups
  started and only 1 new person, and nothing told us whether the other three gave up at the
  form or never got the code e-mail. With the Play testers and the 7 Jan public release coming,
  a broken code mail would silently cost every new user, so this is worth knowing now.
- What changed: two new funnel steps between "Registrierung begonnen" and "Registriert":
  "Daten eingegeben" and "Code angefordert", shown in Verwaltung → Zahlen → "Wege durch die App".
  Migration `20261206010000_funnel_signup_steps`; Datenschutz section 5 lists the two steps
  (Stand 6. Dezember 2026). Nothing else in the app changes.
- How to read it: many at "Code angefordert" but few at "Registriert" means the code e-mail
  (spam folder, Brevo); people stopping before "Daten eingegeben" means the form.
- Checks: typecheck, lint, 390 unit tests (1 new: the app's step list and the database's must
  match; the label test updated), 100 database tests (funnel test extended), 18 social tests,
  web export, smoke 23/23.
- Couldn't check: the live numbers themselves; the Supabase connector in this session only sees
  another project ("qnav-intel"), not hyve-up. The daily live check still reports them.
- CI: on the push run the smoke test's Verwaltung flow timed out once on a click (the PR run of
  the same commit and three local runs passed, so flaky); its failure screenshot then couldn't be
  uploaded because the name had a colon. Fixed the screenshot name in `scripts/smoke.py`.
- Next: after the merge, read the funnel in Verwaltung for a week; if the code step is the leak,
  look at the code e-mail (sender, spam score, resend). Otherwise outreach support.
- Owner: nothing. Live with the next merge of "Nightly work".

## 2026-12-05 (product run, manual fire 10:46 by the owner, Saturday)

- Chose: step 1 of native crash reporting. Every other open product item waits on the owner
  (search field design, Apple account, OAuth, heart on the event page) or can't be tested from
  the cloud (draggable map pin). The Play closed test runs on real phones now, and the iOS build
  follows for TestFlight; until now a crash in native code or an out-of-memory end left no trace.
- What changed: iOS/Android release builds keep a small note on the device (open on screen or
  not, last screen, version). A start that finds the app was still "open on screen" sends one
  anonymous fatal report through the existing reporter: "App unerwartet beendet (beim Start …)" or
  "(im Vordergrund …)", with that screen, version and how long the session ran at least. Closing
  from the app switcher, development reloads, the web and JS crashes already reported aren't
  counted. No new library, no migration; reaches phones with the next build. Datenschutz
  sections 5 and 10 say so (Stand 5. Dezember 2026).
- Decided myself (overrule if you like): that device note counts as strictly necessary
  (§ 25 Abs. 2 Nr. 2 TDDDG, like the login), so no consent; added to the lawyer's check list in
  `marketing/legal/README.md`, and it can be switched off in one place.
- Checks: typecheck, lint, 386 unit tests (8 new), 100 database tests, 18 social tests, web
  export, smoke 23/23. Merged the growth run's outreach day 4 (marketing only) before pushing.
- Next: read crash reports in Verwaltung/SQL once testers run the next Android build; step 2
  (native stack traces) only if they show crashes we can't explain.
- Owner: nothing new.
## 2026-12-05 (product run restarted by the owner, ~10:50, Saturday)

- Chose: text search, on the owner's "start again" (the hand-over was already done). Real
  organizer events are starting to arrive, and the search pill looked like a search but only
  opened the filters; "find Rote Sonne / Olympiapark / Jazz" is the first thing a guest tries.
  Contained (no migration), so it fits before the weekly limit resets at 12:00.
- What changed: "Suche" field at the top of the filter sheet; every typed word must match the
  title, tagline, place, district, address, organizer or category (case, accents and ß ignored);
  combines with category, date and price; the pill shows the words; not kept after a restart.
  Works on the map, the list and Entdecke, on mock and live data.
- Decided myself (overrule if you like): the field in the filter sheet instead of typing into the
  pill; search on the device (server search later, once there are hundreds of events).
- Checks: typecheck, lint, 381 unit tests (3 new), 100 database tests, 18 social tests, web export,
  smoke 23/23 (search "olympiapark", list shows only The Concert, a search without results resets).
- Report: none sent for this run (the Saturday report went out twice already); it goes into
  Sunday's growth report.
- Owner: nothing. Live with the next merge of "Nightly work".

## 2026-12-05 (second firing of the product run, 10:45, Saturday)

- Chose: no new code. Tonight's Saturday item was already finished and pushed by the 01:57 run
  (entry below), and at 10:45 a second big item would eat into the owner's daytime 5-hour window.
- Checked: PR #47 "Nightly work" open; head `7acee49` has CI (check, live) and the Vercel preview
  green. The 01:57 entry doesn't record a Saturday report, so this run sent it (both addresses).
- Next: Sunday 01:57 product run; candidates as below (native crash reporting with the store
  builds, the search field once the design question is answered), otherwise outreach support.
- Owner: nothing new.

## 2026-12-05 (growth run, manual Saturday run by the owner, ~10:45)

- Chose: outreach day 3. Supply is the Phase 1 bottleneck (checkpoint Sun 20 Dec: 12 organizers
  live) and day 3 was the next growth item; no follow-up is due before Thu 10 Dec. Stayed in
  `marketing/` and `docs/` because the product run was on the branch at the same time.
- What changed: this time the cloud could read four organizers' own websites, so four
  permission-first first contacts went out from partner@hyveup.de with the one-pager: Neuraum,
  Harry Klein, Substanz, Glockenbachwerkstatt. Every annotation "Sent (send) … from
  partner@hyveup.de". Dates re-checked on their sites today: Substanz Munich Music Quiz Tue 15 Dec
  (no pub-quiz date after 2 Dec on its own site, so the quiz isn't named); ambioSonics Mon 14 Dec
  and Mon 11 Jan, free entry; Neuraum and Harry Klein without a date. Texts and address sources in
  `marketing/outreach/day-4.md`, sent log updated.
- Replies: Gmail searched for every logged organizer address since 4 Dec: none.
- Not merged here: the product run's second firing this morning handles "Nightly work" and has
  already sent today's report; this run adds only marketing texts and the log, so it leaves the
  merge to the next run. (Outreach runs from `main`'s workflow, which is unchanged.)
- Next: Thu 10 Dec follow-ups for round 5, Fri 11 Dec for the 4 Dec four, Sat 12 Dec for today's
  four; Wed 9 Dec re-check Roundup #6; rest of round 4 once addresses are known.
- Owner: optional, Impressum addresses for Vereinsheim, Bake This, Medium Rare, Köşk (1 minute
  each) into `restart.md`.

## 2026-12-05 (nightly product run, 01:57, Saturday)

- Chose: step 2c of "events for organizers without an account", the last open step and a
  Saturday-sized item. With the permission-first outreach the team now posts for organizers
  without an account; the first ones that later sign up as a company (the one-pager and every
  mail point to /veranstalter) would have found an empty profile next to the team's one with all
  their events, and the team would have had to delete and re-enter everything.
- What changed: Verwaltung → Veranstalter now shows on an organizer's card when a company account
  has signed up with its e-mail address ("Hat jetzt ein eigenes Unternehmenskonto: …"). "An Konto
  übergeben" (or, without a match, "An ein Unternehmenskonto übergeben" with an e-mail to type)
  asks once more and hands it over: same profile and links, verified, the company's own name and
  details; its events, photos, deals and vouchers become the company's, and what the company had
  posted before moves under the same profile. The card then leaves Veranstalter and the company
  appears under Unternehmen. Migration `20261205010000_team_organizer_handover`.
- Decided myself (overrule if you like): the team decides each hand-over (nothing moves by itself
  at sign-up); the company's own name wins; it can't be undone in the app.
- Fixed on the way (would have bitten after a hand-over): a team member's "Konto löschen" would
  have deleted the photos of events that now belong to a company, and the company couldn't copy
  an event whose photos the team uploaded.
- Checks: typecheck, lint, 377 unit tests (2 new: mock and Supabase hand-over), 100 database tests
  (1 new: match only for confirmed company accounts, only the team, only team organizers; events,
  report, block, logo and details move; the company edits and copies, the team can't any more; the
  member keeps the photo files), 18 social tests, web export, smoke 23/23 (Sing Circle signs up
  through /veranstalter, the second team login hands it over, the company edits its event).
- Second step, same night: the owner e-mail about a new company account now says when it matches
  an organizer the team posts for ("Passt zu „Sing Circle“ … bitte „An Konto übergeben“"), so the
  hand-over isn't missed. Migration `20261205020000_company_notification_team_match`, 1 unit test,
  database test extended; all checks again green (378 unit, 100 database, smoke 23/23).
- Next: with this the "we post for you" feature is complete. Next product candidates: native crash
  reporting with the store builds, or the search field once the design question is answered.
- Owner: nothing. Live with the next merge of "Nightly work".

## 2026-12-04 (growth run, evening, Friday)

- Chose: outreach day 2. Supply is the Phase 1 bottleneck (checkpoint Sun 20 Dec: 12 organizers
  live), and the owner unblocked it this afternoon with the Impressum addresses and the
  permission-first rule.
- What changed: four first contacts sent from partner@hyveup.de with the one-pager, each one
  asking "Dürfen wir Ihre Events auf hyve up zeigen?" early and as the last line, no account line,
  no deals or numbers: ArtSpace, STROM (Mambo Kurt 12 Dec re-checked on regioactive/mvp), Rote
  Sonne (no date), The Shamrock (English, English one-pager; weekly karaoke/quiz re-checked on
  shamrockmunich.de). Every annotation "Sent (send) … from partner@hyveup.de". Texts in
  `marketing/outreach/day-3.md`, sent log updated. Link & Bikini skipped (domain doesn't resolve).
- Replies: Gmail searched for every logged organizer address since 3 Dec: none.
- Merged "Nightly work" into `main` (PR #46) after CI and Vercel were green on the head and
  database tests passed 99/99 here: the evening product run's account-deletion hand-over is live;
  the "Database migrations" run and the production deploy after the merge succeeded. Report sent.
- Next: Thu 10 Dec follow-ups for round 5, Fri 11 Dec for tonight's four; day 3 (Neuraum, Harry
  Klein, round 4) needs addresses.
- Owner: optional, addresses for Neuraum, Harry Klein, Substanz, Vereinsheim, Bake This, Medium
  Rare, Glockenbachwerkstatt, Köşk (Impressum, 1 minute each) into `restart.md`.

## 2026-12-04 (nightly product run, started late at 21:46, Friday)

- Chose: the open safety item of "events for organizers without an account": the team's organizer
  events belonged to whoever entered them, so "Konto löschen" on that team member's account would
  have deleted Sing Circle's evening and its photos for everybody. Small, and it protects the
  first real organizer data before it goes on the map next week. Step 2c (hand-over to an
  organizer's own account) matters less since the permission-first decision (organizers don't
  need an account).
- What changed: when a team member deletes the account, the events for organizers without an
  account go to the longest-standing other team member, with photos and deal; the app leaves those
  photos in place while emptying the member's folders. If nobody else on the team could take them
  over, the app says so ("Du bist das einzige Teammitglied …") before anything is removed. Own
  events, likes and vouchers go as before. Mock does the same (the other demo team login takes
  over). Migration `20261204220000_team_events_outlive_member`.
- Decided myself (overrule if you like): automatic hand-over to the longest-standing member, no
  screen to pick who.
- Checks: typecheck, lint, 375 unit tests (4 new: mock hand-over, photos kept, refusal before any
  file is removed, a database without the new function), 99 database tests (1 new: hand-over with
  photo and deal, refusal for the last member, helpers closed), 18 social tests, web export, smoke
  23/23. Live check lists `prepare_account_deletion` and the helpers. Its first run on `nightly`
  caught that "Konto löschen" stalled on the preview, which uses the live database without the
  new function until the merge; the app now goes ahead without it (as before) in that case, so
  the preview and the minute between merge and migration both work.
- Next: step 2c, or whatever the growth run needs for Sing Circle's onboarding.
- Owner: nothing. Live with the next merge of "Nightly work".

## 2026-12-04 (growth run, 04:17, Friday)

- Chose: the Friday re-check of post 13 "Winter in München mit nur 10 €?", the one dated item
  due tonight; without it the Reel would keep its hold and not post on Sunday.
- What changed: all five cards checked on muenchen.de and still right: Eiszauber 10:30–13 Uhr 8 €
  (until 10 Jan, rental extra), Tollwood grounds free until 23 Dec, Adventsmusik vom
  Rathausbalkon So–Do 17:15 (free), Krampuslauf So 13 Dec 15–17 Uhr (free, not cancelled). No snow
  confirmed for Sunday, so card 5 stays Schlosspark Nymphenburg. No re-render needed; hold
  removed. Posts Sun 6 Dec 19:00 once "Nightly work" is merged.
- Outreach: nothing sent. No follow-up is due (the six round-5 mails are due from Thu 10 Dec,
  everyone else has had their one follow-up). New first contacts still need addresses: the
  Impressum pages of Heppel & Ettlich, The Shamrock and Rote Sonne were refused again;
  shamrockmunich.de's home page has only a phone number and a contact form. Gmail searched for
  every logged organizer address since 2 Dec: no reply.
- Merged "Nightly work" into `main` (PR #45): the team can set logos for organizers without an
  account, and post 13 is released for Sunday. Database tests 98/98 tonight, CI and Vercel green,
  the "Database migrations" run after the merge succeeded, production deploy green.
- Checks: social queue tests, database tests.
- Next: Wed 9 Dec re-check Roundup #6; Thu 10 Dec follow-ups for the six round-5 organizers.
- Owner: Sing Circle answer (`replies.md` §P) if not done; the five Impressum addresses into
  `restart.md` to unblock new first contacts.

## 2026-12-04 (nightly product run, 01:57, Friday)

- Chose: step 2b' of "events for organizers without an account": the organizer's logo. Next in
  yesterday's log and small; Sing Circle's 10 Dec evening goes on the map next week and would
  otherwise show grey initials on its pin, card and profile, while every company with an account
  can show its logo.
- What changed: in Verwaltung → Veranstalter each card shows the organizer's logo circle (initials
  until there is one); tap it to pick a picture (cropped square, scaled down, saved at once),
  "Entfernen" removes it. Pins, event cards and the profile show it right away. Any team member can
  set or replace it. Stored in a shared team folder of the logo storage, so it survives a team
  member deleting their account. The intro text on that tab now says every team member changes
  details, logo and events (it still said only whoever entered an event could change it).
  Migration `20261204010000_team_organizer_logo`.
- Decided myself (overrule if you like): the team folder rather than the uploading member's own
  folder, so logos never vanish with a member's account.
- Checks: typecheck, lint, 371 unit tests (1 new: upload into the team folder, old file deleted,
  refusals clean up; mock: event and profile show the logo), 98 database tests (team organizer test
  extended: only the team uploads into and deletes from the team folder, only uploaded files in
  that organizer's folder can be linked, a second team member replaces the logo), 18 social tests,
  web export, smoke 23/23 (the team uploads Sing Circle's logo from its card), live check lists the
  new function.
- Next: step 2c (hand an organizer over to its own company account when it signs up with the same
  e-mail), or the small admin function that moves a leaving team member's organizer events to
  another member.
- Owner: nothing new. Live with the next merge of "Nightly work".

## 2026-12-03 (growth run, 04:17, Thursday)

- Chose: outreach. Supply is the Phase 1 bottleneck (checkpoint Sun 20 Dec: 12 organizers live) and
  outreach had stalled for three nights on addresses the cloud can't read (rounds 3 and 4; Rote
  Sonne's site again refused tonight). Round 5 already had six addresses read on the organizers'
  own websites on 28 Nov, so those went first.
- What changed: six first contacts sent from partner@hyveup.de with the one-pager (UniKult LMU,
  fastfood theater, Jazzclub Unterfahrt, Studio Babo, Kamishovka, Kulturhaus Milbertshofen), every
  workflow annotation "Sent … from partner@hyveup.de". Texts rewritten for the 20 Nov offer (no
  deals, codes or numbers; 3 years free; photos optional) and saved in `marketing/outreach/day-2.md`;
  dates re-checked on in-muenchen.de. Sent log updated.
- Merged "Nightly work" into `main` (PR #44): team members can now edit the team's organizer
  events, the round-5 texts, and Roundup #5 (posts tonight 18:00). Database tests 98/98 tonight,
  CI and Vercel green, the "Database migrations" run after the merge succeeded, production deploy
  green.
- Replies: Gmail searched for every logged organizer address since 1 Dec: none.
- Next: Fri 4 Dec re-check post 13 ("Winter mit nur 10 €"); follow-ups for these six from Thu
  10 Dec; rounds 3/4 still need addresses.
- Owner: Sing Circle answer (`replies.md` §P) if not done; addresses for ArtSpace, STROM, Rote
  Sonne, Link & Bikini, The Shamrock (Impressum, 1 minute each) into `restart.md`.

## 2026-12-03 (nightly product run, 01:57, Thursday)

- Chose: step 2b of "events for organizers without an account", the half that matters this week:
  every team member can now fix the events the team entered for an organizer. With Sing Circle's
  10 Dec evening about to go on the map and two people on the team posting, only whoever had
  entered an event could change a wrong time or delete it. The logo half of step 2b is split off
  as its own roadmap item.
- What changed: the pencil ("Event bearbeiten") shows for every team member on events of the
  team's organizers, with the voucher code and photos; "Kopieren" for those events on the
  organizer's profile; deleting works too. A team member's private events, the sample events and
  companies' events stay with their creator, and the event keeps the first member as its creator.
  Migration `20261203010000_team_shared_events` (team rules for events, photos and deals; the
  voucher code for the team; `event_cards.organizer_team_managed`). Demo: `team2@hyveup.de` is a
  second team login on the mock.
- Decided myself (overrule if you like): any team member may delete these events, like the
  creator; no extra confirmation beyond the existing "Event löschen" question.
- Checks: typecheck, lint, 370 unit tests (3 new), 98 database tests (1 new: a second team
  member changes the event, its deal and media and deletes it; people, companies and the team on
  private, sample or company events can't), 18 social tests, web export, smoke (a second team
  login renames Sing Circle's evening).
- Next: logo for team organizers (step 2b'), or step 2c (hand over to the organizer's own account
  when it signs up). Noted in the roadmap: before a team member deletes their account, their
  team events need to move to another member.
- Owner: nothing new. Live with the next merge of "Nightly work".

## 2026-12-02 (growth run, 04:17, Wednesday)

- Chose: the Wednesday re-check of Roundup #5, the Reel that posts Thu 3 Dec 18:00. It was the
  one dated item due tonight, and without it the post would have kept its hold.
- What changed: all five events checked on in-muenchen.de, mvp.de and muenchen.de: all still on,
  none sold out or cancelled. Start times now on the cards and in the caption (HALLER Sa 20 Uhr,
  Chloe Slater Sa 19:30, Ikokuya Sa 20:30 with J-Pop covers for 9 €, Tonic Walter So 20 Uhr,
  Tollwood Sa/So from 11, free). No partner event yet for card 1. Re-rendered (21 s), frames
  looked at, hold removed; social tests pass.
- Outreach: nothing sent. No follow-up is due (every organizer has had its one follow-up; Sing
  Circle replied). For new first contacts the run again could not open any organizer's own website
  (Rote Sonne, Vereinsheim refused; searches only return listing sites), so no address could be
  confirmed from the organizer's own Kontakt/Impressum page. Gmail searched for every logged
  organizer address since 30 Nov: no new reply.
- Checks: social queue tests; database tests run before the merge.
- Next: Fri 4 Dec re-check post 13 ("Winter mit nur 10 €"); outreach day 2 as soon as addresses
  are in `restart.md`.
- Owner: answer Sing Circle (`replies.md` §P) if not done yet. To unblock outreach: look up the
  e-mail on the Impressum page of ArtSpace, STROM, Rote Sonne, Link & Bikini and The Shamrock
  (1 minute each) and paste them into the "Tag 2" line of `restart.md` or reply to the report;
  the next run sends from partner@hyveup.de.

## 2026-12-02 (nightly product run, 01:57, Wednesday)

- Chose: step 2a of "events for organizers without an account", next in yesterday's log. With
  Sing Circle about to go on the map, the team could add an organizer but never fix it: a typo
  in its name, a changed e-mail or the venue would have stayed wrong on every event and the
  profile. Small, and the owner uses it the first time an organizer says yes.
- What changed: in Verwaltung → Veranstalter each card has "Angaben ändern" (name, e-mail,
  address; Speichern / Abbrechen). Any team member can do it. Events, map and the organizer's
  profile show the new name right away. Two team organizers can't share a name; sample
  organizers and companies with their own account can't be changed this way. Migration
  `20261202010000_team_organizer_update`.
- Decided myself (overrule if you like): the button sits next to "Event eintragen" in the
  outline style; the form opens inside the card. Clearing e-mail or address removes it.
- Checks: typecheck, lint, 367 unit tests (2 new), 97 database tests (the organizer test now
  also covers renaming: only the team, only its organizers, no duplicate names), 18 social
  tests, web export, smoke 23/23 (renames Sing Circle and checks the event follows); screenshot
  looked at.
- Next: step 2b (logo, any team member edits the team's events) or 2c (hand over to the
  organizer's own account when it signs up).
- Owner: nothing new. Live with the next merge of "Nightly work".

## 2026-12-01 (growth run, 04:17, Tuesday)

- Chose: the "yes" playbook. The product run made it possible for the team to post events for
  organizers without an account, but `onboarding.md` (what to do after a "Ja") still asked for
  deals, an account with a code, and promised Monday numbers, against the offer of 20 Nov. With
  Sing Circle waiting for an answer, the next yes should go from reply to map in one day.
- What changed: `onboarding.md` rewritten: five steps (reply → Verwaltung → Veranstalter → event
  → welcome mail → add new dates weekly), the reply to a yes and the welcome mail in German and
  English, a short consent sentence only for photos/videos, step by step for the new Veranstalter
  tab, own account only on request; deals, door note and numbers kept but marked "only on
  request". Outreach README points to it.
- Decided myself (overrule if you like): a written "Ja" is enough to list dates, place, price and
  ticket link; photos and logos only after sentence C or when they send them. If the Wed run can't
  open the listings for Roundup #5, it lifts the hold anyway (caption says "ohne Gewähr").
- Outreach: nothing sent. No follow-up is due (all sent 26 and 29 Nov; Sing Circle replied), and
  the run could not open any organizer website (web pages are refused for unattended runs), so
  no new address could be confirmed from the organizer's own site. Gmail searched for every
  logged organizer address since 29 Nov: no new reply; Sing Circle's question is still unanswered.
- Checks: docs only (no app code changed).
- Next: Wed 2 Dec re-check Roundup #5 and lift its hold; outreach day 2 once addresses are there.
- Owner: answer Sing Circle (draft `replies.md` §P, 3 min) so their 10 Dec evening can go on
  the map; then `onboarding.md` A and D. Optional: five Impressum addresses for day 2.

## 2026-12-01 (nightly product run, 01:57, Tuesday)

- Chose: a way for the team to post events for organizers who said yes. Since 20 Nov the offer is
  "permission to post, we enter your events from your website or Instagram", and Sing Circle's
  10 Dec evening is meant to go on the map this week, but the app could only publish events under
  a company account the organizer creates itself. That was the gap between a "yes" and an event
  on the map (Phase 1 target: 40+ real events by 20 Dec).
- What changed: Verwaltung has a new tab "Veranstalter". "Veranstalter anlegen" (name, optional
  e-mail and address) adds an organizer without an account and opens the Erstelle form for it;
  "Event eintragen" on its card adds more. The events show under the organizer's name with the
  purple check everywhere (map, list, feed, its profile page). Whoever entered an event can
  change, copy (weekly nights stay under the organizer) and delete it. These events count in
  Verwaltung → Zahlen "Beta-Wochen". Migration `20261201010000_team_organizers`.
- Decided myself (overrule if you like): such organizers are verified from the start (the team
  has their okay in writing); they are not listed under Unternehmen or Partner (no account, no
  Monday mail); only the person who entered an event can edit it for now.
- Checks: typecheck, lint, 365 unit tests (4 new), 97 database tests (1 new: nobody but the team
  can post under these organizers, and the team can't post under the sample or company
  organizers), 18 social tests, web export, smoke 23/23 (new flow: add Sing Circle, enter an
  event, see it on the event page and the organizer's profile); screenshots looked at.
- Next: step 2 (edit an organizer's details and logo, any team member edits, hand over to the
  organizer's own account when it signs up), or the next product item.
- Owner: after the next merge of "Nightly work": Profil → Verwaltung → Veranstalter → "Sing
  Circle" → enter the 10 Dec evening (once they have said yes). Optional: the Datenschutz says
  how organizers' contact details are kept; worth a line in the legal review that the team now
  enters some itself.

## 2026-11-30 (growth run, 04:17, Monday)

- Chose: the first organizer reply. Sing Circle (Federico) answered yesterday's mail in English:
  "I wasn't able to understand your offer and what is expected. I see you start in 2027." A
  warm lead beats new cold mails, and the confusion came from our one-pager.
- What changed: a ready English reply for the owner (`marketing/outreach/replies.md` §P: what we
  ask, what they do (nothing), cost (nothing, 3 years), and that hyveup.de is live now and the
  apps follow in January, so their 10 Dec evening can go on the map this week). An English
  one-pager (`one-pager-en.pdf`, `render.py --lang en`), and the "Outreach mail" workflow can
  attach it (`inputs[one_pager_lang]=en`, 2 new unit tests). Both one-pagers' "Wann/When" box now
  says live today, apps from January, big campaign in April (it said only "start summer 2027").
  Sent log: Sing Circle marked `replied: …`, so the workflow refuses further automatic mail there.
- Outreach: nothing sent. No follow-ups are due (round 1 and 2 got theirs on 26 and 29 Nov), and
  none of the day-2 organizers' websites (ArtSpace, STROM, Rote Sonne, Link & Bikini, The
  Shamrock) could be opened from the cloud tonight, so no address was confirmed from their own
  site. Searched Gmail for every logged organizer address since 28 Nov: only Sing Circle replied.
- Decided myself (overrule if you like): English replies get English answers and the English
  one-pager; the reply promises events can be taken down any time.
- Checks: typecheck, lint, unit tests, database tests, social tests, web export, smoke (see PR
  comment); both PDFs rendered and looked at.
- Next: outreach day 2 again (addresses from the owner would unblock it); follow-ups for Sing
  Circle are off (it replied). Content: Wed 2 Dec re-check Roundup #5.
- Owner: answer Sing Circle with the draft (3 min, today). Optional: look up five Impressum
  addresses so the runs can send day 2.

## 2026-11-30 (nightly product run, 01:57, Monday)

- Chose: the beta analytics ("where do people drop off?"), the last open product item that
  doesn't wait for the owner. The login-button blocker for 14 Dec was already done (hidden since
  17 Nov), and the quiet beta from 7 Jan needs this before the first real users arrive.
- Decided myself (overrule if you like): our own anonymous funnel in Supabase instead of PostHog,
  like the error reporter. No account for you, no new company in the Datenschutz, no cookie or
  consent banner, because nothing is stored on the phone or in the browser.
- What changed: the app counts eight steps, each once per visit: App geöffnet → Einführung
  abgeschlossen → Event angesehen → Event gemerkt → Registrierung begonnen → Registriert →
  Voucher gesichert, and Event erstellt for companies. Stored: step, platform, signed in or not,
  a random visit id that lives only in memory. Never who. Your own team accounts and test
  browsers (smoke test, the daily live check on hyveup.de) don't count. Verwaltung → Zahlen has a
  new box "Wege durch die App" (7 or 30 days, with the share of opened apps); the live check's
  "Live numbers" add visits and sign-ups started. Datenschutz section 5 has a "Nutzungsstatistik"
  paragraph (Stand 30. November 2026). Migration `20261130010000_app_steps`.
- Checks: typecheck, lint, 359 unit tests (5 new), 96 database tests (1 new), 18 social tests,
  web export, smoke 22/22 (Zahlen shows the funnel and switches to 30 days); screenshot looked at.
- Next: after the merge, open Verwaltung → Zahlen once to see the first counts. Product items left
  mostly wait on you (Apple account, search field design) — the next run can pick the store
  listing or a design-check item.
- Owner: nothing new. Live with the next merge of "Nightly work".

## 2026-11-29 (growth run, 04:17, Sunday)

- Chose: restart the organizer outreach from partner@hyveup.de (the prompt now names it, the
  workflow is on `main`). Supply is the Phase 1 bottleneck, and the five round-2 follow-ups were
  due since 25 Nov.
- Found first: the one-pager attached to first contacts still promised deals, vouchers, numbers
  and "Gründungspartner bis Ende 2027", against the owner's offer of 20 Nov. Rewrote it ("3 Jahre
  kostenlos", "Nur Ihr Okay", "Null Aufwand", "Fotos und Videos? Gern."; the event screenshot is
  cropped above the deal button), rendered with partner@ in the footer, and wrote the offer into
  the outreach README so later runs rewrite deal/number sentences in the round files.
- Replies: none (Gmail searched for every organizer address in the log since 27 Nov; the five
  round-2 threads have only the first mail).
- Merged PR #39 to main after CI and Vercel were green (no new migrations; last "Database
  migrations" run succeeded): live on hyveup.de is the product run's welcome-mail button in
  Verwaltung and the new one-pager; Vercel production for the merge commit is green.
- Outreach: test mail first (annotation "Sent (test) … from partner@hyveup.de"), then six mails:
  follow-ups to Silberfabrik, Entkorkte Kunst, Kongressbar, Palais, Backstage (text from
  `restart.md` plus one sentence with the current offer) and a first contact to Sing Circle
  (round 4, hello@singcircle.de from its own site, 10 Dec at LEGAL Club, deal and numbers lines
  removed, one-pager attached). Link & Bikini skipped: its site can't be read from the cloud.
  All six annotated "Sent (send)"; logged with run ids.
- Learned: starting several workflow runs at once cancels all but one waiting run (concurrency
  group). Four were cancelled, nothing was sent twice; resent one by one. Noted in the sent log.
- Next: outreach day 2 (ArtSpace, STROM, Rote Sonne, Fachschaft Medizin LMU, ISARNOISE and Link &
  Bikini need addresses from their own sites; otherwise round 4 from The Shamrock). Follow-ups to
  Sing Circle due from 6 Dec. Content: Wed 2 Dec re-check Roundup #5.
- Owner: answer any organizer reply personally (they land in Gmail via partner@).

## 2026-11-29 (nightly product run, 01:57, Sunday)

- Chose: Verwaltung step 4, the welcome-mail button, listed as "next" by yesterday's run and
  half done (database and API were already merged in PR #38). Finishes the Verwaltung item, so
  the first partner's onboarding needs no copy-pasting from the outreach kit.
- What changed: on a company's card in Verwaltung → Unternehmen, once it has an event (not for
  rejected companies), a line "Willkommens-Mail zu „<Event>“, <Tag, Datum, Uhrzeit>, mit Hinweis
  für die Tür" and the button "Willkommens-Mail schreiben", which opens the mail program with the
  §G mail of the outreach kit and the §H note for the door below it. The mail has the organizer
  page link, the next event (or the latest), the verified sentence only when verified, the deal
  paragraph and door note only with a deal, asks for the Instagram handle (none is stored), phone
  +49 1521 0689361 from the Impressum details, signed "Ihr hyve up Team". The event is loaded with
  the card, so the mail program opens straight from the tap (browsers block windows opened after
  a wait).
- Checks: typecheck, lint, 354 unit tests (4 new), 95 database tests, 18 social tests, web
  export, smoke 22/22 (new step: a Bar Neun event is added, the card shows the line, the opened
  mailto has the link, the verified sentence, the code and the door note); screenshot looked at.
- Decided myself (overrule if you like): the button stays on the card after the first mail (you
  may want to resend after a new event); the mail asks for the Instagram handle instead of
  writing "@[handle]"; the door note gives the hyve up number, not a person's name.
- Next: the next open product blocker in the roadmap (Google/Apple login buttons work or hidden
  by Mon 14 Dec), or the PostHog beta analytics.
- Owner: nothing new. After the next merge the button is live in Verwaltung.

## 2026-11-28 (nightly product run, manual fire 10:48, Saturday)

- Started by hand by the owner: as many product steps as possible until 13:30, next to a growth
  run on `nightly`. The 10:49 entry below ("no new work") was a second scheduled fire of the same
  task in this session, before the owner's request reached it; this entry replaces its "next".
  Stopped early at about 11:20 when the owner asked to just save the state.
- 1. Verwaltung → Partner (step 3): each company's week with the Monday numbers mail ready to
  open, the short WhatsApp text and a wa.me link for mobile numbers. Migration
  `20261128140000_admin_partner_numbers`.
- 2. Beta scorecard without the SQL editor: Verwaltung → Zahlen "Beta-Wochen" (last 6 weeks) and
  the live check's notice "Beta weeks", which the Sunday reports from 10 Jan can quote.
  Migration `20261128150000_beta_weeks`.
- 3. Welcome mail (Verwaltung step 4), half done: the database function and the API are pushed,
  the button is not (what's left is in the roadmap item).
- Mailbox: the owner's session set up partner@ (outreach sender) and kontakt@hyveup.de (public,
  `company.email`), both forwarding to Gmail. I had briefly sent companies' feedback to partner@
  and the beta reply-to to partner@; on merging I kept the growth run's choice (kontakt@ for
  both), so there is no change from me there.
- Checks: typecheck, lint, 350 unit tests, 95 database tests, social tests, web export; smoke
  22/22 after steps 1 and 2 (screenshots of both tabs looked at). After step 3 the smoke run was
  stopped halfway by the owner (all flows it reached passed; step 3 has no screen yet).
- Decided myself (overrule if you like): the Monday mail includes page views, is signed "Ihr hyve
  up Team" and is never sent automatically; rejected companies are left out of Partner.
- Not done this run: no PR comment, no Saturday report e-mail (the owner was in the session).
- Next: finish Verwaltung step 4 (the welcome-mail button), then the next blocker in the roadmap.
- Owner: nothing new. After the next merge, Verwaltung → Partner and the Beta-Wochen are live.

## 2026-11-28 (growth run, manual fire 10:48, Saturday)

- Started by hand by the owner, asking for as many growth steps as possible (stop new items by
  13:30, merge and report by 14:00), next to a product run on `nightly`, so this run stayed in
  `marketing/` and `docs/` and merged origin/nightly before every push. The 09:38/10:01 runs had
  done Roundups #6/#7, the beta kit and the announcement texts; not redone.
- Replies: none from any organizer in the log (Gmail searched for their addresses and domains
  from 28 Nov). Outreach stays paused: nothing sent, no drafts. The owner's session set up
  partner@ and kontakt@hyveup.de at 11:00 (commit 9b79dc0); this run's prompt still says
  paused, so sending waits for the prompt to name partner@hyveup.de.
- Five steps, each pushed on its own:
  1. Post 18 "Du bleibst über Weihnachten in München?" (Sun 20 Dec) and Roundup #8
     "Weihnachtsessen überstanden?" (Wed 23 Dec, only 25–27 Dec), picked early from
     muenchen.de and mvp.de's Christmas listing, rendered (21 s each, frames looked at), queued
     with holds. Every planned December Reel except the two owner-on-camera posts is now ready.
  2. Outreach round 4 re-checked for sending 7–9 Dec (`restart.md` §4): new paragraphs for
     Substanz (next quiz 6 Jan), Bake This (holiday show nearly sold out), Sing Circle (address
     hello@singcircle.de from its own site) and Köşk; Vereinsheim 14.12., Medium Rare 15.12.
     (Am Einlaß 2A) and ambioSonics 14.12./11.1. confirmed; tu film (TUM) taken out.
  3. Outreach round 5 written out in full (`round-5.md`): UniKult LMU (Uni-Ball 16 Jan, ticket
     sale 16 Dec), fastfood theater (Improcup from 23 Jan), Unterfahrt (Sunday jam 5 €), three
     pottery studios, Kulturhaus Milbertshofen, Heppel & Ettlich, a DM for the LMU Studiobühne,
     three bars as visits; addresses only from the organizers' own sites; send plan 10–14 Dec.
  4. Content plan part 3 (`marketing/content/january-february.md`): the quiet beta and Fasching,
     9 posts from 7 Jan to 11 Feb, the call to action switching to the stores on 7 Jan, Fasching
     dates checked on muenchen.de (Damische Ritter 31 Jan, München narrisch 7–9 Feb, Tanz der
     Marktweiber 9 Feb), a pick/re-check table.
  5. `roundup.py`: Reels dated from 7 Jan 2027 end on "Jetzt in der Beta · App Store & Google
     Play" (or `'cta': 'android'`); earlier Reels unchanged. Social tests 18/18 after each step.
- Decided myself (overrule if you like): post 18 has no 25 Dec club night (none listed) but a
  "Tanzverbot an Heiligabend" info card; the 26 Dec party goes to Roundup #8 so the two don't
  repeat; round 5 leaves out TUMChor and ZHS (TUM), Küchenteufel and Fachschaft BWL; two Reels a
  week during the beta, Rosenmontag/Faschingsdienstag as Stories only.
- Next: Wed 2 Dec re-check Roundup #5; Fri 4 Dec post 13; then the holds of #6, #7, post 18,
  #8 and post 20 on their dates. Outreach: once the prompt names partner@hyveup.de, `restart.md`
  day 1 (five follow-ups + Link & Bikini), then rounds 4 and 5.
- Owner: change the growth run's outreach paragraph to the new sender (partner@hyveup.de) when
  you want sending to restart.
- Merge: not done by this run. The parallel product run was still pushing app work at 11:19
  (Verwaltung step 3, the beta scorecard, "welcome mail step 1, no screen yet") with two new
  migrations (functions only; `npm run test:db` 93/93 here) and CI still running, so it decides
  the merge once its work is complete. PR #38 stays open. Report e-mail sent to both addresses.

## 2026-11-28 (nightly product run, second scheduled fire 10:49, Saturday)

- A second fire of the 01:57 task, 47 minutes after the delayed 10:02 run had already done
  tonight's product item (the beta mail sender), merged it (PR #37) and sent the Saturday report.
  Today has had five runs already, so this run did no new work, to leave the owner's shared usage
  window for the weekend. Only merged origin/main into `nightly` and wrote this entry. No e-mail.
- Next for the 01:57 run (Sunday): unchanged, Verwaltung "later" (Monday partner numbers mail) or
  the Telegram/feedback items once the mailbox exists.
- Owner: nothing new.

## 2026-11-28 (nightly product run, scheduled fire 10:02, Saturday)

- Started late (the 01:57 run was delayed until 10:02), after the owner's three manual runs at
  09:38 had already done Verwaltung step 2, the beta kit and Roundup #6, and PR #36 was merged.
  Kept it to one focused item, done before the weekly reset at 12:00, so the owner's day isn't
  eaten by a long run.
- Chose: the beta mail sender (the December product step of the beta kit, listed as next). The
  Verwaltung partner mail needs a design decision on who gets numbers; the sender doesn't, and
  without it the 11 Jan announcement depends on the owner accepting Brevo's marketing terms.
- What changed: GitHub Action "Beta mail" (started by hand only) with `preview` (counts and both
  e-mails as a download, sends nothing), `test` (both e-mails to the two owner addresses only)
  and `send` (needs "send beta mail" typed in, plus the store links). The texts are
  `announcement.md` §1 (guests) and §2 (organizers, with the signature from the outreach kit),
  as HTML and plain text, each with the person's own unsubscribe link and reply-to the hyveup.de
  mailbox; without an App Store link the "Android only" text is used. Migration
  `20261128120000_beta_mail` adds `waitlist.beta_mail_sent_at` and three service-role-only
  functions: nobody gets the e-mail twice, at most 100 go out in 24 hours, and a refused e-mail
  stops the run with the rest left for the next start. Live check knows the new functions.
- Checks: typecheck, lint, 334 unit tests (10 new), 92 database tests (1 new: closed to visitors
  and people, oldest first, unconfirmed never, once only, the 100-a-day cap), 18 social tests,
  web export, smoke 22/22. The guest e-mail rendered and looked at. The Action itself can only
  run on GitHub after the merge (workflow_dispatch needs the file on `main`).
- Decided myself (overrule if you like): reply-to defaults to hallo@hyveup.de (change it in the
  Run form if the mailbox gets another name); organizers get the outreach signature with the
  phone number; the guest e-mail is signed "Assylbek und Nisa".
- Next: Verwaltung "later" (Monday partner numbers mail) or the Telegram/feedback items once the
  mailbox exists.
- Owner: nothing now. After the merge you can try Actions → Beta mail → `preview` (safe, sends
  nothing); before 11 Jan run `test` once to see both e-mails in your inbox.

## 2026-11-28 (growth run, manual fire 10:01, Saturday)

- Started by hand at 10:01 together with a product run; that run works on `nightly`, so this run
  stayed in `marketing/` and `docs/` and merged origin/nightly before pushing. PR #36 (the 09:38
  runs) was merged into `main` at 10:01.
- Replies: none from any organizer in the log (Gmail searched for their addresses and domains
  from 28 Nov).
- Chose: Roundup #7 for Thu 17 Dec, the last Thursday Reel before Christmas and the next one
  without a render (the plan had it for Wed 16 Dec). With it, every Thursday until the holidays
  has a ready Reel even if runs are missed; the Wednesdays only re-check.
- What changed: "Letzte Chance vor Weihnachten: 5 Events am Wochenende": Killerpilze (Backstage
  Werk, Fr, ab 43 €), Blackout Problems' year-end show (Muffathalle, Sa, ab 39 €), Danger Dan
  (Zenith, Sa, ab 66 €), Pink Christmas's last day (Stephansplatz, So 14–22 Uhr), Tollwood's last
  weekend (free). From the mvp.de concert listing and muenchen.de; rendered (21 s, frames looked
  at), queued for Thu 17 Dec 18:00 with a hold listing the re-checks and four swaps. Social tests
  18/18.
- Decided myself: the Pink Christmas card shows its hours, not "free" (muenchen.de doesn't say
  entry is free); left out Night of the Proms and ACCEPT (70 €+, older audience) and the church
  concerts.
- Next: Wed 2 Dec re-check Roundup #5; Fri 4 Dec post 13; Wed 9 Dec Roundup #6; Wed 16 Dec
  Roundup #7; Fri 18 Dec post 18 (holiday ideas).
- Owner: nothing new; outreach stays paused until the hyveup.de mailbox is set up.
- Merge: done (PR #37, 10:18 Berlin), after the product run's beta-mail work was pushed and
  logged. CI and Vercel green on the head commit (bd9ab36), the last migrations run on main had
  succeeded, the one new migration (`beta_mail`) only adds a column and functions and passed the
  product run's database tests (92/92). Afterwards "Database migrations" succeeded on main and
  Vercel production built. Live: Roundup #7 in the queue (held), the Beta mail Action.
  The report e-mail went out before the merge; a short follow-up said it was merged.

## 2026-11-28 (nightly product run, manual fire 09:38, Saturday)

- Started by hand at the same moment as the growth run and the end-of-week sprint; those two
  stayed in `marketing/` and `docs/`, this run in the app code. Merged their pushes before mine.
  The night's Saturday report had already gone out, PR #35 (Verwaltung) was merged at 08:52 and
  on `main` the database migrations, live check, CI and Supabase functions all succeeded.
- Chose: Verwaltung step 2, the item logged as next. Without it, "Entfernt" on a reported event
  still meant opening the Supabase dashboard on a laptop to delete it, and reports must be
  handled within 24 hours.
- What changed: an open report on an event now shows "Event löschen" next to "Bleibt online".
  After a confirmation the event is deleted with its photos, deal and vouchers, every open
  report on it is marked "Entfernt", and the reports keep the event's title, so "Person
  informieren" still names it. Organizer reports keep "Entfernt". Migration
  `20261128100000_admin_remove_event` (function `admin_remove_event`, `reports.target_name`,
  storage policies that let only the team delete event photos and videos of other accounts).
- Checks: typecheck, lint, 324 unit tests (2 new), 91 database tests (1 new: refusals for
  visitors, people, companies and unconfirmed addresses, the files and both reports, only event
  media deletable), 18 social tests, web export, smoke 22/22 (the Verwaltung flow now reopens
  the report and deletes The Party; axe on the confirmation). Screenshot looked at.
- Decided myself (overrule if you like): deleting needs one confirmation; removed reports can't
  be reopened; the button is red only in the confirmation (same as the event's own delete).
- Next: Verwaltung "later" (the Monday numbers mail per partner); otherwise the beta mail sender.
- Owner: nothing new. After the next merge, the button is live on hyveup.de/verwaltung.

## 2026-11-28 (end-of-week sprint, manual fire 09:38, Saturday)

- Fired by hand at 09:38 with a note from the owner: about 1.5 hours, and the nightly and growth
  runs started at the same moment on `nightly`, so a growth item away from app code. This run
  stayed in `marketing/beta/` and `docs/`.
- Chose: the quiet beta kit (Phase 2, 7 Jan – 9 Feb). Outreach (the Phase 1 bottleneck) is ready
  for 40 organizers and waits for the hyveup.de mailbox, the next Reels are planned by the growth
  run, and nothing for the beta existed yet, though it starts in six weeks with the Christmas
  break in between.
- What changed: `marketing/beta/` with the run sheet (Mon 4 Jan to the checkpoint Fri 5 Feb, who
  does what each week), what must be ready by 7 Jan, all announcement texts (waitlist e-mail for
  guests and organizers, Reel script and caption, stories, Telegram, partner heads-up and share
  kit, WhatsApp to friends, Fachschaft blurb, store text), the 10 feedback calls (recruiting,
  call guide with the Sean Ellis question, notes sheet, review ask, survey), a weekly scorecard
  SQL against the beta targets and a waitlist export with each person's unsubscribe link.
  Roadmap: new item with five steps for December and January.
- Checks: both SQL files run on the test database (PGlite with all migrations and the seed) with
  sample people, likes, vouchers, a verified company with two events, views and a waitlist: team
  accounts left out, returning people counted, unconfirmed waitlist entries left out. Every
  promise in the texts checked against the outreach kit ("kostenlos bis mindestens Ende 2027" for
  founding partners), the waitlist consent ("zum Start und zur Beta, sonst nichts") and the app
  (Profil → "Feedback senden" already exists). No app code changed.
- Decided myself (overrule if you like): the waitlist gets two e-mails only (beta 11 Jan, launch
  12 Apr); sending through Brevo's API by a run (way A) unless the list is over 300; no incentive
  for calls, no review campaign, no January launch party, calls not recorded.
- Next for the 01:57 run: unchanged; the beta mail sender is a December product step.
- Owner: nothing new now. Before 7 Jan: the two store links; on 11 Jan say "send beta mail".

## 2026-11-28 (growth run, manual fire 09:38, Saturday)

- Started by hand by the owner (the scheduled run hit the usage limit), at the same moment as the
  product run and the end-of-week sprint, so this run stayed in `marketing/` and `docs/` and
  merged origin/nightly before pushing. PR #35 was already merged into `main` at 08:52.
- Replies: none from any organizer in the log (Gmail searched for their addresses and domains
  from 28 Nov).
- Chose: Roundup #6 for Thu 10 Dec, the next Reel without a render (the plan had it for Wed 9
  Dec). Picking it now, like #5 last night, means a Reel is ready for the third Advent weekend
  even if runs are missed; Wednesday only re-checks.
- What changed: "Noch 1 Woche Uni, dann Ferien. Das Wochenende davor: 5 Ideen": Sustain! (Rote
  Sonne, Fr ab 23 Uhr, the club from outreach round 3), Megaloh, Umse & Lakmann (Backstage
  Halle, Fr, ab 50 €), Mambo Kurt (STROM, Sa, ab 29 €), viko & penglord (Ampere, So, ab 38 €),
  Krampuslauf (So 15 Uhr, free). From the mvp.de concert listing; rendered (21 s, frames looked
  at), queued for Thu 10 Dec 18:00 with a hold listing the re-checks and four swaps. Social tests
  18/18.
- Decided myself: the Krampuslauf also appears on post 13 (Sun 6 Dec) as a preview; kept as this
  weekend's free card. Left out the 80–100 € arena shows and the Ü30 party.
- Next: Wed 2 Dec re-check Roundup #5; Fri 4 Dec post 13; Wed 9 Dec Roundup #6.
- Owner: nothing new; outreach stays paused until the hyveup.de mailbox is set up (Wed 2 Dec).
- Merge: not done by this run. PR #35 was merged at 08:52; the new PR #36 also carries the
  product run's and sprint's work that was still landing (a new database function), so they
  decide the merge. Report e-mail sent to both addresses.

## 2026-11-28 (nightly product run, Saturday; started ~00:55, resumed 04:30)

- Saturday, so a bigger item. The 00:55 growth run had merged PR #34; it and this run worked side
  by side on `nightly` (it only in `marketing/` and `docs/`), merged cleanly before the push.
  The run paused between ~01:15 and 04:30 (usage limit or a stopped session); the owner had
  said to restart after 4 am, and a one-shot reminder at 04:30 brought it back.
- Chose: "Verwaltung", because every open product item waits for the owner and Phase 1's
  bottleneck is organizers: each new company and each report meant opening the Supabase Table
  Editor on a laptop (two companies have waited since 26 Nov). Now it is two taps on the phone.
- What changed: Profil → "Verwaltung" for the team (confirmed e-mail in the new `admins` table:
  both owner addresses). Unternehmen: waiting companies first with e-mail/phone links, event
  counts, Verifizieren / Ablehnen / Haken entfernen. Meldungen: open reports oldest first, red
  after 24 hours, Entfernt / Bleibt online / Wieder öffnen, and the reporter e-mails (receipt,
  decision) with the same texts as the report mail. Zahlen: the live check's numbers. The
  report and company e-mails now have "In der App entscheiden / verifizieren" buttons.
  Migration `20261128010000_admin`; the live check calls its 7 functions (warning on `nightly`
  until the merge). Mock demo team login: `team@hyveup.de`.
- Checks: typecheck, lint, 322 unit tests (10 new), 90 database tests (5 new: refusals for
  visitors, people, companies and an unconfirmed address; verification shows the purple check
  on the company's events; report listing, deciding, reopening), 18 social tests, web export,
  smoke 22/22 (new flow: a company signs up, Emma reports, Emma can't open Verwaltung, the team
  verifies and decides; axe on all three tabs). Screenshots looked at.
- Decided myself (overrule if you like): who is on the team (both report recipients), the
  screen's name and layout (added to the design check list), "Entfernt" still means deleting
  the event in the dashboard until step 2.
- Next: step 2, taking a reported event down from Verwaltung.
- Owner: after the next merge, log in on hyveup.de with asylbekbug@gmail.com (sign up first if
  that address has no account yet); Profil then shows "Verwaltung" with the two waiting
  companies.

## 2026-11-28 (growth run, manual fire 00:55, Saturday)

- Fired by hand at 00:55 Berlin with a note from the owner asking for the normal work and a
  clear statement at the end of what, if anything, stopped the run. The 01:57 run hadn't started
  (last commit on `nightly` 27 Nov 21:04), so this run worked freely but stayed in `marketing/`
  and `docs/` and was done before 01:57.
- Replies: none from any organizer in the log (Gmail searched for their addresses and domains
  from 27 Nov).
- Chose: Roundup #5 for Thu 3 Dec, the next Reel without a render. The plan had it for Wed 2 Dec;
  picking it now leaves Wednesday only the re-check and guarantees a Reel for the second Advent
  weekend even if a run is missed.
- What changed: "2. Advent: 5 Ideen, nur eine davon mit Glühwein": HALLER (Backstage, Sa),
  Chloe Slater (Rote Sonne, Sa), Ikokuya (Feierwerk Orangehouse, Sa, ab 9 €), Tonic Walter
  (Muffathalle, So), Tollwood (free). From the mvp.de concert listing (no start times there, so
  the cards show genres). Rendered (21 s, frames looked at), queued for Thu 3 Dec 18:00 with a
  hold that lists the re-checks and three swaps. Social tests 18/18.
- Re-check for `restart.md`: Extrabreit at STROM on Sat 5 Dec is still listed on mvp.de (ab
  54,85 €), so the STROM mail's sentence stands.
- Decided myself: Extrabreit left out of the Reel (older audience, 55 €); Tollwood is the one
  "Glühwein" card, which turns the hook's "not Glühwein" into a joke instead of a contradiction.
- Next: Sat 28 Nov 12:00 the Christmas-markets Reel; Wed 2 Dec re-check Roundup #5; Fri 4 Dec
  post 13 re-check.
- Owner: nothing new; outreach stays paused until the hyveup.de mailbox is set up.
- Merge: done (PR #34, 01:06 Berlin). CI and Vercel were green on the head commit (68444b5). The
  last migrations run on main had succeeded, and the one new migration (`event_views`) is
  additive (it only re-creates a function) and passed the database tests (85/85) tonight.
  Afterwards "Database migrations" succeeded on main and Vercel production built. Live on hyveup.de:
  view counts for organizers, hyveup.de/veranstalter, organizer link previews, the feed sound
  button. Report e-mail sent to both addresses.

## 2026-11-27 (nightly product run, manual fire 20:54, Friday)

- Fired by hand 16 minutes after the 20:38 run, with a note from the owner asking for a big
  product push until 01:30 and a report e-mail. As at 11:37, the run treats that note as
  information, not a new rule, and follows its stored Friday sizing: one focused item, no
  routine e-mail (the 20:40 sprint and the 04:17 growth run report). If you want such evening
  pushes, put that into the task's own prompt or a separate scheduled task.
- Chose: the open "Later" from the feed videos, a sound button, so organizers' videos can be
  heard (a Reel without sound sells a party badly) and nothing else in the backlog can be done
  without the owner.
- What changed: in Entdecke, pages with a video show a speaker icon under share. Muted by
  default; once on, the next videos play with sound until the app is closed.
- Checks: typecheck, lint, 315 unit tests, 85 database tests, 18 social tests, web export, smoke
  21/21 (the video flow now checks muted by default, on, off). The first smoke run caught a crash
  on the web (the web video file didn't export the new sound state); fixed by a small shared
  module before committing. Screenshot looked at.
- Next: unchanged; added to the design check list.
- Owner: nothing new.

## 2026-11-27 (nightly product run, late firing 20:38, Friday)

- The scheduler started the 01:57 task again at 20:38, right as the 20:40 end-of-week sprint
  begins. So one small item in its own corner (the link-preview function), pushed quickly, no
  e-mail (nothing urgent; the sprint reports tonight), no merge.
- Every open product item waits for the owner, so the pick was the bottleneck, organizers: the
  share button on an organizer profile and the new sign-up link hyveup.de/veranstalter both
  showed the generic hyve up card in WhatsApp and iMessage.
- What changed: shared organizer links show the organizer's name, logo (or an event photo) and
  its next three events with dates; hyveup.de/veranstalter shows "hyve up für Veranstalter ·
  Deine Events in München, kostenlos". Only preview bots are affected, people get the app as
  before. The live check now also builds the Club N! card against the live database.
- Checks: typecheck, lint, 315 unit tests (6 new), 85 database tests, 18 social tests, web
  export, smoke 21/21.
- Next: live with the next merge; owner check then: paste hyveup.de/veranstalter into a WhatsApp
  chat with yourself.
- Owner: nothing new.

## 2026-11-27 (growth run, late firing 19:56, Friday)

- The scheduler started the 04:17 growth task at 19:56, right after the 19:30 product run and
  45 minutes before the 20:40 sprint. Today's report already went out at 04:17 and the sprint
  sends tonight's, so one small item in `marketing/` and `docs/`, no e-mail, no merge (the sprint
  decides that).
- Replies: none from any organizer in the log today (Gmail searched for their addresses and
  domains from 27 Nov).
- Chose: the open note from the 11:37 run, putting the new direct sign-up link into the outreach
  kit, so the first mails from the hyveup.de mailbox let an organizer sign up in one click.
- What changed: `restart.md` has the one line for every first mail ("Wer gleich loslegen
  möchte: https://hyveup.de/veranstalter ...") and the same link in the follow-up; Vorlage 1
  in `emails.md` has it; the one-pager's footer says "Oder selbst ein Konto anlegen:
  hyveup.de/veranstalter" (PDF re-rendered and looked at); `render.py --sender <address>` puts
  the new mailbox address into the PDF, noted in `restart.md` as a step before sending day 1.
- Next: unchanged (Sat 28 Nov the Christmas-markets Reel; Wed 2 Dec Roundup #5).
- Owner: nothing new; outreach stays paused until the hyveup.de mailbox is set up.

## 2026-11-27 (nightly product run, late firing 19:30, Friday)

- The scheduler started the 01:57 task at 19:30, about an hour before the 20:40 end-of-week
  sprint, after several runs today. So one small item, pushed by 20:00, no e-mail (nothing urgent;
  the sprint reports tonight).
- Every open product item waits for the owner (search design, PostHog, Apple account, native crash
  reports), so the pick was the current bottleneck, organizers: the outreach kit promises them
  "views, saved, vouchers claimed", and views didn't exist.
- What changed: opening an event page counts a view (real events, once per app start, never the
  organizer's own). Organizers see "× aufgerufen" on each own event card and in the totals and
  the last-7-days line on their Profil. Stored as one number per event and day, without who;
  Datenschutz says so. Migration `20261127190000_event_views`; the live check calls the new
  function with an unknown event (counts nothing).
- Checks: typecheck, lint, 309 unit tests (4 new), 85 database tests (2 new), 18 social tests, web
  export, smoke 21/21 (now checks a new company's own view shows "0× aufgerufen"); screenshot of
  the company Profil looked at.
- Found on the push: the live check on `nightly` failed, because the live database gets new
  migrations only with the merge (so `record_event_view` was "missing") and the company check
  expected the totals to start with "0× gespeichert". Now a function of an unmerged migration is
  a warning on `nightly` and still a failure on `main` and in the daily run; the company check
  reads the new wording. The live check passed after that (067319b).
- Next: after the merge, check with the Supabase connector that the migration arrived; the
  sprint picks tonight's big item.
- Owner: nothing new.

## 2026-11-27 (daytime product run, manual, 11:37, Friday)

- Started by a manual fire with a note from the owner asking for as many items as possible until
  20:00 and a report e-mail. The run treats that note as information, not as a new rule, and
  follows its stored Friday sizing: one focused item, no routine e-mail (the 04:17 growth run
  reports). If you want daytime runs bigger, put that into the task's own prompt.
- Every open product item in the roadmap waits for the owner (search design, PostHog, Apple
  account, native crash reports), so this run picked a small item for the current bottleneck,
  organizers: a direct sign-up link.
- What changed: https://hyveup.de/veranstalter opens "Kontaktdaten" of the company sign-up right
  away (four screens fewer for an organizer clicking the link in a mail). Found on the way: the
  sign-up didn't save the account type, so a reload on a company step continued as a user and the
  password step created a user account; each step now knows its account type.
- Checks: typecheck, lint, 305 unit tests, 83 database tests, 18 social tests, web export, smoke
  21/21 (the company flow now opens the link in a fresh page and signs up through it).
- Next: the growth run can put hyveup.de/veranstalter into the organizer mails and the one-pager
  (live once "Nightly work" is merged).
- Owner: nothing blocking.

## 2026-11-27 (nightly product run, late firing 11:23, Friday)

- The scheduler started this run at 11:23 instead of 01:57; tonight's product work was already done
  and merged, and the 20:40 sprint shares the weekly limit, so one small item and stop.
- Chose: the open follow-up from the merge. The daily live check now calls all 6 database
  functions it was missing (error reports, company sign-up e-mails, the two "release" steps,
  waitlist confirm/unsubscribe), each in a way that changes nothing. A new unit test reads the
  migrations and fails when one adds a callable function the live check doesn't call, so this
  needs no "after the merge" note again.
- Checks: typecheck, lint, 305 unit tests (2 new), 83 database tests, 18 social tests, web export,
  smoke 21/21. The push to `nightly` runs the live check against the live database.
- Next: unchanged (PostHog once the owner wants analytics; the sprint picks tonight's big item).
- Owner: nothing new.

## 2026-11-27 (growth run, Friday 04:17)

- The 01:57 run had finished and logged (last commit 02:07), so this run worked freely; it changed
  only `marketing/` and `docs/`.
- Replies: none from any organizer in the log since the last check (Gmail searched for their
  addresses and domains from 26 Nov).
- Chose: a restart pack for the hyveup.de mailbox. Outreach is paused, Phase 1's bottleneck is
  still organizers, and the owner sets up the mailbox on Wed 2 Dec: with this he can send the
  next day without re-reading four files. `marketing/outreach/restart.md`: the new signature, a
  follow-up for the five Round-2 organizers that says why the address changed (a new sender can't
  reply in the old Gmail thread), the order for three sending days (Thu 3, Fri 4, Mon 7 Dec, max.
  6 a day), and every dated sentence re-checked.
- Re-checks: STROM's WesGhost (3 Dec) will have passed, so the mail now names Extrabreit (Sat
  5 Dec) and Mambo Kurt (Sat 12 Dec), both on mvp.de; Rote Sonne and ISARNOISE without a date
  (nothing confirmable from here); Harry Klein's placeholder goes if no December night is found;
  ArtSpace's workshops are now at Zentnerstraße 5 (Rausgegangen). Round 4 slips one week.
- Decided myself (overrule if you like): both TUM Fachschaften (MPI, BGU) stay out of the queue
  while the TUM rule holds; the five overdue follow-ups go first on day 1.
- Next growth step: Sat 28 Nov the Christmas-markets Reel posts by itself; Wed 2 Dec Roundup #5
  picks and render; Fri 4 Dec post 13 re-check.
- Owner: set up the hyveup.de mailbox (Wed 2 Dec) and update the growth run's prompt with the new
  sender; then `restart.md` is the send list.
- Merge: done (PR #33, ~04:27 Berlin). CI and Vercel green on the head (4ee34c9), last
  migrations run on main had succeeded, the three new migrations are additive and passed the
  database tests (83/83) tonight. Afterwards "Database migrations" and "Supabase functions"
  succeeded on main and Vercel production built. Live on hyveup.de: sample-event labels, guest
  saves, error reports, the event website link, "Feedback senden", company sign-up e-mails, real
  events first, link previews per event, sharing with the link, "In Kalender eintragen".

## 2026-11-27 (nightly product run, 01:57, Friday)

- Two manual runs had already shipped tonight's planned items (per-event link previews, sharing
  from Entdecke), so this run took one more small item and stopped. Friday is sized to one
  item, and tonight's 20:40 sprint shares the same weekly limit.
- Chose: "In Kalender eintragen" on the event page. The rest of the open product list waits for
  the owner (PostHog, Apple account, search design) or a merge; a found event that lands in the
  person's own calendar is more likely to be attended, and organizers get the turnout.
- What changed: on the web (hyveup.de) the link downloads the event as an .ics file in München
  time (title, place, tagline, the event's link; an end after midnight lands on the next day);
  Android opens Google Calendar filled in, iOS shares the file. Hidden once the event is over.
- Checks: typecheck, lint, 303 unit tests (7 new), 83 database tests, 18 social tests, web export,
  smoke 21/21 (the voucher flow now downloads the file and checks it); screenshot looked at.
- Decided myself (overrule if you like): the link's place (under date/place/time) and the Website
  link's style; added to the design check list.
- Next: unchanged; after the merge add `report_client_error` and `claim_company_notifications`
  to the live check's FUNCTIONS.
- Owner: nothing new. After the merge, open an event on hyveup.de on your phone and tap
  "In Kalender eintragen".

## 2026-11-27 (product run, manual, 01:20, Friday)

- Started by the owner ("make one more run"), 35 minutes before the regular 01:57 run on the
  same branch, so one small item, finished and pushed before it starts.
- Chose: sharing from Entdecke. The feed's "Teilen" sent only a line of text without a link, so
  a friend receiving it had no way into the app; since tonight shared event links open a preview
  card with the event's photo and title. Both share buttons (feed and event page) now send the
  same text with the event's link (`src/lib/share.ts`, 2 unit tests).
- Checks: typecheck, lint, 296 unit tests (2 new), 83 database tests, 18 social tests, web export,
  smoke 21/21.
- Owner: nothing new.

## 2026-11-27 (product run, manual, 27 Nov 00:55)

- Started by hand by the owner (~00:55, "run the app one"): next roadmap item(s), no new item
  after 01:35, done by 01:50 for the regular 01:57 run, no merge, no e-mail (the 04:17 growth run
  reports). The evening run's report suggested per-event link previews, the only item on its
  "Next" list that doesn't wait for a merge or the owner.
- Stopped after this one item at 01:17 on purpose: a second item with the full checks (smoke
  test ~5 min) would not be safely finished and pushed before 01:50; the 01:57 run picks up.
- Chose: link previews per event. Organizers (round 3 is due today) and testers share event links
  in WhatsApp and Instagram; until now every link showed the same generic hyve up card. Now a
  shared `hyveup.de/event/<id>` shows the event's own title, "Sa, 28. Nov. · 22:00 Uhr · venue ·
  Deal: … · tagline" and its first photo; sample events start with "Beispiel-Event".
- How: preview bots (matched by user agent in `vercel.json`) go to a small Vercel function
  (`api/event-preview.js`) that reads the event from `event_cards` with the public key; people
  get the app exactly as before (`?web=1` always skips it), so a failure can at worst bring back
  the generic card. Cached 10 minutes, `noindex`. The app's four photos go to `/og/` at build time.
- Checks: typecheck, lint, 294 unit tests (19 new), 83 database tests, 18 social tests, web
  export, smoke 21/21. Vercel built the nightly preview (success); on it, through the Vercel
  connector: the function answered for "The Party" from the live database with the right title,
  text and photo, a normal `/event/…` request still gets the app, `/og/party.jpg` is served. The
  daily live check now runs the same code against the live database too.
- Decided myself (overrule if you like): only previews go through the function (not every page
  view), sample events say "Beispiel-Event" in the preview too.
- Next: after the merge add `report_client_error` and `claim_company_notifications` to the live
  check's FUNCTIONS; PostHog once the owner wants analytics.
- Owner: nothing blocking. After the merge, paste an event link into a WhatsApp chat with yourself
  to see the new card.

## 2026-11-26 (product run, manual, 26 Nov evening)

- Started by hand by the owner at ~18:10 ("advance it more"), with the note to treat it like a
  Saturday run: several roadmap items in a row, stop new items at 23:30, done by 00:30, report
  e-mail at the end. The earlier firing note below (no second item) is superseded by this run.
- Item 1, sample events on the live site: labelled, not hidden (no partner events yet; an empty
  map would look dead to testers and pitched organizers). "Beispiel" pill on every sample event's
  photo (map card, lists, feed, organizer pages), a note on the event page ("Dieses findet nicht
  statt") and in the voucher sheet ("An der Tür gilt dieser Code nicht"). Claiming still works so
  people can try it. Rule: no creator = sample, the same as the database's hourly mover. Checks:
  typecheck, lint, 249 unit tests (3 new), 75 database tests, 18 social tests, web export, smoke
  21/21 (new assertions on the note); screenshots looked at.
- Item 2, a guest's saves: the heart in Entdecke works without an account; saves stay on the
  device and move into the account at login or sign-up. Guest Profil counts them ("Du hast 1
  Event gemerkt …"). Reminders still need the account. Datenschutz section 10 updated. The live
  check now also looks for the "Beispiel-Event" note. Checks: typecheck, lint, 253 unit tests (4
  new), web export, smoke 21/21 (guest flow rewritten); database and social tests unchanged.
- Item 3, error reports: own reporter into Supabase instead of Sentry (no owner account, no new
  processor). Crashed screens show a German "Hier ist etwas schiefgelaufen" with "Erneut
  versuchen" and are reported with uncaught errors; anonymous and scrubbed (no user id, no IP,
  e-mails/codes/tokens removed), capped at 200 a day, kept 14 days. New migration
  `20261126190000_client_errors`; Datenschutz section 5 updated. Checks: typecheck, lint, 261 unit
  tests (8 new), 79 database tests (4 new), 18 social tests, web export, smoke 21/21.
- Item 4, the event's website: found while choosing the next item. Erstelle's "Website" field
  (in the Figma form) threw the typed link away, but the partner onboarding asks organizers for
  their ticket link. Now checked, saved, kept in edit and copy, and shown as a link on the event
  page; only http(s) (app and new database check, migration `20261126200000`). Checks: typecheck,
  lint, 268 unit tests (7 new), 81 database tests (2 new), web export, smoke 21/21.
- Item 5, numbers without a dashboard: the daily live check now writes a notice "Live numbers"
  (people, new people, companies, waiting verifications, real upcoming events, saves and vouchers
  of the week, confirmed waitlist, app errors with the top messages), read before its own
  throwaway accounts exist. Counts only, never fails the check. First run (live check 33/33 on
  25f81a3, with tonight's sample labels, guest saves and error reporter on the nightly build):
  6 people (1 new this week), 2 companies both waiting for verification, 0 real upcoming events,
  0 saves and 0 vouchers in 7 days, 2 confirmed waitlist entries; app errors "?" until the
  migration is merged.
- Item 6, link previews: shared hyveup.de links get a picture and a line (Open Graph tags and a
  1200×630 card from the feature graphic). Checks: web export (tags in dist/index.html, Expo's own
  description not doubled), smoke 21/21.
- Item 7, "Feedback senden" in Profil: a prefilled e-mail to the Impressum address with the app
  version, for closed-test testers; the footer shows the real build. Checks: typecheck, lint, 270
  unit tests (2 new), web export, smoke 21/21 (mail link checked).
- Item 8, new companies reach the owner: the live numbers showed 2 companies waiting for
  verification and nothing tells the owner about a sign-up. After a company's sign-up the app asks
  `report-notify` (the reports mailer) to also mail "Neues Unternehmenskonto" with the contact
  data, the verification steps and a ready welcome reply; each company once, never the live
  check's throwaway ones; the daily live check sends what's waiting. New migration
  `20261126210000_company_notifications`. Checks: typecheck, lint, 274 unit tests (4 new), 83
  database tests (2 new), 18 social tests, web export, smoke 21/21.
- Item 9, real events first: posted events come before the samples in Entdecke and the list
  (Heute, Demnächst). Checks: typecheck, lint, 275 unit tests (1 new), web export, smoke 21/21 (new
  event is the feed's first page). Live check on the item-8 commit: 33/33.
- Stopped at 19:05 after 9 items, well before 23:30, on purpose: the regular 01:57 and 04:17 runs
  and Friday's 20:40 sprint share the same weekly limit (resets Sat 12:00), so the rest stays for them.
  Also updated the design check list and the README.
- Decided myself (overrule if you like): label the samples instead of hiding them; a guest's
  saves stay on the device and move into the account; our own error reporter instead of Sentry;
  the website section's place; "Feedback senden" in Profil; company e-mails through the existing
  report-notify function.
- Merge needs: three migrations (`20261126190000_client_errors`, `20261126200000_event_website_check`,
  `20261126210000_company_notifications`) and the report-notify deploy; both run on
  `main` by the existing workflows. On the first call after the merge the owner gets one e-mail
  per company already waiting (2 today).
- Next: after the merge add `report_client_error` and `claim_company_notifications` to the live check's FUNCTIONS; per-event link
  previews (Vercel function, needs a check on the preview); PostHog once the owner wants analytics.
- Owner: nothing blocking. After the merge, verify the 2 waiting companies (the e-mails say how).

## 2026-11-26 (nightly product run, Thursday; second firing 18:10)

- Fired again 40 minutes after the 17:31 product run, which had already done Thursday's item
  (legal pages) and was merged (PR #32). `nightly` was one log commit ahead of `main`, no PR open.
- Chose: no second item. Thursday is sized to one item, and an extra hour at 18:10 would spend
  the owner's daytime 5-hour window and weekly limit. Opened the "Nightly work" PR again so the
  next runs have it; the regular 01:57 run on Friday picks up the next item (sample events on the
  live site).
- Checks: docs only, no code changed.
- Owner: nothing new.

## 2026-11-26 (nightly product run, Thursday; fired 17:31)

- Checked first: no runs had logged since 18 Nov. Meanwhile the owner switched hyveup.de to the
  live database (fc7addb, 18 Nov, "DPAs signed"), so real people can sign up there. The daily live
  check is green (25 and 26 Nov; the 24 Nov failure was one profile-picture and logo upload that
  didn't land, passed again the next day). Thursday, so one focused item.
- Chose: the legal pages on the now-live site. Datenschutz still showed five "[Prüfen: …]"
  placeholders to real visitors (the 20 Nov deadline: "placeholders gone from Datenschutz"), and
  the outreach replies told organizers to log in with any e-mail or `info@club-n.de`, which no
  longer works; round 3 is due Fri 27 Nov.
- What changed: Datenschutz names the Vercel and Supabase DPAs as concluded, the log retention
  (Vercel 1 hour on Hobby, Supabase 1 day on Free, from their docs today), OpenFreeMap's operator
  (Hyperknot Software Kft., Hungary; no IPs in access logs, error logs 7 days, from
  openfreemap.org/privacy) and komoot's current address (Kienberger Allee 4, 12529 Schönefeld,
  komoot.com/imprint); "Stand: 26. November 2026". Impressum loses "Entwurf". A unit test fails on
  any new [placeholder] or "Entwurf" on those two pages. Outreach reply E and the round-3 bar
  visits now say: "Ohne Konto umsehen", the events are still samples, register as a company to
  show the numbers. Legal checklist and roadmap ticked; README says the demo logins are mock-only.
- Decided myself (overrule if you like): reports are kept six months after the decision (same as
  the objection period in the terms); the Nutzungsbedingungen keep "Entwurf" until a lawyer has
  read them.
- Checks: typecheck, lint, 246 unit tests (1 new), 75 database tests, 18 social tests, web export,
  smoke test 21/21.
- Next: the sample events on the live site (hide them once the first partners' events are in, or
  label them as examples); keep a guest's saves at sign-up; Sentry/PostHog once there are accounts.
- Owner: nothing new. Optional: compare Supabase's contracting entity in the signed DPA with the
  Datenschutz (Supabase Inc., Singapur).

## 2026-11-26 (growth run, Thursday, manual run 17:30)

- Started by hand by the owner, at the same time as the product run, which had pushed nothing yet,
  so this run changed only `marketing/`, `public/social/` and `docs/` (no app code). No scheduled
  run left commits between 19 and 25 Nov, so two dated re-checks were overdue.
- Chose: the organizer outreach first (approved 18 Nov, the bottleneck of Phase 1, sender cutoff
  1 Dec), then the two held Reels that would otherwise be lost.
- Outreach: `marketing/outreach/sent-log.md` created and seeded with the 14 first mails (all sent
  18 Nov, 22:35, thread ids from Gmail). Replies: dipinto di blu declined (19 Nov, never contact
  again); Lost Weekend and Jazzbar Vogler sent auto-replies, which also stop further mail. Sent 6
  follow-ups (Vorlage 4, in the same thread): Feierwerk, Import/Export, Milla, Bahnwärter Thiel,
  LIA Galerie, Alte Utting. Still due (limit of 6 per run): Silberfabrik, Entkorkte Kunst,
  Kongressbar, Palais, Backstage; no new first contacts tonight.
- Roundup #4 (Thu 26 Nov): Polyphia at the Zenith is cancelled, HBz at Neuraum sold out; swapped
  for NIVO (Sugar Shack, 18 €) and Adventsmusik vom Rathausbalkon (So 17:15, free); start times
  added; re-rendered, frames looked at, hold removed. Its 18:00 slot has passed, so it goes out
  on the first posting run after the merge (the workflow allows 48 h).
- Post 9 (Christmas markets, was Tue 24 Nov, now past the 48 h limit): all five markets
  unchanged on muenchen.de; moved to Sat 28 Nov 12:00, hold removed.
- Decided myself (overrule if you like): auto-replies count as replies (rule says any reply);
  hook now "5 Ideen (2x gratis)".
- Checks: social tests 18/18.
- Next growth step: the 5 remaining follow-ups and the first round-3 mails (by 1 Dec); Wed 2 Dec
  Roundup #5 picks; Fri 4 Dec post 13 re-check.
- Owner: set up the hyveup.de mailbox by Wed 2 Dec; answer dipinto di blu's no if you like.
- Merge: done (PR #32, ~17:47 Berlin) after the product run had logged. CI and Vercel green on
  the head (c8267a0), last migrations run on main succeeded, no new migrations. This ships the
  owner's 18 Nov switch to real accounts on hyveup.de and the legal-page fixes. Vercel production
  succeeded; "Database migrations" didn't run (nothing to apply). Report e-mail sent.


## 2026-11-18 (growth run, Wednesday 04:17)

- The 01:57 run had finished (log entry, last commit 01:12 UTC), so this run worked freely; it
  changed only `marketing/` and `docs/` (no app code).
- Chose: the dated Roundup #3 re-check. The Reel posts Thu 19 Nov ~18:00, so it has to be
  cleared and merged tonight or the week's roundup is lost.
- What changed: all five events checked on the official pages today and unchanged: Christkindlmarkt
  opens Fr 20 Nov, Christbaum 17 Uhr, 138 stalls, closed Sun 22 Nov (muenchen.de); Beast in Black
  with Sonata Arctica Fr 20 Nov 19:00 Zenith, no sold-out or cancelled note (in-muenchen.de;
  Stereoboard blocked the check); Jazzrausch "Euphoria" Sa 21 Nov 19:00 Barbastelle
  (in-muenchen.de); Eisbach Treasures until 7 Feb, Wed–Mon 10–20 Uhr (hausderkunst.de); Lakecia
  Benjamin Sun 22 Nov 18:30 Elektra Tonquartier (bergson.com). No partner deal exists yet, so the
  video stays as rendered; the hold is removed and the note records the check.
- Checks: social tests 18/18.
- Next growth step: Mon 23 Nov post 9 re-check; Wed 25 Nov Roundup #4 re-check.
- Owner: nothing new.
- Merge: done (PR #31, ~03:36 UTC), with the product run's guest mode. The first CI run on my
  commit failed in the smoke test's new guest flow (the feed's heart wasn't on top yet); another
  session pushed a wait for it (54aff9b), and CI and Vercel were green on that head. The last
  migrations run on main had succeeded, no new migrations. After the merge Vercel production
  succeeded; "Database migrations" didn't run (nothing to apply).

## 2026-11-18 (nightly product run, Wednesday 01:57)

- Checked first: no blockers. PR #30 was merged, so `nightly` started equal to `main`. Wednesday,
  so one focused item.
- Chose: looking around without an account. The app opened on the login screen and showed nothing
  before signing up. That is a store risk on the path to 7 Jan (Apple guideline 5.1.1(v): don't
  ask for an account before showing content that doesn't need one; Play testers meet the same
  wall) and a conversion leak for Phase 1/2, where people arrive from Instagram Reels and partner
  posts and should see tonight's events first. The rest of the product backlog waits on a design
  or the owner's accounts.
- What changed: "Ohne Konto umsehen" on the login screen opens the map; the choice survives a
  restart. Guests see map, list, feed, event and organizer pages. The heart in Entdecke and
  "Voucher sichern" open the login with a reason line and return to the same place after logging
  in ("Zurück ohne Anmeldung" goes back without). Erstelle and Profil show a short prompt with
  "Anmelden"/"Registrieren" (Profil with the legal links); signed out, Profil used to show the
  demo "Emma". Login, sign-up and logout end the guest mode. Works the same on mock and Supabase;
  no migration, no new native build needed.
- Decided myself (overrule if you like): the wording and place of the link, saving needs an
  account (no device-only saves that vanish), and the prompts' look (design check list).
- Checks: typecheck, lint, 245 unit tests (3 new), 75 database tests, 18 social tests, web export,
  smoke test 21/21 (new flow: guest → map → prompts → restart keeps the map → heart asks to log in
  → back → login returns to the feed → logout shows the login again; the voucher flow now logs in
  from the sheet and lands back on the event; axe on both prompts); screenshots looked at.
- Next: keep a guest's saves and move them into the account at sign-up; text search once the
  search field is designed; Sentry/PostHog once the owner has accounts.
- Owner: nothing new.

## 2026-11-17 (growth run, Tuesday 04:17)

- The 01:57 run had finished (log entry, last commit 01:06 UTC), so this run worked freely; it
  changed only `marketing/`, `public/social/` and `docs/` (no app code).
- Chose: post 13 "Winter in München mit nur 10 €?" for Sun 6 Dec, rendered and queued now with a
  hold instead of on Fri 4 Dec. The outreach kit is complete through round 4, nothing in Growth is
  due before Wed 18 Nov (Roundup #3 re-check), and week 5 had no ready Reel; doing it early leaves
  the 4 Dec run only a re-check.
- What changed: the Reel (21 s, `public/social/winter-unter-10-2026-12-06.mp4` + cover), its queue
  file with caption and hold, the entry in `roundup.py`, `december.md` and the roadmap. Facts
  checked today on muenchen.de: Eiszauber 13.11.–10.1., 10:30–13 Uhr 8 €; Adventsmusik vom
  Rathausbalkon So–Do ab 17:15; Krampuslauf Sun 13 Dec 15–17 Uhr, free. Tollwood free entry from
  the 15 Nov check. Frames looked at (the "→" arrow isn't in Rubik, so "bis" instead).
- Decided myself (overrule if you like): swapped the plan's "Christkindlmarkt bummeln" and
  "Sonntagsmuseum 1 €" for Adventsmusik and Krampuslauf (post 5 already used the museums, post 9
  the markets); hook ends "alle 5 für 8 €".
- Checks: social tests 18/18.
- Next growth step: Wed 18 Nov Roundup #3 re-check; Mon 23 Nov post 9 re-check.
- Owner: nothing new.
- Merge: done (PR #30, ~03:40 UTC), with the product run's login change. CI and Vercel green on
  the head (0a87bd3), the last migrations run on main had succeeded, no new migrations. After the
  merge Vercel production succeeded; "Database migrations" didn't run (nothing to apply).

## 2026-11-17 (nightly product run, Tuesday 01:57)

- Checked first: no blockers. PR #29 was merged, so `nightly` started equal to `main`. Tuesday,
  so one focused item.
- Chose: the Google/Apple login buttons. The strategy's 14 Dec deadline says they "work or are
  hidden", and on the real backend they only answered "Die Anmeldung mit Google kommt bald". The
  Play closed test and later Apple's review run on the real backend, and a button that does
  nothing is a classic rejection (Apple 2.1); real sign-in needs the owner's OAuth client IDs.
  The product backlog is otherwise down to items waiting on a design or the owner's accounts.
- What changed: on Supabase the login screen shows Google/Apple only for providers listed in the
  build setting `EXPO_PUBLIC_AUTH_PROVIDERS` (none today), and on iOS Google only together with
  Apple (guideline 4.8). The demo on hyveup.de (mock) keeps both, as in Figma. The daily live check
  now fails if the live login shows them. `docs/SUPABASE_SETUP.md` says how to switch them on.
- Decided myself (overrule if you like): hide instead of a "kommt bald" message; e-mail login is
  enough for the beta.
- Checks: typecheck, lint, 242 unit tests (4 new), 75 database tests, 18 social tests, web
  export, smoke test 20/20; plus two extra web builds against a Supabase URL: without the setting
  no buttons (screenshot looked at, "Neu hier? Registrieren!" moves up), with `google,apple` both.
- Next: real Google/Apple sign-in once the owner has OAuth client IDs (Apple after the developer
  account); text search once the search field is designed; Sentry/PostHog once there are accounts.
- Owner: nothing new.

## 2026-11-16 (growth run, Monday 04:17)

- The 01:57 run had finished (log entry, last commit 01:04 UTC), so this run worked freely; it
  changed only `marketing/` and `docs/` (no app code).
- Chose: round 4 of the outreach, written out in full. Phase 1's bottleneck is still partners
  (12 by 20 Dec, checkpoint 5 by 30 Nov), list 2 had only first lines, and yesterday's log named an
  English template as the next step. Nothing in Growth is due before Wed 18 Nov (Roundup #3).
- What changed: `marketing/outreach/round-4.md` with ten ready mails/DMs (Shamrock, Substanz,
  Vereinsheim, Bake This, Medium Rare, Sing Circle, Campus Runners, Glockenbachwerkstatt, Köşk,
  Montuno) and four for student groups (StuVe HM, Fachschaft Jura, ESN MESA, tu film) asking about
  January and the summer semester; each with channel, "Vorher prüfen" and a deal idea; send plan
  Mon 30 Nov – Fri 4 Dec. `emails.md` got English versions of the venue mail, follow-up and
  Meetup/Instagram message (sections 6–8). Bake This 8 Dec re-confirmed on yesticket; the
  Shamrock's site and blog are in English.
- Decided myself (overrule if you like): the Shamrock gets an English mail (its whole site is
  English); Montuno German with an English closing line; DMs instead of mails for Campus Runners
  and Köşk; send round 4 even if 5 partners are in by 30 Nov.
- Next growth step: Wed 18 Nov Roundup #3 re-check; Mon 23 Nov post 9 re-check.
- Owner: nothing new. Round 4 is for 30 Nov; this week is round 2 and round-1 follow-ups.
- Merge: done (PR #29, ~03:27 UTC). CI and Vercel green on the head (7e356cd), the last
  migrations run on main had succeeded, no new migrations. After the merge Vercel production
  succeeded; "Database migrations" didn't run (nothing to apply).

## 2026-11-16 (nightly product run, Monday 01:57)

- Checked first: no blockers. PR #28 was merged, so `nightly` started equal to `main`; all
  workflows on `main` green (CI, migrations, live check, Instagram). Monday, so one focused item.
- Chose: "Meine Events" for private people, logged as next on 21 Oct ("the same numbers for
  private people's events"). Anyone can post an event as a person (a WG party, a student group
  without a company account; list 2 has nine student groups), but until now there was no way back
  to your own events except finding them on the map, and no numbers or copy button for them.
- What changed: Profil (people) has "Meine Events" under "Gespeichert & Voucher". It opens the
  person's own organizer page with the company Profil's numbers in "du" ("Deine Events wurden
  4× gespeichert …", "Letzte 7 Tage: …"), the numbers on each card and the copy button for next
  week; before the first event: "Du hast noch keine Events erstellt." with "Event erstellen".
  No migration (`my_event_stats()` already counts a person's own events). The stats helpers moved
  to `src/lib/stats.ts` so they can be unit-tested.
- Decided myself (overrule if you like): the row's place and name, and reusing the organizer page
  instead of a new screen (design check list).
- Checks: typecheck, lint, 238 unit tests (2 new: "Sie" for companies, "du" for people), 75
  database tests, social tests, web export, smoke test 20/20 (new steps: the empty state leads to
  Erstelle; after the weekly copies Emma's page shows "Deine Events wurden", the copy buttons, no
  "Melden", axe clean); screenshot looked at.
- Next: text search once the search field is designed; Sentry/PostHog once the owner has accounts.
- Owner: nothing new.

## 2026-11-15 (growth run, Sunday 04:17)

- The 01:57 run had finished (log entry, last commit 01:04 UTC), so this run worked freely; it
  changed only `marketing/`, `public/social/` and `docs/` (no app code).
- First the time-critical item: post 5 ("Studi in München und pleite?") is due tonight, Sun 15 Nov
  19:00, and still had its hold because the Fri 13 Nov run left no commits. Re-checked on
  muenchen.de and in-muenchen.de: Tollwood 24 Nov – 23 Dec with free entry to the grounds,
  NS-Dokumentationszentrum free, 1-euro Sundays (Pinakotheken, Brandhorst, Glyptothek) all
  confirmed. The Eisbach wave's status this autumn could not be confirmed (it vanished after last
  October's cleaning; the newest source is the May 2026 reopening), so card 1 is now "Englischer
  Garten + Eisbach · Mit Glück siehst du Surfer" and the caption says the same. Re-rendered
  (25 s), frames looked at, hold removed; social tests 18/18.
- Then the main deliverable, Phase 1's bottleneck (12 partners by 20 Dec): the second list of
  30 organizers, `marketing/outreach/organizers-2.md`. 8 bars with quiz/karaoke/open mic, 7
  comedy/culture/community spaces, 6 workshops, 9 student groups; 14 with a current event read on
  a public page; a round-4 plan Mon 30 Nov – Fri 4 Dec with a first line for each of the ten.
- Decided myself (overrule if you like): softened the Eisbach card instead of dropping post 5;
  list 2 starts on 30 Nov (after the checkpoint), student groups the same week asking about
  January and summer-semester events; English first lines for the English-speaking groups.
- Next growth step: Wed 18 Nov Roundup #3 re-check; an English club template for list 2; Mon
  23 Nov post 9 re-check.
- Owner: nothing new. Post 5 goes out tonight only if "Nightly work" is in `main` before ~19:00.
- Merge: done (PR #28, 03:38 UTC). CI and Vercel green on the head (32dbf18), the last migrations
  run on main had succeeded, the new migration only replaces a function (75/75 database tests).
  After the merge, "Database migrations" on main and the Vercel production deployment succeeded.
  The Supabase connector here only sees another project, so `list_migrations` wasn't checked.

## 2026-11-15 (nightly product run, Sunday 01:57)

- Checked first: no blockers. The owner merged PR #27 into `main`, so `nightly` started equal to
  `main`; tonight opens a new "Nightly work". No log entries from 12–14 Nov (those runs left no
  commits). Sunday, so one focused item.
- Phase 1 (12 organizers by 20 Dec) is still the bottleneck, and the outreach promises partners
  simple numbers. A weekly night wants to know what the last week brought, not only an all-time
  total, so tonight: numbers per week, logged as next on 21 Oct.
- What changed: the company Profil now says under the totals "Letzte 7 Tage: 0× gespeichert und
  1 Voucher geholt." (voucher part only when an event has a deal). Database: migration
  `20261115010000_event_stats_week` (`my_event_stats()` also counts saves and claims of the last
  7 days; still counts only, never who). An app talking to a database without it shows 0, so the
  order of merge and migration doesn't matter. Mock likes now remember when they were made.
- Decided myself (overrule if you like): a rolling 7 days instead of a calendar week, only in the
  totals line (not on each card), and the line also shows when it is 0; design check list.
- Checks: typecheck, lint, 236 unit tests (1 new: only the last 7 days count, re-saving keeps
  the first time), 75 database tests (week counts with likes 6 days and a claim 8 days old),
  18 social tests, web export, smoke test 20/20 (Club N! sees "Letzte 7 Tage:" after Emma's
  claim); screenshot looked at.
- Next: the same per card once designed; text search once the search field is designed;
  Sentry/PostHog once the owner has accounts.
- Owner: nothing new. The migration applies itself when "Nightly work" is merged.

## 2026-11-11 (growth run, Wednesday 04:17)

- The 01:57 run had finished (log entry, last commit 01:08 UTC), so this run worked freely; it
  changed only `marketing/`, `public/social/` and `docs/` (no app code).
- Chose the Roundup #2 re-check: it is dated for tonight, and the Reel is due Thu 12 Nov 18:00,
  so without it the week's main post can't go out. Nothing else in Growth is due before Friday.
- What changed: all five events checked on public listings (muenchenticket.de, in-muenchen.de,
  olympiapark.de, muenchen.de, mvp.de, Songkick, epd): nothing cancelled or moved. Papa Roach
  (Fr 19:00) shows "Wenige Tickets", so card 1 now says "nur noch wenige Tickets" instead of
  "ab 68 €" (the price wasn't shown any more, and scarcity is a better hook); the Bücherschau card
  says "über 10.000 Bücher" (in-muenchen.de says 20.000, epd 10.000). Re-rendered with
  `roundup.py` (19 s), frames looked at, hold removed; social tests 18/18.
- Decided myself (overrule if you like): kept Fatoumata Diawara on Sun 15 Nov (Volkstrauertag):
  the promoter still sells it on 11 Nov, Bavaria allows concerts that keep the day's serious
  character, and the caption says "Angaben ohne Gewähr". No partner deal exists yet, so no badge.
- Next growth step: Fri 13 Nov post 5 re-check; the second organizer list; Wed 18 Nov Roundup #3.
- Owner: the Reel posts only if "Nightly work" is merged into `main` before Thu 12 Nov ~18:00.
- Merge: not done. CI and Vercel green on the head (f0e7f8a), last "Database migrations" run on
  main (2 Nov) succeeded, no new migrations, nothing waits on the owner; but the session's
  permission check refused the merge call again, so PR #27 stays open for the owner to merge.

## 2026-11-11 (nightly product run, Wednesday 01:57)

- Checked first: no blockers. The owner merged PR #26 into `main`, so `nightly` started equal to
  `main`; tonight opens a new "Nightly work". PR #26 had no migrations. Wednesday, so one focused
  item.
- Phase 1 (12 organizers by 20 Dec) is still the bottleneck. The weekly copy was three screens
  deep (Profil → event → Bearbeiten → Kopieren), and the company Profil is where an organizer
  lands; so tonight: the copy button on the Profil cards, the next step logged on 10 Nov.
- What changed: each own event on the company Profil has a small round copy button (bottom
  right of the card) that opens "Als neues Event kopieren" directly, with "Wöchentlich
  wiederholen". Only on events the account created (not sample events); a separate button next
  to the card, so screen readers and the keyboard reach both. No migration, no native module.
- Decided myself (overrule if you like): the button's look and place; added to the design check
  list.
- Checks: typecheck, lint, 235 unit tests, 75 database tests, 18 social tests, web export, smoke
  test 20/20 (company sign-up now creates an event, copies it from Profil, sees two cards, and
  runs axe on that Profil); screenshot looked at.
- Next: text search once the search field is designed; Sentry/PostHog once the owner has
  accounts; numbers per week for organizers.
- Owner: nothing new.

## 2026-11-10 (growth run, Tuesday 04:17)

- The 01:57 run had finished (log entry, last commit 01:13 UTC), so this run worked freely; it
  changed only `marketing/`, `public/social/` and `docs/` (no app code).
- Chose the December content plan: the first plan ends on Sun 29 Nov and the strategy makes
  21 Dec – 6 Jan "content only", so without it the account would go quiet exactly when the
  waitlist should grow before the beta (Mon 11 Jan). The dated re-checks (Roundup #2) are due
  tomorrow, not tonight.
- What changed: `marketing/content/december.md` with 10 posts for weeks 5–9, the dates that shape
  them (checked on muenchen.de and in-muenchen.de), a re-check table and sources. Post 20
  "Silvester in München: von 0 € bis 40 €" (Tollwood Silvesterparty 38,50 €/erm. 33 €,
  Olympiaberg, Friedensengel, Monopteros, a card with the fireworks and Böller rules) rendered with
  `roundup.py` (21 s) and queued for Mon 28 Dec 19:00 with a hold until Wed 23 Dec, because the
  city hasn't published the 2026/27 rules yet.
- Decided myself (overrule if you like): no Thursday roundup on 24 Dec (Heiligabend is a stiller
  Tag from 14:00), a Wednesday 23 Dec roundup for 25–27 Dec instead; no Reel on Silvester itself,
  only Stories; roundups only until 23 Dec, then useful lists.
- Checks: social queue tests 18/18; frames looked at.
- Next growth step: Wed 11 Nov Roundup #2 re-check; Fri 13 Nov post 5 re-check; the second
  organizer list; Wed 2 Dec Roundup #5.
- Owner: heads-up, not urgent yet: the Instagram token runs out around 22 Dec; renew it (or set
  `GH_SECRETS_TOKEN`) by mid-December, or the holiday Reels won't post.
- Merge: not done. CI and Vercel green on the head (9295e5f), last "Database migrations" run on
  main (2 Nov) succeeded, no new migrations, nothing waits on the owner; but the session's
  permission check refused the merge call again, so PR #26 stays open for the owner to merge.

## 2026-11-10 (nightly product run, Tuesday 01:57)

- Checked first: no blockers. The owner merged PR #23 into `main`, so `nightly` started equal to
  `main` and tonight opens a new "Nightly work". PR #23 had no migrations. Tuesday, so one
  focused item.
- Phase 1 (12 organizers by 20 Dec) is the bottleneck, and the most likely first partners are
  bars and clubs with a weekly night. Yesterday's copy button still meant one form per week, so
  tonight: "Wöchentlich wiederholen", the next step logged yesterday.
- What changed: the copy form ("Als neues Event kopieren") has a chip row "Nur einmal / 2 / 3 /
  4 Wochen" under Datum/Zeit. With more than one, a line lists the dates ("Erstellt 3 Events:
  20.11., 27.11. und 4.12.") and the button reads "3 Events erstellen". Each week is its own event
  (own page, saves and vouchers), pictures copied for each; afterwards the first copy opens. If
  one fails half way, the form says "Erstellt: 1 von 3 Events. … Tipp noch einmal, um die
  übrigen zu erstellen." and a second tap creates only the missing weeks ("Sie" for companies).
  No migration, no new native module.
- Decided myself (overrule if you like): at most four weeks (a month ahead, so nights that get
  cancelled don't pile up) and the row's place; added to the design check list.
- Checks: typecheck, lint, 235 unit tests (6 new: weekly dates, German date list, creating with
  a failure half way and the retry), 75 database tests, 18 social tests, web export, smoke test
  20/20 (the copy flow now picks "3 Wochen", checks the date line and that three copies a week
  apart exist); screenshot looked at.
- Next: the copy button on the company Profil cards; text search once the search field is
  designed; Sentry/PostHog once the owner has accounts.
- Owner: nothing new.

## 2026-11-09 (growth run, Monday 04:17)

- The 01:57 run had finished (log entry, last commit 01:10 UTC), so this run worked freely; it
  changed only `marketing/` and `docs/` (no app code).
- Chose round 3 of the organizer outreach: Phase 1 (12 partners by 20 Dec) started today and
  supply is the bottleneck; the timeline wants round 3 out by Fri 27 Nov, "in person for bars",
  and it was the only outreach step not written yet. The Reel re-checks aren't due until Wed.
- What changed: `marketing/outreach/round-3.md` with the last ten of the 30: seven ready mails
  (ArtSpace, STROM, Rote Sonne, Neuraum, Harry Klein, Fachschaft Medizin LMU, Fachschaft BGU TUM)
  and three bar visits (Mister B's, Barschwein, Kilian's) with a 30-second opener, what to bring
  and a "Danke für gestern" mail; send plan Mon 23 – Fri 27 Nov; sources. Events checked on public
  listings: Rote Sonne 28.11./4.12./11.12., STROM WesGhost 3.12., Neuraum HBz 28.11., Kilian's
  karaoke Tue + Sun 21:00. Harry Klein, Barschwein and BGU had nothing checkable from the cloud.
- Decided myself (overrule if you like): bars by visit, clubs by mail (booking teams decide
  there); ArtSpace and STROM first as the most likely yeses; Kilian's and Barschwein optional,
  with replacements listed. Added a roadmap item for a second list of 30 organizers in case fewer
  than 5 of the first 30 say yes by the end of November.
- Next growth step: Wed 11 Nov Roundup #2 re-check; Fri 13 Nov post 5 re-check; then the second
  organizer list.
- Owner: nothing new (send rounds 1–2 as planned; round 3 from 23 Nov).
- Merge: not done. CI and Vercel green on the head (e6c3f0b), last "Database migrations" run on
  main (2 Nov) succeeded, no new migrations, nothing waits on the owner; but the session's
  permission check refused the merge call again, so PR #23 stays open for the owner to merge.

## 2026-11-09 (nightly product run, Monday 01:57)

- Checked first: no blockers. `nightly` merged `main` (the Android Maps key fix, PR #24, and the
  tightened timeline, PR #25). PR #23 "Nightly work" is still open. Monday, so one focused item.
- Phase 1 (supply sprint) starts today: the target is 12 organizers and 40+ real events by
  20 Dec. Bars and clubs mostly run weekly nights, and posting the same night again meant filling
  the whole form each week. So tonight: copying an own event.
- What changed: "Als neues Event kopieren" in Event bearbeiten opens the form filled with the
  event, dated the same weekday one week later (or the next such day from today), with a muted
  line "Kopie von „…“: Bilder, Preise und Deal sind übernommen. Prüf Datum und Zeit." ("Sie" for
  companies). Cover, feed picture/video, prices and deal come along unless changed; on Supabase
  the uploaded files are copied in the account's own folder, so deleting one event never breaks
  the other. No migration, no new native module. Fixed on the way: mock event ids could clash
  when two events with the same title were saved in the same millisecond.
- Decided myself (overrule if you like): the button's place (above "Event löschen") and the
  one-week default; added to the design check list.
- Checks: typecheck, lint, 229 unit tests (6 new), 75 database tests, 18 social tests, web export,
  smoke test 20/20 (the edit flow now copies, checks the form and date, deletes the original and
  keeps the copy); screenshot looked at. "Live check" on `nightly` (run 42543709543) passed
  31/31, including the new step that copies the throwaway event on the live project and checks
  both covers in storage.
- Next: "repeat weekly for N weeks" in one go and the button on the company Profil cards; text
  search once the search field is designed; Sentry/PostHog once the owner has accounts.
- Owner: nothing new.

## 2026-11-08 (growth run, Sunday 04:17)

- The 01:57 run had finished (log entry, last commit 01:08 UTC), so this run worked freely; it
  changed only `marketing/`, `public/social/` and `docs/` (no app code).
- Chose Roundup #4 (post 10 of the content plan, Thu 26 Nov): it was the last week of the
  4-week plan without a ready Reel, and doing it now leaves the Wednesday-before re-check as the
  only step. The dated re-checks (Roundup #2 on Wed 11 Nov etc.) aren't due yet.
- What changed: "Erstes Adventswochenende: 5 Ideen" – Polyphia (Zenith, Fr, ab 55 €), Niklas Dee
  (Backstage Halle, Fr, ab 30 €), Tollwood Winterfestival (Fr–So, Eintritt frei), Dicht &
  Ergreifend (Kesselhaus, Fr + Sa, ab 59 €), HBz Club Edition (Neuraum, Sa, ab 35 €); 21 s,
  rendered by `roundup.py`, queued for Thu 26 Nov 18:00 with a hold until the Wed 25 Nov re-check.
- Decided myself (overrule if you like): the cards show the genre instead of a start time,
  because tonight only the mvp.de listing could be read (detail pages, tollwood.de and the venues'
  sites were blocked from the cloud shell); no Sunday card, the caption points to Glühwein on the
  first Advent instead; Little Big and Nils Landgren left out as too pricey for students.
- Checks: social queue tests 18/18; frames looked at.
- Next growth step: Wed 11 Nov Roundup #2 re-check; Fri 13 Nov post 5 re-check; Wed 18 Nov
  Roundup #3 re-check; Mon 23 Nov post 9 re-check; Wed 25 Nov Roundup #4 re-check. Then a new
  4-week content plan for December (Christmas, Silvester, semester break).
- Owner: nothing new.
- Merge: not done. CI and Vercel were green on the head (9c3c231), the last "Database migrations"
  run on main (2 Nov) had succeeded, no new migrations, nothing waits on the owner; but the
  session's permission check refused the merge call again, so PR #23 stays open. Nothing in it is
  time-critical; merge it when convenient to put the keyboard and offline-banner work live.

## 2026-11-08 (nightly product run, Sunday 01:57)

- Checked first: no blockers. PR #22 is merged, `nightly` is ahead of `main` by Saturday's
  keyboard, reminders and offline work (PR #23 "Nightly work" open). Sunday,
  so one focused item.
- The remaining product items need the owner (Sentry/PostHog accounts, Apple account for push)
  or a design call (search field). Chose the open "Later" of the report e-mails: Apple and Google
  expect a reaction to a report within about 24 hours, and a report whose e-mail call was lost
  (phone offline, app closed) waited until somebody else reported something.
- What changed: the daily "Live check" (05:23 UTC on `main`) now asks `report-notify`, signed in
  as its throwaway person, to send any report still waiting, then checks that none is left; a
  failure is reported without skipping the rest of the check. E-mails go out only if something
  waits, each report once. No app code, no migration, no new secret.
- Checks: typecheck, lint, 223 unit tests, 75 database tests, 18 social tests, web export,
  smoke test 20/20; "Live check" on `nightly` (run 42432577919) 31/31 passed, the new step
  included. No report was waiting, so the call to the function itself is not exercised until one
  is; it uses the same session call the app makes.
- Next: text search once the search field is designed; Sentry/PostHog once the owner has
  accounts; a heart on the event page (design question).
- Owner: nothing new.

## 2026-11-07 (nightly product run, Saturday 01:57)

- Checked first: no blockers. PR #22 was merged into `main` on Friday, so `nightly` started
  equal to `main` and tonight opens a new "Nightly work". No new migrations. No sprint entry
  for Friday evening. Saturday, so a bigger batch: the three open product items that need
  neither the owner nor a design frame, and that together make one new native build worthwhile.
- 1. Keyboard on the web (finishes the accessibility pass): one visible purple focus ring for
  every control (keyboard only), the price slider with arrows / Page Up/Down / Home/End, back
  buttons first in the tab order, map dots named after their event and keeping the focus,
  Entdecke's deal pill no extra stop. Sheets already trapped focus and closed with Escape.
- 2. Reminders for saved events on iOS/Android: local notifications three hours before the
  start (never after 21:00 or before 09:00), "Heute: The Party · 22:00 Uhr · Club N!,
  Schwabing", tap opens the event; asked the first time someone saves an event; follows
  unsaves, edits, hiding, logout. No push server and no data leaves the phone; Datenschutz
  section 10 says so (Stand November 2026). Plus the `development` EAS profile.
- 3. Offline banner: "Keine Internetverbindung" pill on every screen while offline, events
  reload when back (native); live on the web now.
- Decided myself (overrule if you like): the reminder timing and text, the focus ring and the
  offline pill's look (all on the design check list).
- Checks: typecheck, lint, 223 unit tests (8 new), 75 database tests, 18 social tests, web
  export, smoke test 20/20 (new: keyboard flow with a focus check on every stop, offline flow);
  screenshots looked at. Web entry bundle +3 kB.
- Not tested on a phone: reminders and the offline banner need a new native build (new modules
  `expo-notifications`, `expo-network`, `expo-dev-client`); nothing in the app depends on them
  working, the web is unaffected. Try them with the next build.
- Next: text search once the search bar has a field (design question); push from the server
  after the Apple Developer account; Sentry/PostHog need the owner's accounts.
- Owner: nothing new.

## 2026-11-06 (growth run, Friday 04:17)

- The 01:57 run had finished (log entry, last commit 01:18 UTC), so this run worked freely; it
  changed only `marketing/`, `public/social/` and `docs/` (no app code).
- Confirmed first: Roundup #1 went out on Thu 5 Nov at 18:39 (München), the second Reel through
  the API (https://www.instagram.com/reel/DfXlsj0hUOI/), 39 minutes after its slot.
- Chose Roundup #3 (post 7 of the content plan, Thu 19 Nov): week 3 had no ready Reel yet, and the
  weekend of 20–22 Nov is now listed. Doing it two weeks early leaves a full re-check before it goes
  out.
- What changed: "Glühwein-Start + 4 Ideen fürs Wochenende" – Christkindlmarkt Marienplatz opens
  Fr 20 Nov (Christbaum 17 Uhr, free), Beast in Black with Sonata Arctica (Zenith), Jazzrausch
  Bigband "Euphoria" album release (Bergson), Eisbach Treasures (Haus der Kunst), Lakecia Benjamin
  (Bergson); 21 s, rendered by `roundup.py`, queued for Thu 19 Nov 18:00 with a hold until the
  Wed 18 Nov re-check.
- Decided myself (overrule if you like): Sunday 22 Nov is Totensonntag, a stiller Tag in Bavaria
  (the Christkindlmarkt is closed that day), so no party or comedy on the Sunday cards and a line in
  the caption; The Pogues (Kesselhaus, from 70 €) left out because tickets show "not available".
  Roundup #2's hold now also asks to confirm the Sun 15 Nov concert (Volkstrauertag).
- Checks: social queue tests; frames looked at.
- Next growth step: Wed 11 Nov Roundup #2 re-check; Fri 13 Nov post 5 re-check; Wed 18 Nov
  Roundup #3 re-check and Roundup #4; Mon 23 Nov post 9 re-check.
- Owner: nothing new.
- Merge: not done. CI and Vercel were green on the head (c602ce4), the last "Database migrations"
  run on main (2 Nov) had succeeded, no new migrations, nothing waits on the owner; but the
  session's permission check refused the merge call again, so PR #22 stays open. Nothing in it is
  time-critical (Roundup #3 is on hold until 18 Nov anyway); merge it when convenient to put the
  large-text fix live.

## 2026-11-06 (nightly product run, Friday 01:57)

- Checked first: no blockers. PR #21 was merged into `main` (so Roundup #1 could post), so
  `nightly` started equal to `main` and tonight opens a new "Nightly work". No new migrations.
  Friday, so one focused item; the end-of-week sprint follows at 20:40.
- Chose the next step of the accessibility pass, larger system text (200 %): Apple and Google
  review it, many people turn their phone's text size up, and until now nothing capped it, so
  screens built pixel-exact from Figma would break for them.
- What changed: one `Text`/`TextInput` for the whole app (`src/components/Text.tsx`; lint blocks
  React Native's own) with caps: running text up to 200 %, headings (24 px and up) and text fields
  up to 150 %, fixed-height boxes (tab bar, map card, search bar, date badges, code boxes, "Event
  of the day") up to 130 %. Layout fixes found at 200 %: profile name and menu rows ("E…",
  "Nutzungsbedingungen" past the edge), the map card title cut in half, Entdecke's card hiding the
  like/share buttons and truncating "T…", one-line titles (may take two lines now), date and time
  breaking as "22:00 / Uhr", the company stats running out of the card, Erstelle's time past the
  edge (Datum and Zeit stack now), buttons, chips and pills of fixed height. At normal text size
  nothing looks different.
- Decided myself (overrule if you like): the three caps above; added to the design check list.
- Checks: typecheck, lint, 215 unit tests (5 new), 75 database tests, 18 social tests, web export,
  smoke test 18/18 (new flow: 13 screens at 200 % on a 375 pt phone, at screen height and as one
  tall page, fails on any cut-off or off-screen text); screenshots looked at, at 100 % and 200 %.
- Next: keyboard use on the web (price slider with arrow keys, focus rings); a look at large
  text on a real phone with the next build; the `development` EAS profile.
- Owner: nothing new.

## 2026-11-05 (growth run, Thursday 04:17)

- The 01:57 run had finished (log entry, last commit 01:09 UTC), so this run worked freely; it
  changed only `marketing/`, `public/social/` and `docs/` (no app code).
- Chose the next Reel that can be made from public facts alone: post 9 of the content plan
  (format D, Tue 24 Nov), so week 4 has a ready post besides Roundup #4. Christmas markets are
  the topic every 18–30-year-old in München searches for in late November, and the dates for 2026
  are out now.
- What changed: "Marienplatz ist voll. Geh lieber hierhin" – Tollwood (bis 23.12., Eintritt
  frei), Mittelaltermarkt Wittelsbacherplatz, Pink Christmas (Stephansplatz), Haidhauser
  Weihnachtsmarkt, Chinesischer Turm; 21 s, rendered by `roundup.py`, queued for Tue 24 Nov 19:00
  with a hold until the Mon 23 Nov re-check. Decided myself: the card's pill shows opening hours
  instead of a price, because only Tollwood states free entry for 2026.
- Checks: social queue tests 18/18; frames looked at.
- Next growth step: Wed 11 Nov Roundup #2 re-check and Roundup #3; Fri 13 Nov post 5 re-check;
  Mon 23 Nov post 9 re-check.
- Owner: PR #21 must be on `main` before today ~18:00, or Roundup #1 stays on hold.
- Merge: not done. CI and Vercel were green on the head (98f671e), the last "Database migrations"
  run on main had succeeded, no new migrations, nothing waits on the owner; but the session's
  permission check refused the merge call again (as on 30 Oct and 1–4 Nov), so PR #21 stays open.
  Reported as ACTION NEEDED: merge before Thu 5 Nov ~18:00.

## 2026-11-05 (nightly product run, Thursday 01:57)

- Checked first: no blockers for the product. PR #21 "Nightly work" is still open; the owner must
  merge it before Thu ~18:00 for Roundup #1 to post (the growth run reports it). Thursday, so one
  focused item.
- Chose the first open product item that needs neither the owner nor a design decision: the
  accessibility pass (Release section). Apple and Google review it, screen-reader users are part
  of the audience, and an automatic check keeps it from slipping. Text search still waits on the
  search-field design question; the offline banner waits on the next native build.
- What changed: ran axe-core (WCAG 2.1 A/AA) on 14 screens: problems on 13 of them (grey text
  too light, photos without text, the tab bar's and radio buttons' states missing on the web
  because react-native-web ignores `accessibilityState`, a button inside a button in Erstelle,
  the price slider without values, the login password field mislabelled for password managers).
  All fixed; the smoke test has a new flow that runs axe-core on 20 screens and sheets (person,
  company, signed out) and fails on any problem. Price slider: swipe up/down with
  VoiceOver/TalkBack moves a thumb.
- Decided myself (overrule if you like): muted grey #8A8A8A → #6E6E6E (contrast 5.1:1), added to
  the design check list.
- Checks: typecheck, lint, 210 unit tests, 75 database tests, 18 social tests, web export, smoke
  test 17/17 (new accessibility flow); screenshots looked at.
- Next: larger system font sizes (200 %), then keyboard use on the web; the `development` EAS
  profile.
- Owner: nothing new.

## 2026-11-04 (growth run, Wednesday 04:17)

- The 01:57 run had finished (log entry, last commit 01:04 UTC), so this run worked freely; it
  changed only `marketing/` and `docs/` (no app code).
- Chose the dated item: the Wednesday re-check of Roundup #1, the first Thursday roundup (Thu 5 Nov
  18:00). Without it the Reel stays on hold and week 1 has no roundup.
- What changed: all five events re-checked on the venues' or ticket pages and unchanged
  (Katzenclub Festival Sa 7.11. Feierwerk; Techno-Sinfonie Sa 7.11. Bergson, not sold out; Krishna
  ends So 8.11.; Flohmarkt Olympiapark Fr 6. + Sa 7.11., only 28.11. is cancelled; Mina Richman
  So 8.11. Milla, on sale). Hold removed, no re-render. Posting runs counted: 3–5 a day since the
  14 `cron` lines (30 Oct), evening runs at about 17:00–23:00 UTC; noted in the social README. No
  outside trigger needed.
- Checks: social queue tests 18/18.
- Owner: nothing new. The Reel posts only if "Nightly work" is on `main` before Thu ~18:00.
- Next growth step: Wed 11 Nov Roundup #2 re-check and Roundup #3; Fri 13 Nov post 5 re-check.
- Merge: not done. CI and Vercel were green on the head (ae05c20), the last "Database migrations"
  run on main had succeeded, no new migrations, nothing waits on the owner; but this session's
  permission check refused the merge call again (as on 30 Oct and 1–3 Nov), so PR #21 stays open.
  The owner must merge it before Thu 5 Nov ~18:00, or Roundup #1 stays on hold on `main`.

## 2026-11-04 (nightly product run, Wednesday 01:57)

- Checked first: no blockers. PR #20 was merged into `main`, so `nightly` started equal to `main`
  and tonight opens a new "Nightly work". No new migrations since 2 Nov. Wednesday, so one
  focused item.
- Chose the first open product item, "Search and filters on the server; marker clustering".
  Filters already run on the server (since the Supabase data layer), and a text search has no
  field to type into yet, so the useful part tonight was clustering: with 20–30 partners in the
  same few districts, dots would pile up on top of each other (two Schwabing samples already do).
- What changed: on the map, dots that would overlap become one purple bubble with the number of
  events, on the web and on iOS/Android; tapping it zooms in until it splits, events at the same
  address select the first one instead, and from zoom 17 nothing merges. The bubble gets the white
  ring when it holds the selected event. Pure JavaScript, no new native library, so no new
  development build.
- Decided myself (overrule if you like): the bubble's look (purple with white ring and count,
  added to the design check list), merging only dots that really overlap (24 px), so the demo
  map still looks like the Figma frame apart from the one pair.
- Checks: typecheck, lint, 210 unit tests (7 new), 75 database tests, social tests, web export,
  smoke test 16/16 (it now taps the bubble and checks that more dots appear); screenshots looked at.
- Next: text search on the server once the search bar has a text field (design question); the
  `development` EAS profile.
- Owner: nothing new.

## 2026-11-03 (growth run, Tuesday 04:17)

- The 01:57 run had finished (log entry, last commit 01:06 UTC), so this run worked freely; it
  changed only `marketing/`, `public/social/` and `docs/` (no app code).
- Chose the next Reel: from Thu 5 Nov the account has only the Thursday roundups queued (post 2 needs
  the owner on camera, post 3 needs filming), so week 2 would have had one post. Post 5 of the
  content plan (format D, "München-Hacks für Studis", Sun 15 Nov) can be made from public facts
  alone and reaches people outside the going-out bubble. The Roundup #1 re-check stays on its
  date (Wed 4 Nov), closer to the weekend.
- What changed: Reel "Studi in München und pleite? Diese 5 Sachen kosten (fast) nix" (21 s, same
  violet cards as the roundups): Eisbach-Surfer gucken, Sonnenuntergang am Olympiaberg,
  NS-Dokumentationszentrum (Eintritt frei), Sonntagsmuseum für 1 €, Tollwood Winterfestival ab
  24.11. (Eintritt frei). Facts checked on muenchen.de (Eisbach surfing allowed again since 8 May
  2026; Tollwood 24 Nov – 23 Dec, free entry). Queued for Sun 15 Nov 19:00 with a hold until the
  Fri 13 Nov growth run re-checks them. `roundup.py` now takes a file name and an end-card line per
  entry, so other list Reels reuse it.
- Decided myself (overrule if you like): hook says "(fast) nix" instead of "0 €" because the
  museum costs 1 €; the Tollwood card runs nine days early as a "save it" tip.
- Checks: social queue tests 18/18; frames looked at (no text clipped).
- Owner: nothing new. Merging "Nightly work" puts the video on hyveup.de; it can't post before the
  hold is removed.
- Next growth step: Wed 4 Nov re-check of Roundup #1 (and count the posting runs per day);
  Wed 11 Nov Roundup #2 re-check and #3; Fri 13 Nov post 5 re-check.
- Merge: not done. CI and Vercel were green on the head (9b0fb2c), the last "Database migrations"
  run on main had succeeded, no new migrations, nothing waits on the owner; but this session's
  permission check refused the merge call again (as on 30 Oct, 1 and 2 Nov), so PR #20 stays open
  for the owner.

## 2026-11-03 (nightly product run, Tuesday 01:57)

- Checked first: no blockers. PR #19 was merged on 2 Nov (07:19 UTC) and "Database migrations"
  applied `20261102010000_upcoming_events` to the live project (run 41405553298), so `nightly`
  started equal to `main` and tonight opens a new "Nightly work". (The Supabase connector here
  only sees another account's project, so the migration was confirmed from the workflow log.)
  Tuesday, so one focused item.
- Chose the step held back yesterday until that merge: with the live samples now in the coming
  days, the app can drop ended events on Supabase too, and the live check can guard the dates.
- What changed: the app's map and feed list on Supabase asks only for events from yesterday on and
  drops those that are over (same rule as the mock and the map functions); an organizer's own list
  keeps its past events. The live check lists the two new database functions and checks that the
  earliest sample event is today (yesterday accepted until 02:00, before the hourly job) and that
  the map function returns no past events. "Events that are over leave the lists" is done.
- Checks: typecheck, lint, 203 unit tests (2 new: an overnight event stays until the morning, an
  organizer's own list keeps past events), 75 database tests, social tests, web export, smoke test
  16/16; "Live check" on the pushed `nightly` 32/32 against the live project (run 41557052484:
  earliest sample event today, 9 events on the map, none over); Vercel preview green.
- Next: search and filters on the server and marker clustering; the `development` EAS profile.
- Owner: nothing new.

## 2026-11-02 (growth run, Monday 04:17)

- The 01:57 run had finished (log entry, last commit 01:03 UTC), so this run worked freely; it
  changed only `marketing/` and `docs/` (no app code).
- Chose round 2 of the organizer outreach: round 1 goes out this week (two a day, 2–6 Nov) and the
  kit ended there, so next Monday the owner would have had nothing ready to send. Supply is the
  phase-1 bottleneck; the Wednesday roundup re-check has its own fixed date (4 Nov).
- What changed: `marketing/outreach/next-10.md`, ten German e-mails in full ("Sie" for venues,
  "ihr" for the two groups) with channel, "check first" line, deal idea and sources; send plan
  Mon 9 – Fri 13 Nov. November events checked in public listings for five (Sternenflotte market
  at Alte Utting 27.11.–23.12., Cosimo and the Hot Coals at Jazzbar Vogler 10.–13.11., WE PLAY at
  Palais 14.11., Converge and Bosca at Backstage 12./13.11.); the other five say "check first"
  (their sites and Instagram can't be opened from the cloud). Linked from `first-10.md` and the
  kit's README.
- Decided myself (overrule if you like): Alte Utting goes first on Monday because its Christmas
  market opens on 27 Nov; Neuraum, Harry Klein and Rote Sonne wait for round 3 (big clubs, better
  approached with the first partners named); Kilian's and Barschwein dropped for now.
- Owner: nothing new. Send round 2 from Mon 9 Nov alongside round 1's follow-ups.
- Next growth step: Wed 4 Nov re-check of Roundup #1; Wed 11 Nov Roundup #2 re-check and #3.
- Merge: not done. CI and Vercel were green on the head (a899913), the last "Database migrations"
  run on main had succeeded, tonight's migration only adds functions and moves the sample events'
  dates (no user data), and `npm run test:db` passed here (75/75); but this session's permission
  check refused the merge call again (as on 30 Oct and 1 Nov), so PR #19 stays open for the owner.

## 2026-11-02 (nightly product run, Monday 01:57)

- Checked first: no blockers. PR #18 was merged into `main` (so `nightly` started equal to `main`
  and tonight opens a new "Nightly work"); the switch to real accounts still waits on the owner's
  DPAs. Monday, so one focused item.
- Chose the server step of "Events that are over leave the lists": the live database's sample
  events still say January 2025, which blocks the switch of hyveup.de to real accounts (the live
  map would show old events, or nothing once ended events are hidden). The outreach e-mails start
  today, so the demo partners see should look current after the switch.
- What changed: migration `20261102010000_upcoming_events`. The sample events (`created_by is
  null`) move forward together so the earliest is today (München), keeping the gaps, once now and
  every hour through pg_cron (a no-op once current; never backwards). `event_ends_at()` (same rule
  as the app: the end time, the next day after midnight, midnight without an end) and the map
  functions `events_in_view` / `events_near` leave ended events out; `event_cards` keeps them so
  an event page opens by link and an organizer's own list shows its past events.
- Decided myself (overrule if you like): move the sample events instead of hiding them, until real
  partner events exist; then remove them and unschedule the job (written in the roadmap).
- Held back on purpose: the app-side filter for the list (prepared and tested tonight, ~15 lines)
  and two new live-check entries. Before the merge the live database still has January 2025, so
  they would empty the nightly preview's map and fail the live check. They follow right after
  the merge.
- Checks: typecheck, lint, 201 unit tests, 75 database tests (3 new: end times incl. summer time
  and overnight, ended events off the map but still by link, moving only the samples, closed to
  visitors), social tests, web export, smoke test 16/16. The database tests no longer depend on
  today's date (the test event was fixed on 14 Nov 2026 and would have dropped off the map then).
- Next: after the merge, the app-side filter and the live-check entries (roadmap); then search and
  filters on the server, the `development` EAS profile.
- Owner: nothing new. Merging "Nightly work" applies the migration (and with it the hourly job).

## 2026-11-01 (growth run, Sunday 04:17)

- The 01:57 run had finished (log entry, last commit ~02:15), so this run worked freely; it changed
  only `marketing/` and `docs/` (no app code).
- Chose a reply playbook for the outreach: the first two e-mails go out tomorrow (Mon 2 Nov), and
  most answers will be questions ("Wie viele Nutzer habt ihr?", "Was kostet das später?", "Rufen
  Sie an"), not a yes or no. The kit had templates for the first mail, the follow-up and the
  "Ja", but nothing for these. The Wednesday roundup re-check and Roundup #3 have fixed dates
  later in the week.
- What changed: `marketing/outreach/replies.md`, 15 ready answers in German ("Sie"), a 10-minute
  call script and a guide for walking in; linked from `first-10.md` and the kit's README.
- Decided myself (overrule if you like): the answer on user numbers is plainly "none yet, we start
  for the summer semester", with the founding-partner deal and the voucher count as the argument
  (made-up reach would be misleading advertising under § 5 UWG). "Kosten später" cites the terms:
  the basic use is never made paid without the partner's explicit consent. The demo on hyveup.de
  is called a demo with sample events, and `info@club-n.de` is suggested to show the organizer
  view.
- Owner: before first using answer I ("Wer steckt dahinter?"), put the line about the idea in your
  own words and check that Nisa is happy to be named.
- Checks: no app code changed; links point to existing pages (`/info/impressum`, `/info/datenschutz`,
  `/info/nutzungsbedingungen`, `/willkommen#veranstalter`).
- Next growth step: Wed 4 Nov re-check of Roundup #1 (and count the posting runs per day); Wed 11 Nov
  Roundup #2 re-check and Roundup #3; after the first week of replies, add what was really asked.
- Merge: not done. CI and Vercel were green on the head (6b88aec), the last "Database migrations"
  run on main had succeeded, no new migrations, nothing waits on the owner; but this session's
  permission check refused the merge call (as on 30 Oct), so PR #18 stays open for the owner.

## 2026-11-01 (nightly product run, Sunday 01:57)

- Checked first: no blockers. PR #18 "Nightly work" is open (the 31 Oct live-check work); the
  switch to real accounts still waits on the owner's DPAs. Sunday, so one focused item.
- Chose "Events that are over leave the lists" (new roadmap item under Discovery) over the
  planned server-side search: hyveup.de, the nightly preview's mock mode and the store
  screenshots all showed the design's January 2025 dates ("25.01.2025"), and Karte's "Heute"
  was hard-wired to 25 Jan 2025. Anyone opening the app from the outreach e-mails (from Mon 2
  Nov) or the first Reel would see a stale app; and with real events, last week's would never
  disappear. Server-side search matters only with many events.
- What changed: the sample events now move together so the earliest is today (the gaps stay:
  today, tomorrow, the day after). Events whose end has passed (next morning for an overnight
  event) leave the map, list, feed and the filter's dates; an organizer's own list keeps them and
  their pages still open by link. "Heute" and "Demnächst" use the real date. Only the on-device
  backend; the database seed is unchanged.
- Decided myself (overrule if you like): the Supabase side waits for its own step, because the
  live database's sample events are still in January 2025 and hiding them would empty the live
  map and break the live check. Suggested in the roadmap: a daily job that moves the sample
  events forward until real partner events exist.
- Checks: typecheck, lint, 201 unit tests (7 new), 72 database tests, social tests, web export,
  smoke test 16/16 (list screenshot shows "Heute" with 1 Nov and the next days).
- Next: the server step above, then search and filters on the server, the `development` EAS
  profile.
- Owner: nothing new (the DPAs and "switch" from yesterday still stand).

## 2026-10-31 (nightly product run, Saturday 01:57)

- Checked first: no blockers. PR #17 was merged; no end-of-week sprint entry since, so `nightly`
  started equal to `main` and tonight opens a new "Nightly work". Saturday, so a bigger item.
- Chose "Signed-in flows on the live project" (roadmap 3), the last thing between hyveup.de and
  real accounts: nobody had ever signed up, claimed a voucher or deleted an account on the live
  project end to end.
- No new secret needed after all: the live check now reads the project's secret key with the
  existing `SUPABASE_ACCESS_TOKEN` (Management API, masked in the log) and walks the app with two
  throwaway accounts (`scripts/live_account.py`). The app's sign-up and password-reset requests
  are answered with codes from the Admin API, so no e-mail goes out. Person: sign-up with the
  code, like, voucher and "Gespeichert & Voucher", Erstelle with a cover photo, edit, delete,
  bio/city and profile picture, password reset and login with the new password, Konto löschen.
  Company: sign-up (organizer "pending"), phone, logo, event with a deal and the numbers on
  Profil, Konto löschen. Database and storage are checked after every step; both accounts and
  their files are always removed (and leftovers older than 30 minutes swept).
- Result: 30/30 on `nightly` (run 41155363485). The app needed no fix; the four failed runs before
  were the check's own timing and one "Sie" placeholder. Roadmap 4 (sign-up, password reset,
  company sign-up, profile editing) ticked.
- Decided myself (overrule if you like): "Melden" stays out of the check (reports are kept and
  each one e-mails the owner); the signed-in part runs daily with the rest (a test event is
  visible for about a minute).
- Not done on purpose: switching hyveup.de to Supabase. It means real people's data on
  Production, so it waits for the Supabase and Vercel DPAs (owner, ~5 min, new "Needs the owner"
  item); after "switch" it is a one-line change.
- Checks: typecheck, lint, 194 unit tests, 72 database tests, social tests, web export, smoke test
  16/16 (no app code changed).
- Next: the switch once the owner says so; then "Search and filters run on the server", the
  `development` EAS profile.
- Owner: sign the Supabase DPA and accept Vercel's, then reply "switch".

## 2026-10-30 (growth run, Friday 04:17)

- The 01:57 run had finished (log entry, last commit 02:11), so this run worked freely; it changed
  only the Instagram posting script and workflow, `marketing/` and `docs/` (no app code).
- Chose "Posting time is unreliable", the item the last log asked for before Roundup #1 (Thu 5 Nov).
  Looked at the data: 16 scheduled posting runs since 23 Oct (7 a day were planned), and the
  Monday token check set for 06:41 UTC started at 13:28, so GitHub drops most scheduled runs and
  starts the rest hours late. More `cron` lines can't make the minute reliable.
- Decided myself (overrule if you like): accept it. The Thursday Reel goes out between about 18:00
  and 21:45 (21:00 is still prime time for 18–30), Friday afternoon if the evening run is dropped.
  Made it safer: 7 more cron lines at :47 (about 1 Actions minute per run that starts; this month
  so far about 720 minutes of 2,000, nearly all CI), and quiet hours: a run between 23:00 and
  10:00 München time posts nothing, so a run GitHub starts in the night can't post at 2 am.
- Checks: social tests 18/18 (2 new), typecheck, lint, 194 unit tests; CI runs the rest.
- Next growth step: Wed 4 Nov re-check of Roundup #1 (and count the posting runs per day); Wed 11 Nov
  Roundup #2 re-check and Roundup #3.
- Merge: not done. CI and Vercel were green on the head (c6674e9), the last "Database migrations"
  run on main had succeeded, no new migrations, nothing waits on the owner; but this session's
  permission check refused the merge call, so PR #17 stays open.
- Owner: merge PR #17 (ships the live check and the posting fix before Roundup #1 on Thu 5 Nov).

## 2026-10-30 (nightly product run, Friday 01:57)

- Checked first: no blockers. PR #16 was merged on 29 Oct; tonight opened a new "Nightly work"
  (PR #17). Friday, so one focused item; the end-of-week sprint follows at 20:40.
- Chose a step of "First run against the live project" (roadmap 3), the thing that stands
  between hyveup.de and real accounts (Production still runs on sample data). The runs can't
  reach supabase.co, and tonight the Supabase connector refused every call too ("no permission"),
  so nobody had ever seen the app talk to the live project end to end.
- New workflow "Live check" with `scripts/live_check.py`, read-only: builds the web app with the
  live keys and checks the database as a visitor sees it (events readable; voucher codes,
  waitlist, reports, claims, likes and hidden lists closed; no e-mails in profiles; all ten
  database functions of the migrations present; both Edge Functions answer) and the app in
  Chromium (event page → organizer, Karte, Entdecke, a wrong-password login with the German
  message), each time making sure the requests really went to Supabase. Runs daily at 05:23 UTC,
  on pushes that touch the backend, and by hand once it is on `main`.
- Result on `nightly`: 18/18 passed (run 40984001429). The first run's "6 functions missing" was
  my own mistake (wrong argument names), fixed in the second commit.
- Decided myself (overrule if you like): a daily schedule (about 4 Actions minutes a day) so a
  broken backend shows up before guests notice; only failures plus one summary as annotations
  (GitHub keeps 10 per level).
- Checks: typecheck, lint, 194 unit tests, 72 database tests, social tests, web export, smoke test
  16/16; CI green on the head.
- Next: signed-in flows in the live check (needs a test login as a GitHub secret, roadmap 3), then
  switching Production to Supabase.
- Owner: nothing new tonight.

## 2026-10-29 (daytime session with the owner, Thursday 09:15)

- The owner merged PR #16 at 09:09 (CI and the Vercel production deploy are green), so
  "Gespeichert & Voucher" is on hyveup.de. `nightly` was fast-forwarded to `main`; the next run
  opens a new "Nightly work".
- Owner answers to this morning's report: photo licences are fine; Instagram was already connected
  (the reports were wrong because the roadmap box was never ticked); Apple Developer and Expo
  accounts "later". All three are recorded in `docs/ROADMAP.md` ("Needs the owner"), so the
  reports stop asking.
- Checked: "Instagram token" passed its token check on Mon 26 Oct and again today (dispatched at
  08:22 UTC). Both secrets are set; `GH_SECRETS_TOKEN` is not, so the token runs out around 22 Dec.
- Owner asked for the media upload to be tested. Promo A (hold cleared by the owner on 26 Oct) is
  the first real post, today at about 18:17, so the test ran now instead of tonight: new option
  "Test the upload" in "Instagram posts" (Instagram fetches and processes every queued video,
  nothing is posted) and results written as annotations, because the cloud workspace can't open
  job logs (blob.core.windows.net is blocked) but can read check-run annotations. Run 40842255399
  on `nightly`: promo-A, roundup-2026-11-05 and roundup-2026-11-12 all accepted, nothing posted.
- Checks: social tests 16/16 (3 new), lint, typecheck, 194 unit tests, 72 database tests; CI runs
  the rest on the push. Note for runs: starting a workflow with `gh api -X POST …/dispatches`
  worked from this session; a scheduled run's permission check may refuse it like the merge call.
- Evening (22:10): Promo A is live on @hyveup.muc, posted by the scheduled run at 21:16 (not
  18:17: GitHub only starts 2–3 of the 7 scheduled posting runs a day, hours late). Confirmed by
  an upload test at 22:08 that skipped promo-a because its caption is on the account; the two
  roundups passed again. The owner confirmed the bio link is set.
- Next growth run: fix or accept the posting time before Roundup #1 on Thu 5 Nov (roadmap,
  "Posting time is unreliable"). Nothing else changes for tonight's runs.
- Owner: nothing new.

## 2026-10-29 (growth run, Thursday 04:17)

- The 01:57 run had finished (log entry, last commit 02:04), so this run worked freely; it stayed
  in `marketing/` and `docs/` (no app code changed).
- Chose Roundup #2 for Thu 12 Nov (content plan, Post 4). Content is the demand channel, the
  queue only had one roundup, and doing it two weeks early leaves time for the Wednesday re-check
  and for a partner deal on card 1 if the first outreach answers come in.
- New Reel `public/social/roundup-2026-11-12.mp4` (21 s, text-only cards, rendered by
  `marketing/video/roundup.py 2026-11-12`), queued as `marketing/social/queue/2026-11-12-roundup-2.json`
  for Thu 12 Nov 18:00 with a hold. Hook "Noch nichts vor? Diese 5 Events lohnen sich (Nr. 3 ist
  gratis)"; events: Papa Roach Fr 13.11. Olympiahalle (ab 68 €), 90s Super Show Sa 14.11.
  Olympiahalle, Münchner Bücherschau Fr–So Haus der Kunst (Eintritt frei), Hi! Spencer Sa 14.11.
  Backstage (ab 39 €), Fatoumata Diawara So 15.11. Muffathalle (ab 48 €).
- Decided myself (overrule if you like): a mix of one big rock show, one party, one free tip, one
  indie gig and one world-music concert; left out the NFL game (sold out, nothing to do for most)
  and a Rote Sonne techno night (found in only one listing). Hook photo `concert.jpg` (same licence
  question as the promo video).
- Checks: every event in at least one public listing tonight (sources in the queue file's note);
  Papa Roach showed "zur Zeit nicht verfügbar" on mvp.de, so the hold asks to check for a sell-out
  on 11 Nov; social queue tests 13/13; looked at frames of the video.
- Next growth step: Wed 4 Nov re-check of Roundup #1; Wed 11 Nov re-check of Roundup #2 and
  Roundup #3; follow-ups 6 days after the first outreach mails.
- Merge: not done. CI and Vercel were green on the head (60b2cf1), the last "Database migrations"
  run on main had succeeded, no new migrations, nothing waits on the owner; but this session's
  permission check refused the merge call again (third night), so PR #16 stays open.
- Owner: merge PR #16 (ships "Gespeichert & Voucher" to hyveup.de); the open items stay (photo
  licences, Instagram token, bio link).

## 2026-10-29 (nightly product run, Thursday 01:57)

- Checked first: no blockers. PR #15 was merged on 28 Oct, so `nightly` started equal to `main`
  and tonight opens a new "Nightly work". Thursday, so one focused item.
- Chose "Likes saved per user" (roadmap 6), the next product item, and found it was half done:
  hearts were saved with the account, but there was no place to see them, and a claimed voucher's
  code could only be found by looking for the event again. Saving and vouchers are the north-star
  metric, and the voucher code is what a guest shows at the door in November.
- New screen Profil → "Gespeichert & Voucher": "Meine Voucher" (purple cards with event, date,
  deal and the code; tap copies the code, the card opens the event) and "Gespeicherte Events"
  (event cards, earliest first). Hidden events and blocked organizers are left out; events not in
  the loaded list are fetched by id, with "Erneut versuchen" if that fails; an empty state says how
  to save and links to Entdecke.
- Fixed on the way: on the live database the number next to the heart counted your own save twice
  (the database count already includes it). The mock now counts like the database, and the app
  counts your save once.
- Decided myself (overrule if you like): the menu name "Gespeichert & Voucher", first in the
  Profil list, for people only (company accounts don't get it); the voucher card reuses the event
  page's purple deal box. Added to the design check list.
- Checks: typecheck, lint, 194 unit tests (5 new), 72 database tests, 13 social queue tests, web
  export, smoke test 16/16 (the voucher flow now also saves an event in the feed and opens
  "Gespeichert & Voucher"); looked at the screenshot.
- Next: a heart on the event page (design question), the `development` EAS profile, or "Search and
  filters run on the server".
- Owner: nothing new.

## 2026-10-28 (growth run, Wednesday 04:17)

- The 01:57 run had finished (log entry, last commit 02:09), so this run worked freely; it stayed
  in `marketing/` and `docs/` (no app code changed).
- Chose the first 10 outreach e-mails, written out in full (`marketing/outreach/first-10.md`).
  Supply comes first in the plan and outreach starts in November, but the kit still asked the
  owner to look up an event and write a personal sentence for every mail; that is the step that
  makes people put it off. Now each of the suggested first 10 has a finished mail with a November
  event (Mondscheinexpress at Bahnwärter Thiel from 19.11., Ciao Lucifer at Lost Weekend 12.11.,
  Mina Richman and PAULA PAULA at Milla, Frankie & The Witch Fingers at Import/Export, Black
  Mantra Festival at Feierwerk; Malparty, Keramik & Cocktail, the Kreativstudio workshops; MeUp
  and the TUMi concert for the summer semester), the channel, a deal idea and one "check first"
  line.
- Decided myself (overrule if you like): send two a day from Mon 2 Nov (workshop studios and Lost
  Weekend first, students last); Bahnwärter Thiel and Lost Weekend with "ihr", the other venues
  "Sie"; Mondscheinexpress deal "Glühwein aufs Haus vor 19 Uhr". Found on the way: Rausgegangen
  lists Kreativstudio at Arabellastraße 5, not the Werksviertel (noted in the mail's check line).
- Checks: events re-checked in public listings tonight (sources at the end of the file); the
  workshop studios' exact November dates couldn't be checked from here, so their sentences name
  the format, not a date.
- Next growth step: Wed 4 Nov re-check of Roundup #1 and Roundup #2; follow-ups 6 days after the
  first mails; the next 10 organizers once answers come in.
- Merge: not done. CI and Vercel were green on the head (546cafe), the last "Database migrations"
  run on main had succeeded, no new migrations, nothing waits on the owner; but this session's
  permission check refused the merge call again, so PR #15 stays open.
- Owner: merge PR #15; send the mails from Mon 2 Nov (about 2 minutes each) and set the tracker
  status.

## 2026-10-28 (nightly product run, Wednesday 01:57)

- Checked first: no blockers. PR #14 was merged on 27 Oct (no migrations in it), so tonight opens
  a new "Nightly work". Wednesday, so one focused item.
- Chose the next step of "empty, loading and error states" (roadmap 6): once Production runs on
  Supabase, a shared event link on a bad network said "Event nicht gefunden." (wrong, and people
  give up) or spun forever; a company whose events failed to load was told "Sie haben noch keine
  Events erstellt.". Shared links are how new people arrive, so this comes before the launch.
- Event page, organizer profile and "Event bearbeiten" now say "… konnte nicht geladen werden."
  with "Erneut versuchen" after an error or 20 s without an answer; "nicht gefunden" only when it
  really doesn't exist. Company Profil: spinner while loading, an error box with "Erneut
  versuchen" ("Sie"). "Ausgeblendet & blockiert": a name that can't load shows "Name konnte gerade
  nicht geladen werden." instead of "nicht mehr verfügbar".
- The app reloads the events when it comes back to the foreground after 5 minutes (or after a
  failed load), and when the browser goes back online.
- Decided myself (overrule if you like): the wording above; saves/voucher numbers on Profil still
  just hide when they fail; the offline banner waits for the next development build
  (`expo-network` is native), the error messages cover it until then.
- Checks: typecheck, lint, 189 unit tests (8 new), 72 database tests, social queue tests, web
  export, smoke test 16/16. Screenshots of a build pointed at an unreachable backend: event page,
  organizer profile and "Event bearbeiten" show the error with "Erneut versuchen" after 20 s.
- Learned: `expo export` reuses its cache and keeps old `EXPO_PUBLIC_*` values; add `--clear` when
  building with different env vars.
- Next: offline banner with the next development build; then "Likes saved per user" or the
  `development` EAS profile.
- Owner: nothing new.

## 2026-10-27 (growth run, Tuesday 04:17)

- The 01:57 run had finished (log entry, last commit 02:17), so this run worked freely; it stayed
  in `marketing/`, `public/social/` and `docs/` (no app code changed).
- Chose the first Thursday roundup Reel (content plan, Post 1 on Thu 5 Nov): the account goes live
  with Post 0 on Thu 29 Oct, and without a second Reel ready the account would go quiet straight
  after. The other growth items wait on the owner (Telegram links, store accounts).
- Researched the weekend 6–8 Nov in public listings and picked five events for 18–30-year-olds:
  Katzenclub Festival (Feierwerk, Sa), Eine Techno-Sinfonie (Jazzrausch Bigband, Bergson, Sa), last
  day of the Krishna exhibition (Museum Fünf Kontinente, So), Flohmarkt Olympiapark (Fr + Sa, free,
  the "Nr. 4 ist gratis" of the hook) and Mina Richman live (Milla, So). Sources in the queue file.
- New `marketing/video/roundup.py`: hook on our own photo, then five text-only event cards (day,
  name, place, time, price; free in yellow) and the end card; 21 s, 1.3 MB. Next weeks only need a
  new entry in `ROUNDUPS`. Queued as `marketing/social/queue/2026-11-05-roundup-1.json` for Thu 5 Nov
  18:00 with a caption listing the five events.
- Decided myself (overrule if you like): text-only cards (venue photos need their OK); no @mentions
  (handles not verified); "Angaben ohne Gewähr" line in the caption; a hold that the Wed 4 Nov
  growth run removes after re-checking the events (rule added to `marketing/social/README.md`).
- Checks: social queue tests 13/13; looked at frames of the video (hook, cards, end card).
- Next growth step: Wed 4 Nov re-check and Roundup #2; Telegram links once they exist.
- Merge: not done. CI and Vercel were green on the head (d5776cc), the last "Database migrations"
  run on main had succeeded, no new migrations, nothing waits on the owner; but this session's
  permission check refused the merge call again, so PR #14 stays open.
- Owner: merge PR #14 (loading/error states and the queued Reel). If you'd rather post this Reel by hand with a sound, download it from
  `public/social/` after the merge and delete the queue file.

## 2026-10-27 (nightly product run, Tuesday 01:57)

- Checked first: no blockers. PR #13 was merged on 26 Oct (migrations and the `report-notify`
  function deployed by their workflows, both green), so tonight opens a new "Nightly work".
  Tuesday, so one focused item.
- Chose loading, error and empty states for the event screens (roadmap 6): once Production
  switches to Supabase, Karte and Entdecke showed nothing at all while the events load, on a bad
  network or when nothing matches the filters, and nothing ever said why. These are the first
  screens every new user sees, so this matters before real users and organizers arrive.
- Karte (map card and list) and Entdecke now say "Events werden geladen …", or "Events konnten
  nicht geladen werden." with "Erneut versuchen", or "Gerade sind keine Events geplant." with
  "Event erstellen", or "Keine Events für diese Filter." with "Filter zurücksetzen". Events
  already on screen stay when a reload fails; after 20 s without an answer the error shows.
- Two bugs found on the way and fixed: (1) opening a shared link or reloading the web page on a
  screen other than the start page never restored the login or loaded the events (only the
  splash started the app); on Supabase that meant an empty map after every reload. (2) The list
  view crashed when there were no events. Events now also load without waiting for the login
  check.
- Decided myself (overrule if you like): the wording above ("du"); the feed keeps showing all
  events when the filters match none (as before) instead of an empty page; 20 s timeout.
- Checks: typecheck, lint, 181 unit tests (6 new), 72 database tests, social queue tests, web
  export, smoke test 16/16 (new flow: filters without results, message and reset). Looked at
  screenshots of the filter message (map and list) and of a build pointed at an unreachable
  backend (loading, then the error on map and feed).
- Next steps of this item: the same states on the event page, organizer profile and Profil;
  then an offline banner and reloading when the app comes back to the foreground.
- Owner: nothing new.

## 2026-10-26 (growth run, Monday 04:17)

- The 01:57 run had finished (log entry, last commit 02:05), so this run worked freely; it stayed
  in `marketing/` and `docs/` (no app code changed).
- Chose partner onboarding (roadmap 8): outreach starts in November, and the kit ended at "when
  someone says yes" with one line. Without a plan the first yes would stall: no written OK to use
  their Instagram photos, no clear way to set up their account, no deal wording with the
  Jugendschutz line, nothing for the door staff, and the promised numbers had no source.
- `marketing/outreach/onboarding.md` (German templates, English notes): reply to a yes, the
  Steckbrief (what to collect, mapped to the app's fields), a consent sentence for photos and the
  terms, account setup (they do it in 3 minutes, or the owner does it with their 6-digit code),
  verification in Supabase, rules for entering events, five deal templates, a welcome mail with
  their link, a note for door staff, the Monday numbers mail (e-mail and WhatsApp), and what to do
  when a partner stops.
- `marketing/outreach/partner-numbers.sql`: one read-only query for the Supabase SQL editor; per
  partner last week's events, new saves and vouchers, and the totals. Tried on the test database
  with sample saves in this and last week.
- Decided myself (overrule if you like): every partner gets its own account in its own name (no
  shared hyve up account); default is the owner setting it up with their code; photos only after
  the written OK; numbers every Monday, real numbers only, no views (the app doesn't count them).
- Next growth step: Telegram links once they exist; a weekly digest e-mail of partner numbers to
  the owner once 3+ partners are live; or the next product step.
- Merge: not done. CI and Vercel were green on the head (e0b995e), the last "Database migrations"
  run on main had succeeded, both new migrations only add (a table; a column and two functions)
  and passed 72/72 database tests, nothing waits on the owner; but this session's permission
  check refused the merge call again, so PR #13 stays open.
- Owner: merge PR #13 (it holds three nights of work, including report e-mails); then test the
  report e-mail as the 01:57 entry says.

## 2026-10-26 (nightly product run, Monday 01:57)

- Checked first: no blockers. PR #13 "Nightly work" (hidden content, partner tracker) is still
  open, so this run builds on it. Monday, so one focused item.
- Chose "Reports reach the owner" (roadmap 7): until now a report from "Melden" only landed in a
  database table nobody looks at. Apple and Google expect a reaction within about 24 hours, and
  Art. 16 DSA asks to confirm receipt and tell the reporter the decision, so this has to work
  before the store review and before real organizers post in November.
- New Edge Function `report-notify`: after a report is saved, the app asks it to send what is new.
  It e-mails asylbekbug@gmail.com one message per new report through Brevo: event or organizer,
  reason, details, who reported and when, buttons to open the event/organizer and the Supabase
  dashboard, and three ready German answers for the reporter ("Eingang bestätigen", "Entfernt",
  "Nicht entfernt") that open a prefilled e-mail. Replying to the report e-mail goes to the reporter.
- Database (migration `20261026010000`): `reports.notified_at` and two functions only the Edge
  Function can call, so each report is mailed once no matter who calls it or how often; a failed
  e-mail is given back and goes out with the next report. Reports already in the table are mailed
  with the first new one. The report itself never waits for or depends on the e-mail.
- Datenschutz section 4: the report goes to our own inbox by e-mail with the reporter's name and
  address (through Brevo, section 6).
- Decided myself (overrule if you like): one e-mail per report (not a daily digest) so nothing waits;
  recipient asylbekbug@gmail.com only (changeable with the function secret `REPORTS_TO`, e.g. to add
  Nisa); answers use "du".
- Checks: typecheck, lint, 175 unit tests (11 new), 72 database tests (2 new), social queue tests,
  web export, smoke test 15/15.
- Not tested: the real e-mail (the function deploys when "Nightly work" is merged; the cloud shell
  can't reach Supabase). If the app's call is ever lost, that report goes out with the next one;
  a daily safety check is noted as a later step.
- Next: weekly numbers for organizers, the missing `development` EAS profile, or empty/error states.
- Owner: after merging PR #13, report any event on hyveup.de once (signed in) and check that the
  e-mail "[hyve up] Neue Meldung: …" arrives; then set that report to `rejected` in Supabase.

## 2026-10-25 (growth run, Sunday 04:17)

- The 01:57 run had finished (log entry, last commit 02:07), so this run worked freely; it stayed
  in `marketing/` and `docs/` (no app code changed).
- Chose an outreach tracker (roadmap 8): partner outreach starts in November (Phase 1, the main
  bottleneck), and the plan's "note answers in a simple table" had no table yet; the events named
  in `organizers.md` were all from mid-October, so the personal first sentence of each e-mail
  would have been stale. Telegram step 2 still waits for the owner's links.
- Private claude.ai page "hyve up Partner-Tracker": the 30 organizers as cards grouped by type,
  with priority, Top-10 order, area, a current event, deal idea, website, which e-mail template to
  use; status, "angefragt am", "Follow-up am", channel and notes are editable and saved right
  away. Counters per status, "Follow-up fällig" 6 days after the first message, "Abschließen"
  7 days after the follow-up, and the next Top-10 organizer to contact. Search and filters.
- November events checked in public listings for Bahnwärter Thiel, Milla, Lost Weekend,
  Import/Export and Feierwerk; MeUp (TUM) is over for this semester, so the tracker suggests
  asking about the summer-semester one. Stale October events marked "Programm prüfen".
- Decided myself (overrule if you like): follow-up after 6 days (the kit says 5–7), close after
  7 more; the tracker on claude.ai is the record from now on.
- Checks: the page's data read back (30 organizers, also at view-only level), script syntax
  checked. Not checked: the rendered page on a phone.
- Next growth step: Telegram links once they exist; the weekly "your numbers" message for
  partners; or the next product step.
- Merge: not done. CI and Vercel were green on the head, the last "Database migrations" run had
  succeeded, the one new migration (`hidden_content`) only adds a table and passed 70/70 database
  tests, but this session's permission check refused the merge call again, so PR #13 stays open
  for the owner to merge.
- Owner: merge PR #13; share the tracker with Nisa from its Share menu if she should help.

## 2026-10-25 (nightly product run, Sunday 01:57)

- Checked first: no blockers. PR "Nightly work" from Saturday (profile pictures) is still open, so
  this run builds on it. No Friday sprint entry.
- Chose hidden events and blocks saved with the account (roadmap 7, the next item that needs no
  owner): blocking was only remembered on one device and survived logout, so a blocked organizer
  came back on a new phone, and there was no place to see or undo blocks. Apple guideline 1.2 asks
  for working blocking; it should be solid before the store review. Sunday, so one focused item.
- Database: new table `hidden_content` (each person sees and changes only their own rows, at most
  1000, deleted with the account). Nobody else, the organizer included, can see it.
- App: hiding an event or blocking an organizer while signed in is saved with the account right
  away (undone on screen if saving fails). Things hidden while signed out, or on this device
  before this update, move into the account at the next login or app start. Logout now clears the
  lists from the device (they come back with the login).
- Profil → new row "Ausgeblendet & blockiert": blocked organizers and hidden events with
  "Blockierung aufheben" / "Wieder anzeigen", and an empty state. Built from the Profil list style
  (no Figma frame; added to the design check list in the README).
- Datenschutz (sections 4, 10, 12) and Nutzungsbedingungen (section 7) say where the lists are kept.
- Decided myself (overrule if you like): the account's list wins on app start (so undoing on one
  device sticks everywhere); logout clears the lists from the device; limit 1000 per person.
- Checks: typecheck, lint, 164 unit tests (7 new), 70 database tests (4 new), social queue tests,
  web export, smoke test 15/15 (the report flow now checks the block is saved with the account,
  gone after logout, back after login, listed in Profil and undone there). Screenshot looked at.
- Not tested: against the live Supabase project (unreachable from the cloud shell) and on phones.
- Next: weekly numbers for organizers, reports reaching the owner by e-mail, or the missing
  `development` EAS profile.
- Owner: nothing new. The migration is applied when "Nightly work" is merged.

## 2026-10-24 (nightly product run, Saturday 01:57)

- Checked first: no blockers. PR #11 (address search) and #12 (EAS setup) were merged on 23 Oct, so
  this run opens a new "Nightly work". No Friday sprint entry, so nothing to build on.
- Chose profile pictures and organizer logos (roadmap 4): every account, real or demo, showed
  Emma's demo photo on Profil, and companies had no way to add their logo, which is the first
  thing a partner looks for on their page and on event cards. Outreach starts in November, so
  that's the most visible gap for organizers. Saturday, so a bigger item.
- "Profil bearbeiten": the circle at the top shows the picture with a camera badge; tap it (or
  "Profilbild ändern" / "Logo ändern") to pick a photo, "Entfernen" removes it. Saved right away,
  no need to press "Speichern". Photos are cropped to the centred square (phones offer their own
  square crop) and scaled to 512 px JPEG, a few dozen kB.
- People go into the `avatars` bucket and `profiles.avatar_url`, companies into `logos` and
  `organizers.logo_url`; the old file is deleted, a failed upload changes nothing. Profil shows the
  picture or the initials; a company's logo shows on its organizer page and event cards. Mock: the
  picture is kept on the device, demo accounts keep their photos.
- Bug fixed on the way: with Supabase switched on (the nightly preview), "Melden" crashed, because
  the backend loader didn't pass the reports part through. TypeScript now refuses a missing part.
- Decided myself (overrule if you like): save the picture immediately instead of with "Speichern";
  initials instead of a grey placeholder for people without a picture; 512 px square.
- Checks: typecheck, lint, 157 unit tests (11 new), 66 database tests (2 new), social queue tests,
  web export, smoke test 15/15 (new flow: Emma changes and removes her picture, survives a reload;
  Club N! sets a logo and it shows on its organizer page). Screenshots looked at.
- Not tested: on phones and against the live Supabase project (unreachable from the cloud shell).
- Next: hidden events and blocks saved with the account, weekly numbers for organizers, or the
  report e-mail to the owner.
- Owner: nothing new. After merging, add your logo or picture on hyveup.de → Profil → pencil.

## 2026-10-23 (growth run, Friday 04:17)

- The 01:57 run had finished (log entry, last commit 02:05), so this run worked freely; it stayed
  in `marketing/` and `docs/` (no app code changed).
- Chose the Play graphics (roadmap 8, the only growth item open without the owner): the Google Play
  Console account exists since yesterday, and the listing can't be saved without a feature graphic
  and the 512 px icon. Telegram step 2 waits for the owner's invite links.
- `marketing/store/graphics/`: `play-icon-512.png`, `feature-graphic.png` (logo, "Was geht heute in
  München?", "+ Deals wie ein Freigetränk", two tilted app screens) and `feature-graphic-plain.png`
  (same, no screens, so no photo-licence question). Rebuilt by `marketing/store/graphics.py`
  (Playwright, Rubik, sizes and PNG modes checked). Listing notes updated.
- Also: a German message to recruit 15–20 Android testers for the Play closed test (12 for 14 days
  are required before the public release), in `marketing/store/listing.md`; added as an optional
  owner item.
- Decided myself (overrule if you like): the variant with app screens is the default; the plain one
  is the fallback until the photo licences are checked.
- Report e-mail: not sent. The Gmail connector needs to be reconnected (claude.ai → Settings →
  Connectors); the report went out as a push notification instead.
- Merge: not done. CI and Vercel were green on the head, the last "Database migrations" run had
  succeeded and the PR has no new migration, but this session's permission check refused the merge
  call, so PR #11 (address search + these graphics) stays open for the owner to merge.
- Next growth step: the Telegram links once they exist; otherwise organizer outreach prep for
  November (first-10 follow-up tracker) or the next product step.

## 2026-10-23 (nightly product run, Friday 01:57)

- Checked first: no blockers. PR #9 was merged on 22 Oct (feed picture/video live), so this run
  opens a new "Nightly work".
- Chose the address search (roadmap 5, the next open item): until now every new event landed on a
  random spot near the centre of München, so once real organizers post in November the map, "near
  me" and the directions link would all be wrong. That's the main thing keeping Erstelle from being
  usable for real partners.
- Erstelle and "Event bearbeiten": typing in "Adresse" shows up to six suggestions from München and
  the S-Bahn area (venue name and address); picking one fills the field and moves the mini map
  to it. The event saves the real address, Stadtteil, venue name (for a venue like "Olympiapark")
  and coordinates. Typed but not picked: the best match is used, or the form asks to pick one. An
  empty address is no longer allowed ("Bitte gib eine Adresse an.").
- Search: Photon by komoot (OpenStreetMap data, servers in Germany, free, no key, built for
  search-as-you-type). If it can't be reached, the sample venues are suggested and the form says
  the search is unavailable. Datenschutz section 9 now mentions it; added to the legal checklist.
- Decided myself (overrule if you like): Photon called straight from the app (no key to hide, and
  the app keeps working without our backend); search area München + surroundings; address
  required.
- Checks: typecheck, lint, 146 unit tests (9 new for the search), 64 database tests, web export,
  smoke test 14/14 (Photon stubbed: create picks "Olympiapark" from the list, edit uses the best
  match for a typed address, account deletion works with the search offline). Screenshots of the
  suggestion list and the picked address looked at.
- Not tested: real Photon answers (photon.komoot.io is blocked from the cloud shell) and on phones.
- Next: weekly numbers for organizers, a draggable pin, or saving hidden events/blocks with the
  account.
- Owner: nothing new. After merging, create an event on hyveup.de and type a real address.

## 2026-10-22 (growth run, Thursday 04:17)

- The 01:57 run had finished (log entry, last commit 02:09), so this run worked freely; it stayed
  in `marketing/` and `docs/` (no app code changed).
- Chose the Telegram community kit (roadmap 8): the content plan starts on Thu 5 Nov, and a channel
  that gets the same weekly list keeps the people Reels bring in, with a push message and no
  algorithm; it is ready to use in 20 minutes. The Play feature graphic still helps nobody before
  store builds exist.
- `marketing/telegram/README.md`: why, decisions, owner setup steps (channel, discussion group,
  settings, spam protection, admins, named invite links per source), and the German texts:
  channel description (211 of 255 characters), pinned welcome post, group rules, the Thursday
  "Was geht am Wochenende?" list with a poll (template + example from demo data, marked fictional),
  Friday Deal-Drop (labelled "Werbung"), new-partner post, partner-group welcome ("Sie"), short
  answers for comments, and a Datenschutz paragraph draft for the legal review.
- Decided myself (overrule if you like): a public channel @hyveup_muc plus a linked discussion
  group instead of an open group; partners in a separate private group from 3 partners on; at most
  3 posts a week; start with the first Reel on Thu 5 Nov; no bots.
- Contact address in the posts is a placeholder: hyveup.de has no mailbox yet.
- Checks: description length counted; example events and prices taken from the demo data.
- Next growth step: once the invite links exist, add them to the landing page and outreach kit;
  otherwise the Play feature graphic and icon.
- Owner: optional, create the channel before 5 Nov (added to "Needs the owner").
- Merge: CI and Vercel green on the head, last "Database migrations" run had succeeded, the new
  migration only replaces the `event_cards` view with one more key (64/64 database tests re-run).
  Merged PR #9 at 04:30; "Database migrations" and the Vercel production deployment of `main`
  succeeded, so the feed picture/video is live on hyveup.de.

## 2026-10-22 (nightly product run, Thursday 01:57)

- Checked first: no blockers. PR #8 was merged on 21 Oct and "Database migrations" succeeded on
  `main`, so the organizer numbers are live. (The Supabase connector in this session only sees a
  different project, so the check went through the GitHub Actions run.) This run opens a new
  "Nightly work".
- Chose the "Feed" picture or video (roadmap 5, the next open item): Erstelle has had a "Feed"
  button that saved nothing, and for organizers a short clip of their night in the Entdecke feed is
  the most visible thing hyve up can offer them before outreach starts in November (it also fits the
  "we post for you" Reels).
- Erstelle and "Event bearbeiten": "Feed" picks a picture or a video; the row then says "Bild/Video
  ausgewählt ✓" with a cross to remove it, and a muted line explains where it shows and the limits
  (MP4 or MOV, up to 60 s and 10 MB, checked before upload with German messages).
- Entdecke shows the feed item instead of the cover: pictures full screen, videos muted and
  looping, only on the page you're looking at and only while the tab is open (cover behind it while
  it loads or if a browser can't play it). A feed picture also joins the event page's gallery.
- Backend: mock and Supabase. Files go into the account's folder (`feed-….jpg/mp4/mov`) and into
  `event_media` at position 100; replacing or removing one deletes the old file, a refused event
  removes the uploads again. Migration `20261022010000_feed_media` adds each media item's position
  to `event_cards` (same columns, grants unchanged). New packages `expo-video` and
  `expo-file-system`: iOS/Android need a new development build; the web uses a plain `<video>`, so
  the web bundle didn't grow.
- Decided myself (overrule if you like): videos start muted with no sound button yet; 60 s / 10 MB
  limits; the feed item replaces the cover in Entdecke rather than being a second page.
- Checks: typecheck, lint, 137 unit tests (8 new), 64 database tests (1 new), web export, smoke
  test 14/14 (the edit flow now adds the promo clip as a feed video, checks Entdecke has the video,
  then removes it). Screenshot of the edit form looked at.
- Not tested: playing a video on a phone and against the live Supabase project (unreachable from
  the cloud shell); Playwright's Chromium can't decode H.264, so only the video element was checked.
- Next: address search with coordinates, weekly numbers for organizers, or a sound button for feed
  videos.
- Owner: nothing new. After merging, try adding a short video to one of your events on hyveup.de
  and look at Entdecke.

## 2026-10-21 (growth run, Wednesday 04:17)

- The 01:57 run had finished (log entry, last commit 02:08), so this run worked freely; it stayed in
  `marketing/` and `docs/` (no app code changed).
- Chose the pitch deck (roadmap 8): Phase 1 outreach starts in November, and a first meeting with a
  club or a supporter needs something to show besides the one-pager; the Play feature graphic helps
  nobody before store builds exist.
- 12 German slides as a private claude.ai deck (problem, solution, voucher, offer for organizers,
  market, competitors, status, plan, business model, team, ask), brand violet and Rubik, real app
  screens, speaker notes on every slide. The owner can edit, present and download it as PowerPoint
  or PDF. Slide sources copied to `marketing/pitch/deck/`; `marketing/pitch/README.md` lists the
  slides and what to fill in.
- Market figure: about 104.000 students at LMU and TUM alone (Bayerisches Landesamt für Statistik,
  WS 2025/26); no euro market size and no prices for paid extras (nothing reliable to cite).
- Outreach kit: point 4 now says organizers see their numbers in the app (tonight's product work).
- Decided myself (overrule if you like): one deck for organizers and supporters with one ask card
  each, „Sie“ throughout, no stock photos.
- Checks: slide sizes estimated against the 1920×1080 canvas; numbers traced to their sources.
- Next growth step: Play feature graphic and icon, or the Telegram community kit.
- Owner: fill the placeholders (traction, team, amount) before showing the deck (added to "Needs the
  owner").
- Merge: CI and Vercel green on the head, last "Database migrations" run succeeded, the new migration
  only adds a function (63/63 database tests re-run), but the merge call was refused by the
  session's permission check, so PR #8 stays open for the owner to merge (report sent as ACTION
  NEEDED).

## 2026-10-21 (nightly product run, Wednesday 01:57)

- Checked first: no blockers left. The Supabase token was renewed: the re-run of "Database
  migrations" on `main` succeeded on 20 Oct, so the upload limits are live (ticked in the roadmap).
  PR #7 was merged; this run opens a new "Nightly work".
- Chose "simple numbers for organizers" (roadmap 6): Phase 1 outreach starts in November and the
  outreach kit promises partners numbers; seeing "412× gespeichert, 3 Voucher geholt" in the app is
  the reason a club keeps posting, and it saves the owner counting by hand.
- Company Profil: under "Events" a total ("Ihre Events wurden 642× gespeichert und 1 Voucher
  geholt."), and on each event card a purple line with a heart ("412× gespeichert") and, for events
  with a deal, a ticket ("1 Voucher geholt"). Only on the own profile; the public organizer page
  shows nothing new.
- Backend: `events.stats()` on the mock and on Supabase. New database function `my_event_stats()`
  (migration `20261021010000_event_stats`): counts only, never who, for events the caller created or
  published under their organizer; closed to visitors. If loading fails, the numbers just don't show.
- Decided myself (overrule if you like): saves = likes; all-time numbers (no "this week" yet);
  private people don't get numbers yet (their Profil has no event list).
- Checks: typecheck, lint, 128 unit tests (4 new), 63 database tests (2 new), web export, smoke test
  14/14 (the company demo flow now has a guest claim a Club N! voucher first and checks the club sees
  "1 Voucher geholt"). Screenshot of the Club N! profile looked at.
- Not tested: against the live Supabase project (unreachable from the cloud shell).
- Also fixed: GitHub's "ubuntu-latest" runner moved to Ubuntu 26.04, where Playwright 1.56 can't
  install Chromium, so CI failed before the smoke test. CI now runs on Ubuntu 24.04 (would have hit
  `main` on the next merge too).
- Next: the Feed image/video upload, address search with coordinates, or weekly numbers. Growth: the
  outreach kit can now say partners see their numbers in the app.
- Owner: nothing new. After merging "Nightly work", log in as a company on hyveup.de and look at Profil.

## 2026-10-20 (growth run, Tuesday 04:17)

- The 01:57 run had finished (log entry, last commit 02:08), so this run worked freely; it stayed in
  `marketing/` and `docs/` (no app code changed).
- Chose the first promo video (roadmap 8): yesterday's content plan needs something to post, the
  waitlist page needs traffic before outreach starts in November, and a video of the real app makes
  "we post for you" believable for organizers. It is usable tomorrow, the Play graphic is not.
- `marketing/video/render.py` renders it from the web build's app screens and the event photos (Pillow
  + ffmpeg, Rubik font, brand violet): 3 s hook on a photo, four app scenes (feed, list, voucher,
  organizer page) with one headline each, end card with logo and hyveup.de/willkommen. Three versions
  differ only in the hook: A „Freitag, 22 Uhr. Und du hast noch keinen Plan?“, B „Was geht am
  Wochenende in München?“, C „Stop. Bevor du wieder zuhause bleibst …“. `marketing/video/README.md`
  has the storyboard with cut points, a German caption, the bio link with `utm_source`, and a checklist.
- Decided myself (overrule if you like): 21 s, no music (licensed trending sounds only work when added
  inside TikTok/Instagram), A as the first post, voucher scene says „Gratis-Extras“ rather than
  alcohol; dropped the separate CapCut template, `render.py` is the reusable template.
- Checks: watched frames of all three videos (hook, each scene, end card); text inside the Reels safe
  zone; duration 21 s, 3.4–3.6 MB each.
- Next growth step: Play feature graphic and icon, or the pitch deck draft.
- Owner: check where the event photos from the Figma design come from (stock licence) before posting;
  create the TikTok/Instagram accounts when you want to start (already in "Needs the owner").

## 2026-10-20 (nightly product run, Tuesday 01:57)

- Checked first: the only blocker is still the expired `SUPABASE_ACCESS_TOKEN` (owner, in the
  roadmap); nothing else stops the next merge.
- Chose "edit and delete own events" (roadmap 5): Phase 1 outreach starts in November, and an
  organizer who can't fix a typo, a wrong time or a sold-out deal after posting won't post again.
  It also finishes the open half of "change the cover of an existing event".
- Event page: own events show a pencil instead of "Melden". It opens "Event bearbeiten" (new screen
  `event-edit/[id]`), the same form as Erstelle (moved into `EventForm`), filled with title, text,
  date, times, prices, address, category, deal with its code, and the current cover.
  "Änderungen speichern" goes back to the event; "Event löschen" at the bottom asks once more.
- Backend: `events.update` and `events.remove` on the mock and on Supabase. A changed deal is
  updated in place, so vouchers guests already claimed stay valid and show the new code; a cleared
  deal or a deleted event removes them (and likes). A new cover replaces the old photo and its
  file; deleting removes the uploaded files from storage. No migration: the database rules already
  allowed creators to do this. The form now asks for a code when a deal has a title (the database
  refuses deals without one, which would have failed with a generic error).
- Decided myself (overrule if you like): deleting asks for one extra tap (not a typed word like
  account deletion); edit stays on the event page rather than a list in Profil; when the address
  text is unchanged the map pin stays where it was.
- Checks: typecheck, lint, 124 unit tests (9 new), 61 database tests (2 new, they caught that a
  Supabase "upsert" of the deal would be refused because the code column is hidden, so the app
  updates instead), web export, smoke test 14/14 with a new flow (create with deal → edit title →
  saved → delete → "Event nicht gefunden"; sample events can't be edited). Edit screen screenshot
  looked at.
- Not tested: against the live Supabase project (the cloud shell can't reach supabase.co).
- Next: the Feed image/video upload, address search with coordinates, or simple numbers for
  organizers (saves and vouchers per event).
- Owner: nothing new. The token renewal from yesterday is still open; after the merge, try editing
  one of your own events on hyveup.de.

## 2026-10-19 (growth run, Monday 04:17)

- The 01:57 run had finished (log entry, last commit at 02:04), so this run worked freely; it
  stayed in `marketing/` and `docs/`.
- Chose the 4-week TikTok/Instagram content plan: the outreach kit promises organizers that hyve up
  posts for them, Phase 1 outreach starts in November, and a running account with local followers
  makes that promise believable (and is the main channel for Phase 2's 1,000 waitlist sign-ups).
  The Play feature graphic was smaller but helps nobody before store builds exist.
- `marketing/content/plan.md`: setup for the owner (handle, Creator account, bio, waitlist link
  with `utm_source`), safety rules (photo rights and KUG, no drinking shown, "Werbung" label for
  partner deals, music from the app libraries), five formats with days and times, a 90-minute
  weekly routine, 11 Reels over four weeks from Thu 5 Nov (hooks with alternatives, shot lists,
  scripts, German captions and hashtags), a giveaway with Teilnahmebedingungen, story polls,
  answers for comments/DMs, a weekly numbers table.
- Decided myself (overrule if you like): handle @hyveup.muc; three Reels a week, same Reel on both
  platforms; deals before the app exists are shown as "Code im Story-Highlight"; the plan names no
  specific event dates (roundups are filled each Wednesday; Christmas-market dates checked that week,
  since muenchen.de didn't show 2026 dates in search).
- Checks: document only, no app code changed; weekdays of the calendar checked (5 Nov is a Thursday,
  first Advent 29 Nov).
- Next growth step: CapCut template + first 15–30 s promo video from app screens, or the Play
  feature graphic and icon.
- Owner: create the TikTok and Instagram accounts (handle suggestion in the plan) when you want the
  plan to start; nothing urgent.

## 2026-10-19 (nightly product run, Monday 01:57)

- Checked first: "Nightly work" (PR #5) was merged Sunday morning; the "Database migrations" and CI
  runs on `main` succeeded, so `reports` is live. (The Supabase connector in this session only sees
  another project, "qnav-intel", so I checked through the GitHub Actions runs instead and touched
  nothing there.)
- Chose the cover photo upload (roadmap 5): Phase 0 is "done" only when organizers can post events
  with photos, and on the live backend a new event so far always showed the default workshop photo.
  Before Phase 1 outreach in November, a partner's first event must look like theirs.
- Erstelle: tapping the purple header picks a photo (images only); on "Event erstellen" it is scaled
  to 1600 px and re-encoded as JPEG, then uploaded into the person's own folder in the `event-media`
  bucket before the event is saved. If the upload fails, no event is created and the form says
  "Das Titelbild konnte nicht hochgeladen werden…"; if the event is refused, the photo is removed
  again. Account deletion already empties that folder.
- Database: migration `20261019010000_upload_limits` sets size and type limits on the buckets
  (event media 10 MB, images and videos; avatars and logos 5 MB, images only).
- Decided myself (overrule if you like): 1600 px / JPEG quality 0.8 for covers; the "Feed" image or
  video field is still not uploaded (next step).
- Checks: typecheck, lint, 115 unit tests (10 new), 59 database tests (2 new), web export, smoke
  test 13/13 (the create flow now picks a cover photo and checks it shows on the event page); a
  4000×3000 test image came out as 1600×1200 on the event page (screenshot looked at).
- Not tested: the real upload to Supabase Storage (the cloud shell can't reach supabase.co); try it
  on the nightly preview once Vercel has built it.
- Needs a new development build for iOS/Android (new native module `expo-image-manipulator`).
- Next: the Feed image/video upload, address search with coordinates, or the e-mail per report.
- Owner: nothing urgent. After merging "Nightly work": create one event with a photo on hyveup.de.

## 2026-10-18 (growth run, Sunday 04:17)

- The 01:57 run had finished (log entry and last commit at 02:10), so this run could work freely;
  it stayed in `marketing/` and `docs/` anyway.
- Chose two things the owner can use right away. (1) The outreach kit still said "in der
  Startphase" and linked hyve-up.vercel.app, while the decision (free until at least the end of 2027)
  and the landing page with its waitlist are live since Saturday; Phase 1 outreach starts in
  November, so the kit had to be ready to send. (2) The store listing: the next Growth item, and
  needed for TestFlight and the Play closed test in Phase 0.
- Outreach kit: e-mails, Instagram DM and one-pager (PDF re-rendered) now say "Gründungspartner:
  kostenlos bis mindestens Ende 2027", link https://hyveup.de/willkommen#veranstalter and carry
  the phone number (already public in the Impressum). README updated; optional idea for the owner:
  a hallo@hyveup.de forwarding instead of the Gmail address.
- Store listing (`marketing/store/listing.md`): name "hyve up: Events in München", subtitle
  "Partys, Deals & Events heute", promotional text, 100-byte keyword list, one German description
  for both stores, Play short description, categories (Unterhaltung / Lifestyle), URLs, what to
  answer in App Privacy / Data safety (no tracking; the city from location at sign-up), age rating
  (expect 16+ or 18+ because of alcohol deals and user content), Apple review notes. Screenshots:
  5 per store (feed, list, event, voucher, organizer) with German captions on violet, as JPEG,
  rebuilt from the web build with `capture.py` + `compose.py`; `check_listing.py` checks the limits.
- Decided myself (overrule if you like): the app name with "Events in München" for search, the
  five screens and captions, categories Unterhaltung + Lifestyle.
- Checks: documents, scripts and images only, no app code changed; limits checked by the script;
  all screenshots looked at and their sizes verified.
- Gaps: no map screenshot (tiles blocked here), sample events still show January 2025 dates.
- Next growth step: Play feature graphic and icon (store listing step 2), or the 4-week TikTok/
  Instagram content plan.
- Owner: sign up once on https://hyveup.de/willkommen to see the confirmation e-mail arrive; then
  the outreach kit can go out (start with the first 10 in `marketing/outreach/organizers.md`).

## 2026-10-18 (nightly product run, Sunday 01:57)

- After the merge of "Nightly work" on Saturday evening: checked the live project. The `waitlist`
  migration is applied (4 migrations), the Edge Function `waitlist` is active, and the "Supabase
  functions", "Database migrations" and CI runs on `main` all succeeded.
- Chose "Melden" on event and organizer pages (roadmap 7): the first unchecked item that needs
  neither the owner nor the live preview, and a store requirement (Apple 1.2, Google Play UGC
  policy) plus the DSA reporting channel the Nutzungsbedingungen already promise. Organizers start
  posting in Phase 1, so this must exist before the TestFlight and Play tests.
- Event page: a flag next to link and share; organizer profile: a flag top right (not on your own
  event or profile). The sheet asks for a reason (six choices), optional details, and has "Event für
  mich ausblenden" / "<Name> blockieren" ticked by default; "Meldung senden" stays off until a
  reason is picked. Thank-you screen, then back to the map. Signed-out people (direct links) get
  "Per E-Mail melden" with a prefilled e-mail to the contact address.
- Database: migration `20261018010000_reports`, table `reports` closed to the app, written only by
  `report_content()` (signed in only; checks that the event or organizer exists; one open report
  per person and target, a repeat updates it; 20 new reports a day). Reports stay when the reporter
  deletes their account, without the link to them.
- Device: hidden events and blocked organizers are saved in the app state (persist version 3) and
  removed from map, feed, filter and organizer lists; a hidden event's or blocked organizer's page
  says so with "Wieder anzeigen" / "Blockierung aufheben". They survive logout and are cleared with
  account deletion.
- Also: shared event links now use https://hyveup.de/event/… instead of hyveup.app (not ours).
  Datenschutz sections 4 and 10 and Nutzungsbedingungen section 7 describe the in-app reporting;
  new checklist item in `marketing/legal/README.md` (how long reports are kept: "[sechs Monate]").
- Decided myself (overrule if you like): reporting needs an account (signed-out people use
  e-mail); hiding/blocking is on by default and lives on the device for now; limit 20 reports a day.
- Checks: typecheck, lint, 105 unit tests (11 new), 57 database tests (7 new), web export, smoke
  test 13/13 (new flow: signed-out e-mail option, button off without a reason, report and hide,
  undo, report and block the organizer, undo); screenshots of the sheet, thank-you and blocked
  screens looked at.
- Next: e-mail to the owner for each new report (roadmap 7), then the address search with
  coordinates or cover image upload (roadmap 5).
- Owner: nothing urgent. Reports land in the Supabase table `reports` once "Nightly work" is merged;
  see "Needs the owner".

## 2026-10-17 (end-of-week sprint, Saturday 20:40)

- Chose the landing page, step 2 ("make it real"): the biggest open growth item, flagged by the
  growth run as sprint-sized (database + app code), and the place the outreach kit and future
  posts point to. Without a working waitlist every visitor is lost; with it, Phase 2's "1,000 on
  the waitlist" can start counting. Nothing above it in the roadmap could be finished without the
  live preview or the owner.
- Database (migration `20261017200000_waitlist`): table `waitlist`, closed to visitors and
  signed-in people; three functions only the Edge Function may call: request (add/update, decides
  whether to send), confirm, unsubscribe (deletes the row). Limits: 1 e-mail per address per
  10 minutes and 3 in total, 100 waitlist e-mails a day overall (Brevo free plan: 300/day shared
  with sign-up codes); unconfirmed entries are deleted after 30 days.
- Edge Function `waitlist` (`supabase/functions/waitlist/`): validates input, origin and a
  honeypot, sends the double opt-in e-mail from noreply@hyveup.de through Brevo (SMTP on port
  465, since Supabase blocks 587; optional `BREVO_API_KEY` for the HTTP API). "du" for guests,
  "Sie" for organizers. Same answer whether an address is new or already on the list. The links
  open the landing page, which posts the token, so mail scanners can't confirm or unsubscribe.
  New workflow "Supabase functions" deploys it and sets its secrets from the existing `SMTP_*`
  GitHub secrets on merge to `main`; no new secret needed.
- Landing page served at `/willkommen` (`public/willkommen/`, built by `marketing/landing/build.py`):
  the real form with a sending state and German answers, confirm/unsubscribe pages, Rubik
  self-hosted (Google Fonts would send visitors' IP addresses to Google), legal links on
  hyveup.de, founding partners "bis mindestens Ende 2027" in the offer box and FAQ. `noindex` stays.
- Datenschutz: new section 7 "Warteliste" (consent, double opt-in, deletion); later sections
  renumbered.
- Decided myself (overrule if you like): the limits above; unsubscribing deletes the entry instead
  of keeping a blocklist; confirmed entries are deleted at the latest six months after launch.
- Checks: typecheck, lint, 94 unit tests (10 new for the function), 50 database tests (9 new),
  web export, smoke test 12/12 (new flow: form without consent is blocked, join, confirm link,
  unsubscribe asks first; no requests to other sites, no sideways scroll at 414 px); function
  type-checked with Deno and its e-mail path tried against a local SMTP server; screenshots at
  1280 px light and 390 px dark looked at. Vercel build of the nightly preview: success (the
  preview itself can't be opened from the cloud shell).
- Not tested: the real e-mail from Supabase through Brevo (only possible after the merge).
- Next for the 01:57 run: "Melden" on event and organizer pages (store requirement), or the
  address search with coordinates.
- Owner: merge "Nightly work" so the table, function and page go live, then sign up once on
  https://hyveup.de/willkommen with your own address to check the e-mail arrives.

## 2026-10-17 (nightly product run, Saturday, started late at 14:58)

- The 01:57 run only started at 14:58, after the weekly limit had reset at 12:00, so it spent the
  new week's budget: kept to one focused item instead of the usual bigger Saturday item.
- Chose date and time pickers in Erstelle (roadmap 5, first item without the owner; the first
  unchecked items above it need the live preview, which the cloud shell can't reach). Organizers
  start creating events in Phase 1 (November), and typing "29.01.2025" and "18:00 Uhr - 22:00 Uhr"
  by hand was the weakest part of the form: wrong formats, past dates and silent default times.
- Datum opens the system calendar (Android dialog, iOS bottom sheet with "Übernehmen", the
  browser's picker on the web, always shown as 29.01.2025); Zeit has a start and an end picker in
  the same box, and picking the start suggests an end three hours later. Before creating, the
  form checks: date set, not in the past, at most two years ahead, start and end set, today's
  start not already over, start ≠ end. Parties past midnight work: 22:00–01:00 shows "Endet am
  nächsten Tag um 01:00 Uhr." Decided myself (overrule if you like): end suggestion +3 h, 5-minute
  steps, two years ahead as the limit.
- New dependency `@react-native-community/datetimepicker` 9.1.0 (included in Expo Go; config
  plugin added to `app.json`), so the next iOS/Android development build picks it up. Logic in
  `src/lib/schedule.ts` with 6 unit tests.
- Checks: typecheck, lint, 84 unit tests, 41 database tests, web export, smoke test 11/11 (the
  create flow now first checks the "Bitte wähle ein Datum." message, then picks a date three days
  ahead at 22:00 and expects "22:00 - 01:00 Uhr" on the new event); screenshot looked at.
- Next: "Melden" on event and organizer pages (store requirement), or the address search with
  coordinates (new events still land at a random spot near the centre).
- Owner: nothing needed. Design question for later added to "Needs the owner" (the Zeit field).

## 2026-10-16 (daytime session with the owner, Friday 17:10)

- Owner's answers to tonight's report: the launch promise "zum Sommersemester 2027" is OK; the free
  listing length doesn't matter to him, traction and first users come first, and the runs should
  make calls like that themselves. Decided: founding partners free until at least the end of 2027.
  New section "Decide, don't wait" in `docs/STRATEGY.md`; roadmap, outreach and landing READMEs
  updated. Still to do: the wording in the e-mails, one-pager and landing page.
- Domain: first "no paid domain", then, after weighing it with the owner, **hyveup.de** at INWX
  (5,97 €/year): authenticated sender for the sign-up codes, credible address for outreach.
  The owner bought it at 18:56. Connected the same evening: hyveup.de and www (308 → apex) on the
  Vercel project `hyve-up`; at INWX the apex A record now points to 76.76.21.21 and www is a CNAME
  to cname.vercel-dns.com (Vercel: "configured", HTTPS works, the app loads on https://hyveup.de).
  Brevo: domain added (manual setup, no branded subdomain), brevo-code TXT, two DKIM CNAMEs and
  DMARC (p=none) entered at INWX, all four verified, domain authenticated; new verified sender
  "hyve up <noreply@hyveup.de>" (Brevo marks it DKIM + DMARC compliant; the Gmail sender was
  flagged "Freemail domain is not recommended"). The owner then set the GitHub secret
  `SMTP_SENDER_EMAIL` to noreply@hyveup.de (sessions may not write secrets), and the session ran
  "Supabase auth settings" #5 on `main` (19:32, success, sender and templates answered 200).
  Next check: a real sign-up on the preview, to see the code arrive from noreply@hyveup.de.
- New later growth item from the owner: a Telegram community (roadmap section 8, strategy channels).
- Database secrets: done. The owner added `SUPABASE_PROJECT_ID` and `SUPABASE_DB_PASSWORD` and ran
  "Database migrations" on `main` (18:19, success). Live database now: `initial_schema`,
  `delete_account`, `hide_voucher_codes`. Checked read-only: the four functions exist, nobody can
  read `deals.code` directly, deal titles stay public, only signed-in people can delete their
  account. Future migrations apply automatically on merge into `main`; `docs/SUPABASE_SETUP.md`,
  `docs/STRATEGY.md` and the roadmap say so.

## 2026-10-16 (growth run, Friday)

- No 01:57 product run tonight (its scheduled task is still switched off), so this run stayed in
  `marketing/` and `docs/`.
- Chose the landing page, step 1: the next Growth item, and the page organizers from the outreach
  kit and future TikTok posts can be pointed to. Split in two: tonight the page; next the real
  waitlist (database, double opt-in, Datenschutz section) and hosting.
- `marketing/landing/`: `page.html` (German; "du" for guests, "Sie" for organizers): hero "Was geht
  heute in München?" with two app screenshots and an example Friday evening, three steps, deals,
  "Für Veranstalter" with the outreach offer, waitlist form (guest/organizer, e-mail, consent), FAQ,
  legal links; brand violet and Rubik, light and dark, checked at 1280 px and 390 px (no sideways
  scroll). `build.py` writes `index.html` (standalone, `noindex`) and a single-file copy. Private
  preview: https://claude.ai/artifact/5sdcR9BVPGRfhUibA9tUKG. The form saves and sends nothing.
- Checks: documents and a static page only, no app code changed.
- Next growth step: landing page step 2 (waitlist table + double opt-in + `/willkommen` on Vercel);
  it touches app code and the database, so it fits the end-of-week sprint or a product run.
- Owner: look at the preview; decide on the launch promise ("zum Sommersemester 2027") and a domain.
  Still open: how long listing stays free for founding partners.

## 2026-10-15 (growth run, Thursday)

- No 01:57 product run tonight: its scheduled task is switched off since 14.10. 18:16 (its last
  run, 14.10. 01:57, stopped at the usage limit), and the end-of-week sprint now runs Saturday
  20:40. This run stayed in `marketing/` and `docs/`.
- Chose the outreach kit, step 2: the list of 30 München organizers. It finishes the kit, so the
  owner can start Phase 1 outreach right away (Phase 1 starts in November).
- `marketing/outreach/organizers.md`: 30 organizers in four groups (10 clubs and live venues,
  7 bars with events, 6 student groups, 7 workshop studios), each with priority A/B/C, area,
  public website, a current event, a deal idea and a status column; a suggested first 10 with the
  reason; gaps; sources. 12 rows have an event checked in public listings on 15.10. (regioactive,
  eventfinder, in-muenchen, TUM pages); the other 18 say "Programm prüfen", because venue sites and
  Instagram can't be opened from the cloud workspace. Blitz left out (closed for good in August).
- Outreach README updated (both steps done); roadmap item ticked.
- Checks: documents only, no app code changed.
- Next growth step: landing page (German) for guests and organizers.
- Owner: still open from yesterday: decide how long listing stays free for founding partners,
  then start with the first 10 on the list.

## 2026-10-14 (growth run, Wednesday)

- No 01:57 product entry and no product commit tonight (the last commit is the owner's at 01:12),
  so app code was free; this run stayed in `marketing/` and `docs/` anyway.
- Chose the organizer outreach kit, step 1 (next Growth item, the core of Phase 1 which starts in
  November, and something the owner can use right away). Split in two: tonight the offer, the
  pitch and the e-mails; next growth run the list of 30 organizers.
- `marketing/outreach/`: `one-pager.pdf` (A4, German, "Sie": headline, four offer cards, three
  steps, why hyve up, timing, contact; app screenshots from the web build; source `one-pager.html`,
  re-render with `python3 marketing/outreach/render.py`), `emails.md` (club, bar, student group,
  follow-up, Instagram DM, each with one personal sentence to fill in), `README.md` (the offer,
  what we deliberately don't promise, how to send within § 7 UWG, decisions for the owner).
- Honest about the product: there's no organizer dashboard yet, so the kit says the numbers
  (saves, claimed vouchers) come from us; new roadmap item 6 for showing them in the app.
- Checks: web export and smoke test 11/11 (used for the screenshots); no app code changed.
- Next growth step: the list of 30 München organizers with public contact pages.
- Owner: decide how long listing stays free for founding partners before the first send.

## 2026-10-14 (owner session, Wednesday 01:10)

- Impressum complete: the owner sent the phone number, now +49 1521 0689361 in the `company` block
  of `src/content/legal.ts` (shown on Impressum under "Kontakt"). Roadmap blocker ticked; legal
  checklist item ticked. What remains for the legal texts is the review before launch (DPAs with
  Vercel and Supabase, a lawyer's check), now its own roadmap item; `noindex` stays until then.
- Live database re-checked (read-only): still only `20261010150000_initial_schema`, so the GitHub
  secrets `SUPABASE_PROJECT_ID` and `SUPABASE_DB_PASSWORD` are still the blocker.
- Checks: typecheck, lint, 78 unit tests, web export (number present in the bundle), smoke test 11/11.

## 2026-10-13 (daytime product run, Tuesday 08:15, owner request)

- Chose "accept the terms at sign-up" (roadmap 7): small, needs nothing from the owner, and without
  it the Nutzungsbedingungen aren't part of the contract with anyone who signs up (§ 305 Abs. 2 BGB),
  so it has to be in before the first real sign-ups in November.
- Sign-up: under "Weiter" on the step that creates the account (Anmeldedaten for users, Zugangsdaten
  for companies with "Sie"): "Mit der Registrierung akzeptierst du unsere Nutzungsbedingungen. Wie
  wir deine Daten verarbeiten, steht in der Datenschutzerklärung.", both linked to the info pages;
  coming back keeps what was typed. Small muted text like the login footer, no redesign.
- The account records which terms version was accepted: `terms_version` ('2026-10', from
  `termsVersion` in `src/content/legal.ts`) goes with the sign-up data and stays on the Supabase
  auth user (its `created_at` is the time). No migration needed. Datenschutz section 3 mentions it.
- Checks: typecheck, lint, 78 unit tests (sign-up data test extended), 41 database tests, web export,
  smoke test 11/11 (user sign-up opens the terms from the new line and comes back; company sign-up
  checks the "Sie" line); screenshots of both steps looked at.
- Next: date and time pickers in Erstelle (roadmap 5), "Melden" on events and organizers
  (roadmap 7, needed for the store review), or the live walk-through once a real sign-up works.
- Owner merged "Nightly work" (#3) at 08:18, including this change; `nightly` caught up with `main`.
- **Found afterwards:** the "Database migrations" workflow skipped (green, but "secrets not set"),
  as it did after #1. The live database (checked read-only with the Supabase connector) has only
  `20261010150000_initial_schema`: account deletion and the voucher-code lock aren't live, and the
  nightly preview can't load signed-in people's likes and vouchers (`my_vouchers()` is missing).
  Production still runs on the mock, so visitors aren't affected. Not applied by hand (STRATEGY).
  `docs/SUPABASE_SETUP.md` corrected (it called the secrets optional).
- Owner: add the GitHub secrets `SUPABASE_PROJECT_ID` and `SUPABASE_DB_PASSWORD`, then run
  "Database migrations" once (Actions → Run workflow). When the terms change, bump `termsVersion`.

## 2026-10-13 (owner session, Tuesday 08:10)

- Impressum details from the owner, filled into the `company` block of `src/content/legal.ts`:
  Assylbek Bugybay, Apianstraße 7, 85774 Unterföhring (not München: the old `[PLZ] München`
  placeholder was wrong), e-mail asylbekbug@gmail.com. Shown on Impressum, Datenschutz and
  Nutzungsbedingungen. **Only the phone number is still missing**; roadmap and
  `marketing/legal/README.md` updated.
- Report template: every Blockers row "Waiting on you" must also be a "Needs you" item (the
  13 Oct report listed "First real sign-up on the preview" only in the table).
- Checks: typecheck, lint, 78 unit tests, 41 database tests, web export, smoke test 11/11.
- An extra daytime product run was started right after this entry (owner request).

## 2026-10-13 (growth run, Tuesday)

- Chose the next two Growth items, both small: legal links reachable without an account (a launch
  requirement: Impressum and Datenschutz must be one tap away, and the store listings need a
  public privacy URL), then competitor notes, which the organizer outreach kit (next) builds on.
  The 01:57 run had finished (voucher codes), so app code was safe to touch.
- Login screen: small footer "Impressum · Datenschutz · Nutzungsbedingungen" under "Registrieren!",
  in the muted hint style (no redesign). The info pages opened from a direct link now go back into
  the app instead of nowhere, so https://hyve-up.vercel.app/info/datenschutz works as the privacy URL.
- `marketing/competitors.md`: Rausgegangen (closest: free listing with same-day check, ticketing,
  giveaways, paid placements, in München), Fever (own shows, €18.50–45 in München), Eventbrite,
  Resident Advisor, Meetup, Instagram; where hyve up differs (map of tonight, deals that prove
  guests came, 18–30) as four German pitch lines; risks; what to check later. Fees of Fever, RA and
  Meetup are marked unverified (their pages couldn't be read from the cloud workspace).
- Checks: typecheck, lint, 78 unit tests, 41 database tests, web export, smoke test 11/11 (new flow:
  legal pages from the login screen and by direct link).
- Next growth step: organizer outreach kit (one-pager, three e-mail templates, 30 München
  organizers), split over two runs. Phase 1 starts in November.
- Owner: nothing new.

## 2026-10-13 (nightly, Tuesday)

- Chose "voucher code only after Voucher sichern" (roadmap 6): the owner decided it hours earlier,
  it is what lets organizers count guests who came through hyve up (the core of the organizer
  offer for Phase 1), and it needs nothing from the owner. Before, every visitor could read every
  code on the event page and straight from the database.
- Event page: the deal card says "Tippe hier und sichere dir den Code" instead of the code; the
  voucher sheet shows a locked box "Code nach dem Sichern" until the voucher is claimed, then the
  code (tap to copy). After a restart the claimed code is still there. Built from the existing deal
  styles, no new design.
- Supabase (new migration `20261013010000_hide_voucher_codes.sql`): `deals.code` is no longer
  readable by visitors or signed-in people; `deal_code()` (security definer) returns it only to the
  event's creator and to people who claimed it. `event_cards` leaves `code` out for everyone else,
  `claim_voucher()` uses it, and the new `my_vouchers()` replaces the old `voucher_claims → deals(code)`
  read in the app.
- Mock backend behaves the same (code only after claiming or for the event's own organizer, e.g. the
  Club N! demo login); the store's start-up sample data has the codes stripped.
- Nutzungsbedingungen section 5: "Den Code zeigen wir dir, sobald du den Deal gesichert hast."
- Checks: typecheck, lint, 78 unit tests (2 new), 41 database tests (1 new, others extended: no code
  for visitors or other people, direct `select code` denied, `my_vouchers()`), web export, smoke test
  10/10 (the voucher flow now checks the code is absent before claiming and shown after).
- Not applied to the live database by hand: the GitHub Action applies the migration when "Nightly
  work" is merged into `main`. Until then, on the nightly preview (live project) the code still comes
  with the event data and signed-in people's likes and vouchers don't load at start (the app asks
  for `my_vouchers()`, which isn't there yet). Nobody has a live account yet; merging fixes both.
- Next: accept the terms at sign-up (roadmap 7, small and legally needed), date and time pickers in
  Erstelle (roadmap 5), or the live walk-through once a real sign-up works.
- Owner: merge "Nightly work" when you're happy, so the migration reaches the live database.

## 2026-10-13 (owner session, 01:00)

- Owner decisions: companies may publish before verification (only the check waits; the terms
  reserve switching to "only after verification" with 15 days' notice); the voucher code is shown
  only after "Voucher sichern" (new item in roadmap 6, needs a migration); hyve up is run by the
  owner as a private person for now (Impressum without legal form/register; store accounts as an
  individual).
- Terms section 2 and the Brevo entry in the Datenschutz (Sendinblue SAS, current Paris address)
  updated; Brevo was set up on 2026-10-12, the live database had no sign-ups yet.
- "Nightly work" merged into `main` after this entry, so account deletion reaches the live database.
  The next run starts a fresh "Nightly work" pull request.
- Owner still to do: Impressum details (address, phone, contact e-mail), store accounts, a first real
  sign-up on the preview to prove the e-mail codes arrive.

## 2026-10-12 (growth run, Monday)

- Chose the Nutzungsbedingungen draft: next Growth item and a Phase 0 launch requirement (no public
  web launch, store review or organizer onboarding without terms); the Datenschutz page already
  referred to terms that didn't exist. The 01:57 run had finished (account deletion), so the terms
  can point to "Konto löschen" in the app.
- `src/content/legal.ts`: German terms in 12 short sections: hyve up only lists (the contract for an
  event or deal is between guest and organizer), account rules and minimum age 16, forbidden content,
  organizer duties (true data, final prices, image rights, Jugendschutz for alcohol deals: beer/wine
  16+, spirits 18+), licence to feature events in weekly social posts (organizers can object), deals,
  how events are ranked (date and time; P2B), reporting and moderation with reasons and objection
  (DSA Art. 11–17), termination, availability, liability, 15 days' notice of changes, final clauses.
- Profil has a third item "Nutzungsbedingungen" (same list style as Datenschutz/Impressum).
- `marketing/legal/README.md`: what each section is for, three owner decisions, the lawyer check, and
  two app gaps found: accepting the terms at sign-up (§ 305 BGB) and a "Melden" button (App Store
  guideline 1.2 / Google Play for user content). Both added to roadmap 7.
- Checks: typecheck, lint, 76 unit tests (1 new), 40 database tests, web export, smoke test 10/10
  (now also opens the terms from Profil).
- Next growth steps: Impressum/Datenschutz links on the login screen, competitor notes, then the
  organizer outreach kit (Phase 1 starts in November).
- Owner: decide whether unverified companies may publish (also a placeholder in the terms); a lawyer
  should check all three legal texts before launch.

## 2026-10-12 (nightly, Monday)

- Chose account deletion (roadmap 4): the stores reject apps without it, so it gates TestFlight and
  Play testing in Phase 0, and it needs nothing from the owner. The first open item ("walk every
  flow against the live project") is still blocked by the e-mail sender (no sign-up codes yet).
- Profil now has "Konto löschen" (users and companies). The screen explains what is deleted ("du" /
  "Sie") and only enables "Konto endgültig löschen" once LÖSCHEN is typed; afterwards the app is
  signed out and back on the login screen, and the account's events disappear from the map.
- Supabase: `delete_my_account()` in a new migration (only for signed-in people, deletes the caller's
  auth user; the foreign keys remove profile, organizer, events, likes and vouchers). Uploaded files
  are removed first through the Storage API, because Supabase blocks deleting storage objects with
  SQL; so no Edge Function is needed. Checked read-only on the live project: the function owner may
  delete auth users, and storage has the delete-protection trigger.
- Mock backend does the same on the device; the Datenschutz text now points to the in-app deletion.
- Checks: typecheck, lint, 75 unit tests (6 new), 40 database tests (1 new; the deletion test now
  goes through the function), web export, smoke test 10/10 (new flow: create an event, delete the
  account, the event is gone and the app stays signed out).
- Not applied to the live database by hand: the GitHub Action applies the migration when "Nightly
  work" is merged into `main`. Until then, "Konto löschen" on the nightly preview shows an error.
- Next: date and time pickers in Erstelle (roadmap 5), or the live walk-through once e-mail works.
- Owner: nothing new. Merging "Nightly work" applies the migration; the e-mail sender (Brevo) is still
  what blocks real sign-ups.

## 2026-10-11 (evening, with the owner)

- Reports: all owner e-mails are now English with a fixed layout (`docs/REPORT_TEMPLATE.md`); the
  three scheduled runs were updated to use it.
- Impressum: the `company` block now works for a not-yet-founded company (private founder; legal
  form, register and VAT ID are left out until they exist). Waiting for the owner's details.
- Supabase: project `hyve-up` created in Frankfurt through the Supabase connector, schema migration
  applied (recorded as version 20261010150000), sample data loaded, security advisor clean. Checked
  with SQL as a signed-in user (rolled back): 9 events, map area query, profile from the sign-up
  trigger, voucher claim, likes counter.
- `scripts/vercel-build.sh`: preview deployments (nightly) use the project; production stays on
  sample data until the e-mail templates are set. The Vercel connector couldn't write project
  settings (403 for the team scope), hence the defaults in the build script.
- Owner: paste the two e-mail templates (`docs/SUPABASE_SETUP.md`), then try sign-up on the preview
  with your own e-mail; send the Impressum details.

## 2026-10-11 (growth run, Sunday)

- Chose the Impressum and Datenschutz drafts: first item in Growth and a Phase 0 "done when" item; no
  public web launch, store listing or organizer outreach can happen without them.
- `src/content/legal.ts`: German Impressum (§ 5 DDG, § 18 MStV, organizer content, no ODR link since
  the EU platform closed in July 2025) and Datenschutzerklärung written for what the app really does:
  Vercel hosting, Supabase in Frankfurt, sign-up data, code e-mails, likes and vouchers, location used
  only on the device to find the city, maps (OpenFreeMap / Apple / Google), local storage, rights,
  BayLDA. Company details are placeholders in one `company` block. The info page now shows headings.
- `marketing/legal/README.md`: what the owner fills in, what to check (DPAs, e-mail provider), which
  sections to add before PostHog/Sentry/push/social sign-in, and where the links must appear.
- Checks: typecheck, lint, 69 unit tests (2 new), 39 database tests, web export, smoke test 9/9.
- Next growth steps: Nutzungsbedingungen draft, then competitor notes and the organizer outreach kit.
- Owner: send the company details (or fill them in); a lawyer should check the texts before launch.

## 2026-10-11 (nightly, Sunday)

- Chose the Supabase implementation of the data layer: it is the Phase 0 bottleneck ("real accounts
  and events") and the last code step before the owner's Supabase project can go live.
- `src/api/supabase.ts`: the whole backend contract on Supabase (events and the map through
  `event_cards` / `events_in_view`, e-mail sign-in, sign-up and password reset with 6-digit codes,
  profile and organizer editing, likes, vouchers, creating events). German error messages for wrong
  passwords, expired codes, taken e-mails, no connection. Google/Apple sign-in and photo uploads say
  "kommt bald" / use the default photo for now.
- Switched on only when `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are set; it
  loads as its own 286 kB web chunk, so the first bundle stays at 1.5 MB and the mock is unchanged.
  The filter sheet's price chart and dates now come from the loaded events, not the sample file.
- `.github/workflows/db-migrate.yml` + `supabase/config.toml`: applies migrations on merge to `main`
  (skips with a notice until the secrets exist).
- `docs/SUPABASE_SETUP.md`: the owner's dashboard steps (about 15 minutes).
- Checks: typecheck, lint, 67 unit tests (14 new, with a fake Supabase client), 39 database tests,
  web export, smoke test 9/9 (mock). Not yet run against a live Supabase project (none exists).
- Next: once the project exists, walk every flow on the nightly preview against it; otherwise
  account deletion (roadmap 4) or the date/time pickers in Erstelle (roadmap 5).
- Owner: create the Supabase project and follow `docs/SUPABASE_SETUP.md`; the app switches over by
  itself once the two Vercel variables are set.

## 2026-10-10 (afternoon)

- Supabase database schema: `supabase/migrations/20261010150000_initial_schema.sql` (profiles from a
  sign-up trigger, organizers, events with PostGIS, media, deals, vouchers, likes, storage buckets,
  map and "near me" functions). Row-level security and column grants: people only change their own
  data; editorial flags, likes counts and the verification status can't be written from the app.
- `supabase/seed.sql` is generated from `src/data/events.ts`; a unit test keeps them in sync.
- 39 database tests (`npm run test:db`, about 15 s, no Docker): PGlite + PostGIS with a small Supabase
  stand-in. They found and fixed two bugs before any real database saw the SQL: the sign-up trigger
  would have failed on every sign-up (an ambiguous `username` reference), and people couldn't delete
  their own uploads.
- Docs: `docs/STRATEGY.md` (goal, phases, channels, guardrails for the nightly runs), growth section
  in the roadmap; the web version is hidden from search engines until Impressum/Datenschutz exist.
- Checks: typecheck, lint, 53 unit tests, 39 database tests, web export, smoke test.
- Next: Supabase implementation of `src/api` (off until the env vars are set), then the GitHub Action
  that applies migrations.
- Owner: create the Supabase project (Frankfurt) when you can; two new product questions in the
  roadmap (publishing before verification, public voucher codes).

## 2026-10-10 (daytime session)

- CI on GitHub Actions (typecheck, lint, unit tests, web build, smoke test) for `main`, `nightly`
  and pull requests.
- Unit tests with jest-expo (now 50 tests): filters, date/price helpers, the store and the mock backend.
- Web: purple splash while loading; first bundle 4.7 MB → 1.5 MB (per-icon imports, lazy MapLibre).
- The app remembers the login, likes, filters and vouchers between starts.
- Data layer: all screens go through `src/api/` (sign-in, sign-up with code, password reset, events,
  organizers, likes, vouchers). Today it runs on an on-device mock; Supabase plugs in behind the same
  contract. Created events now survive reloads, vouchers are claimed through the backend ("Bitte melde
  dich zuerst an." without an account) and stay claimed.
- Checks: typecheck, lint, 50 unit tests, web export, smoke test 9/9 flows.
- Next: Supabase schema (migrations checked locally with PGlite), then the Supabase implementation.
- Owner: nothing new; creating the Supabase project is still the next thing needed from you.

## 2026-10-10 (before the nightly runs)

State of the app when the schedule started:

- All "Finaler Entwurf" screens are built: onboarding, login, user and company sign-up, password
  reset, map with list view and filters, Entdecke feed, Create Event, event page with voucher, user
  profile, Club N! organizer profile.
- Photos are the original 1080 px images from the Figma file.
- Everything runs on mock data (`src/store/app.ts`, `src/data/events.ts`).
- Checks: typecheck, lint, web export and `scripts/smoke.py` (7 flows) pass.
- Next: roadmap section 1 (CI), then persistence, then the Supabase data layer and schema.
