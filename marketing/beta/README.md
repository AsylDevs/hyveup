# Quiet beta kit (Phase 2: Thu 7 Jan – Tue 9 Feb 2027)

Status: 28.11.2026 (end-of-week sprint). Notes for the owner are English; every text that goes out
is German ("du" for guests, "Sie" for organizers, as in the app). Nothing here has been sent or
posted. The runs prepare, the owner sends.

Files:

| File | What |
| --- | --- |
| `README.md` | This plan: what the beta is for, the week-by-week run sheet, what must be ready by 7 Jan, who does what |
| `announcement.md` | Every announcement text: the waitlist e-mail (guests, organizers), Instagram post and Reel script, stories, Telegram, the message partners forward, a Fachschaft newsletter blurb, a WhatsApp text for friends, store "Neu" text, the in-app welcome line |
| `feedback.md` | The 10 feedback calls: recruiting texts, a 20-minute call guide, the notes sheet, how to sum them up, and a 6-question survey |
| `beta-numbers.sql` | Read-only weekly scorecard for the Supabase SQL editor: the beta targets against the real numbers, one row per week |
| `waitlist-export.sql` | Read-only list of confirmed waitlist entries with their unsubscribe link, for the announcement e-mail |

## What the beta is for

The April launch (Mon 12 Apr, summer semester) should start with real users, store reviews, numbers
for organizers and content, not an empty app. The beta is **quiet**: no paid promotion, no press,
no big launch post. It is a real public release in both stores that we tell a small circle about:
the waitlist, partners' channels, our own Instagram/Telegram and friends.

Three questions the beta has to answer by the checkpoint on Fri 5 Feb:

1. **Do people come back?** Of the people who save an event or claim a voucher in week 1, how many
   do it again in week 3 or 4? (Scorecard column `wiederkehrend`.)
2. **Do vouchers bring guests through the door?** Claimed vouchers per partner, and what partners
   say about redeemed codes at the door.
3. **What stops people?** The 10 feedback calls: where they got stuck, what they expected, what
   they used instead (Instagram, Rausgegangen, friends' WhatsApp groups).

## Targets (from `docs/STRATEGY.md`)

| By Fri 5 Feb / Tue 9 Feb | Target | Where to read it |
| --- | --- | --- |
| Organizers live | 20 | `beta-numbers.sql` → `veranstalter_aktiv`, Verwaltung → Unternehmen |
| Events per month | 80+ | `beta-numbers.sql` → `events` (per week, so ~20/week) |
| Installs | 300 | Play Console + App Store Connect (the database only sees accounts: `konten_neu`) |
| Vouchers claimed | 50 | `beta-numbers.sql` → `voucher` (sum of the weeks) |
| Feedback calls | 10 | `feedback.md` notes sheet |

Rule of thumb for reading the numbers: about half of the installs make an account, so 300 installs
≈ 150 new accounts. If after week 2 fewer than 40 accounts exist, the channel mix is wrong, not the
app: push partners' channels and Fachschaften harder before changing features.

## What must be ready before Thu 7 Jan

Owner (the runs can't do these):

- [ ] Play production access (apply Fri 11 Dec, 14 days after 12 testers opted in) and the Play
      release on **Production** with the store listing from `marketing/store/`.
- [ ] Apple Developer Program paid (Mon 14 Dec), iOS build through TestFlight and App Review. Apple
      review takes 1–3 days; submit by Mon 4 Jan at the latest. If iOS isn't approved by 7 Jan,
      start anyway with Android + hyveup.de and announce iOS a week later (texts below have both
      versions).
- [ ] The two store links (Play and App Store) sent to the runs, so they can fill them into the
      texts and the landing page.
- [ ] hyveup.de mailbox working (Wed 2 Dec), because the beta e-mail replies and the feedback calls
      run through it.
- [ ] Decide who sends the waitlist e-mail (see "Sending the waitlist e-mail" below).

Runs (product and growth, in the normal nights; added to `docs/ROADMAP.md`):

- [ ] (prepared 2026-12-26: only the links in `marketing/landing/stores.json` are missing) Landing page `/willkommen`: from 7 Jan the hero says "Jetzt in der Beta" with the two store
      badges instead of the waitlist form for guests; organizers keep the form (or the link to
      hyveup.de/veranstalter).
- [ ] A way to send the beta e-mail to the confirmed waitlist with each person's own unsubscribe
      link (see below), tested on the test database.
- [ ] Profil → "Feedback senden" (exists: a mailto with app version and device) goes to the
      hyveup.de mailbox once it exists, not to Gmail.
- [x] Store screenshots re-shot with real partner events (`marketing/store/`, step 3). (2026-12-26)
- [ ] Beta Reel rendered (script in `announcement.md`) and queued for Mon 11 Jan 18:00.

## Sending the waitlist e-mail

The waitlist consent says: "Dann schreiben wir dir zum Start von hyve up in München und zur Beta,
sonst nichts." So the list gets **exactly two e-mails**: the beta announcement on Mon 11 Jan and
the launch on Mon 12 Apr. Every e-mail must carry the person's own unsubscribe link
(`https://hyveup.de/willkommen?abmelden=<token>`), which deletes the entry with one click (the page
already does this). Entries are deleted at the latest six months after the app's start (Datenschutz
section 7), so plan the clean-up for October 2027.

Two ways, decided: **way A** unless the list is over 300 people.

- **A. By the runs (default):** a small Edge Function or GitHub Action that sends the e-mail through
  Brevo's transactional API (the same account and sender as the double opt-in mails), one e-mail
  per person with their link, at most 100 a day on the free plan. Sent only when the owner says
  "send beta mail". With 100 a day, a list of 250 takes three days (Mon–Wed), which is fine for a
  quiet beta. **Built (28.11.2026):** GitHub → Actions → "Beta mail" → Run workflow, mode
  `preview` (counts and both e-mails as a download), `test` (to the two owner addresses), then
  `send` with the store links and "send beta mail" typed in; start `send` again the next day for
  the rest. The database remembers who got it (`waitlist.beta_mail_sent_at`), so a second start
  never sends twice.
- **B. By the owner in Brevo:** export with `waitlist-export.sql` (CSV with the `abmelden_link`
  column), import into a Brevo contact list, send as a campaign with `{{ contact.ABMELDEN_LINK }}`
  in the footer. Free plan: 300 e-mails a day. Needs the owner to accept Brevo's marketing terms
  (the runs may not), and Brevo adds its own unsubscribe link, so the e-mail has two; harmless.

## Run sheet

Times are Europe/Berlin. "Owner" = Asyl (and Nisa where noted); "runs" = the scheduled tasks.

### Before: Mon 4 – Wed 6 Jan

| Day | Who | What |
| --- | --- | --- |
| Mon 4 Jan | Owner | iOS submitted to App Review (if not earlier). Partners told by e-mail: "Ab Donnerstag ist hyve up in den Stores" (text: `announcement.md` §6a) |
| Tue 5 Jan | Runs | Re-check every date in the January texts and the Reel; fill in the store links |
| Wed 6 Jan | Owner | Install from both stores on two phones, sign up, save an event, claim a voucher. Anything broken → stop and tell the runs, the beta moves by a day, not the quality |

### Week 1: Thu 7 – Sun 10 Jan · "soft open"

| Day | Who | What |
| --- | --- | --- |
| Thu 7 Jan | Owner | Apps public. No announcement yet. Send the friends text (§7) to 20–30 people you know personally |
| Thu 7 Jan | Runs | The Thursday roundup Reel as usual, ending on "Jetzt in der Beta" instead of the waitlist |
| Fri 8 – Sun 10 Jan | Owner | Watch the first reviews and crash reports; reply to every e-mail within a day |
| Sun 10 Jan | Runs | Scorecard week 1 in the report (installs from the owner's store consoles if sent) |

### Week 2: Mon 11 – Sun 17 Jan · "tell the circle"

| Day | Who | What |
| --- | --- | --- |
| Mon 11 Jan | Owner | Waitlist e-mail goes out (way A or B). Instagram post + Reel at 18:00, Telegram post |
| Mon 11 Jan | Owner | Partner message (§6b) with their post text, so they can share it on their own channels this week |
| Tue 12 Jan | Owner | Fachschaft blurb (§8) to the student groups who answered round 3/4, for their next newsletter |
| Wed 13 – Fri 15 Jan | Owner | Feedback calls 1–4 (recruit with `feedback.md` §1) |
| Thu 14 Jan | Runs | Roundup Reel, partner events first |
| Sun 17 Jan | Runs | Scorecard week 2; first summary of the calls |

### Week 3: Mon 18 – Sun 24 Jan · "learn"

| Day | Who | What |
| --- | --- | --- |
| Mon 18 Jan | Owner + runs | Read the scorecard and the call notes together; pick **one** fix for the product runs |
| Tue 19 – Fri 22 Jan | Owner | Calls 5–8; ask partners how many hyve up codes they saw at the door |
| Thu 21 Jan | Runs | Roundup Reel; a Deal-Drop for the partner with the best deal |
| Sun 24 Jan | Runs | Scorecard week 3 |

### Week 4: Mon 25 – Sun 31 Jan · "ask for reviews"

| Day | Who | What |
| --- | --- | --- |
| Mon 25 Jan | Owner | Calls 9–10. Ask happy users personally for a store review (text: `feedback.md` §5); never offer anything for a review (both stores forbid it) |
| Thu 28 Jan | Runs | Roundup Reel; Fasching teaser |
| Sun 31 Jan | Runs | Scorecard week 4 |

### Week 5: Mon 1 – Tue 9 Feb · exams start, Fasching

| Day | Who | What |
| --- | --- | --- |
| Mon 1 Feb | Runs | Fasching roundup (4–9 Feb) prepared in the content plan |
| Fri 5 Feb | Owner + runs | **Checkpoint.** Targets vs. scorecard, the call summary, a list of what to fix before April. Decide: launch plan as is, or move features |
| 8 – 9 Feb | Runs | Fasching posts (Rosenmontag 8 Feb, Faschingsdienstag 9 Feb) |

## Decided by the sprint (overrule if you like)

- **No incentive for feedback calls.** 15–20 minutes, asked personally, "you help shape the app"
  is enough for students in a beta; a gift card would cost money and attract the wrong people. If
  fewer than 6 people say yes by 22 Jan, the owner can decide on a small thank-you.
- **No store-review campaign.** Reviews only from people the owner has talked to and who liked the
  app; asked by hand, never in exchange for anything.
- **The waitlist gets two e-mails, not a newsletter** (beta and launch), because that is all the
  consent covers. Everything else goes through Instagram and Telegram.
- **No launch event in January.** Exams start 8 Feb, Fasching takes the first week of February;
  a beta party would compete with the partners' own events. A launch party belongs to April.
- **The calls are not recorded.** Notes only, without names (first name + faculty), so nothing new
  needs to go into the Datenschutz text.
