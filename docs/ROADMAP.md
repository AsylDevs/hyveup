# hyve up roadmap

Work top to bottom. Each nightly run picks the first unchecked item it can finish without the owner,
splits big items into smaller steps when needed, and ticks what it finished (`[x]`, with the date).
Things only the owner can do are listed at the end.

## 1. Safety net

- [x] GitHub Actions CI on every push and pull request: install, typecheck, lint, web export, smoke test
      (`.github/workflows/ci.yml`; Playwright with Chromium on the runner). (2026-10-10)
- [x] Unit tests with `jest-expo` for the pure logic (filters, date and price helpers, store actions),
      run in CI. (2026-10-10)

- [x] Web: show the purple splash (logo on #620CF6) while the bundle loads instead of a white page,
      and split the bundle (entry 4.7 MB → 1.5 MB: per-icon Lucide imports, MapLibre loaded lazily).
      (2026-10-10)

## 2. Keep data between app starts

- [x] Persist the session, likes, filters and created events (Zustand `persist` with AsyncStorage,
      which is `localStorage` on the web). Logout forgets personal data. (2026-10-10) The real session
      token moves to `expo-secure-store` together with the Supabase client.

## 3. Backend foundation (Supabase, EU Frankfurt)

The app must keep working on mock data until the owner connects a Supabase project.

- [x] Data layer: every read and write goes through `src/api/` (auth, events, organizers, likes,
      deals). `src/api/mock.ts` implements it on the device (saved in AsyncStorage) with the sample
      data; screens show loading states and the backend's error messages. Vouchers are now claimed
      through the backend and stay claimed. (2026-10-10)
- [x] Database schema as SQL migrations in `supabase/migrations/`: `profiles` (user or company,
      created by a sign-up trigger), `organizers` (contact data, `verification_status`), `events`
      (PostGIS location, category, start/end, prices with `min_price`), `event_media`, `deals`,
      `voucher_claims` (`claim_voucher()`), `likes` (`likes_count`). Row-level security plus
      column grants, so people only change their own data and never editorial flags or the
      verification; storage buckets with per-account folders; `supabase/seed.sql` generated from
      `src/data/events.ts`. Checked with 39 database tests on PGlite + PostGIS (`npm run test:db`,
      also in CI). (2026-10-10)
- [x] Supabase implementation of the data layer (`src/api/supabase.ts`) with `@supabase/supabase-js`,
      switched on when `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are set and
      loaded lazily (own 286 kB web chunk). Reads through `event_cards` and `events_in_view`;
      `bundled:<name>` media map to the photos in `assets/`; e-mail/password sign-in, sign-up and
      password reset with 6-digit codes, profile editing, likes, vouchers, creating events. Unit tests
      with a fake client; not yet run against a live project. Setup steps: `docs/SUPABASE_SETUP.md`.
      (2026-10-11)
- [x] First run against the live project (2026-11-26: Production switched by the owner on 18 Nov; daily live check green): walk every flow on the nightly preview and fix what differs
      from the mock (the cloud shell can't reach supabase.co; checked so far with SQL as a signed-in
      user: event list, map area, own profile from the sign-up trigger, voucher claim, likes count).
      Then switch Production over (waits on the owner's Supabase DPA, see "Needs the owner").
  - [x] Automatic live check (2026-10-30): workflow "Live check" (daily 05:23 UTC, on pushes that
        touch `supabase/`, `src/api/` or the check, and by hand) builds the web app with the live
        keys and runs `scripts/live_check.py`, which changes no data: events readable, voucher
        codes, waitlist, reports, claims, likes and hidden lists closed to visitors, no e-mail
        addresses in profiles, every migration's database functions present, both Edge Functions
        answering, and map, feed, event page, organizer profile and a wrong-password login working
        in Chromium against Supabase. First run on `nightly`: 18/18 passed. Results are annotations
        (`gh api repos/AsylDevs/hyveup/check-runs/<job id>/annotations`).
  - [x] Signed-in flows on the live project (2026-10-31), no new secret needed: with the existing
        `SUPABASE_ACCESS_TOKEN` the check reads the project's secret key from the Management API
        (masked) and walks the app with two throwaway accounts (`scripts/live_account.py`). Person:
        sign-up with the code (the app's request is answered with the Admin API's `generate_link`,
        so no e-mail goes out), like, voucher + "Gespeichert & Voucher", Erstelle with a cover
        photo, edit, delete, bio/city and profile picture, password reset with the code and login
        with the new password, Konto löschen. Company: sign-up (organizer "pending"), phone, logo,
        event with a deal and the numbers on Profil, Konto löschen. After each step the database
        and storage are checked; both accounts and their files are always removed, leftovers
        (`live-check-…@hyveup.de` older than 30 min) swept. 30/30 passed on `nightly` (run
        41155363485). "Melden" is left out on purpose: reports are kept and each one is e-mailed
        to the owner. Runs daily once on `main`.
- [x] Map and "near me" queries as database functions: `events_in_view` (visible map area) and
      `events_near` (radius, nearest first), both with the category, date and price filters.
      (2026-10-10) The app starts using them with the Supabase implementation above.
- [x] GitHub Action that applies the migrations to the Supabase project on merge to `main`
      (`.github/workflows/db-migrate.yml`: `supabase link` + `db push`, CLI 2.120.0, also startable by
      hand; skips with a notice until the owner's secrets exist). (2026-10-11)

## 4. Accounts on Supabase

- [x] Sign-up with e-mail and password plus the 6-digit e-mail code (Bestätigungscode); login and logout.
      (2026-10-31: walked on the live project by the live check; the real e-mail delivery itself
      is covered by the owner's test sign-up on /willkommen and the Brevo sender.)
  - [x] The code step survives leaving the app (2026-12-16). The address waiting for its code was
        only in memory: if the phone reloaded the page (or closed the app) while someone fetched the
        code from their mail app, every correct code was "ungültig oder abgelaufen", "Code erneut
        senden" failed without a word, and a login ended at "Bitte bestätige zuerst deine E-Mail-
        Adresse mit dem Code." with no field for it. Now the address is kept on the device until
        confirmed (at most 24 hours); a start within an hour opens the code step again; a login with
        an unconfirmed address sends a new code and opens the code step. The step shows the address
        (typos get noticed), mentions the spam folder, says "Sie" to companies, and says whether a
        new code was sent. The code field now has its label for screen readers. The live check's "Live
        numbers" add details filled in, codes sent and sign-ups finished (7 days). Datenschutz
        section 10 says so. No migration. `src/lib/pendingSignUp.ts`, 5 unit tests, smoke flow.
  - [x] Fewer people lost at "Persönliche Daten": in the week to 16 Dec, 3 started a sign-up and 1 got
        past the details. All four fields are required (Vorname, Nachname, Nutzername, Geburtstag).
        Check what the app really needs; keep the Figma fields but let people leave out what it doesn't
        need, and say why a birthday is asked. Small numbers: look at the split again first.
        (2026-12-20) Same four fields; Nachname and Nutzername say "(optional)". The birthday is checked
        (real date, at least 16; under 16 is told why and can't continue, which the terms and Datenschutz
        already promised) and a line says nobody else sees it. Datenschutz section 3 updated (Stand
        20. Dezember 2026). The split couldn't be re-checked: the Supabase connector in the runs sees
        another project. `src/lib/birthday.ts`, 5 unit tests, smoke steps.
  - [x] The step before has the same weakness, with a smaller effect: a reload on "Anmeldedaten" /
        "Zugangsdaten" loses the names typed one step earlier, so the account is made without them.
        Send people back to the details when they are missing. (2026-12-20, smoke step)
  - [x] The minimum age is checked in the app only; `handle_new_user` stores any birthday. If it
        matters, refuse under-16 birthdays in the database too (new migration + db test).
        (2026-12-21) Migration `20261221010000_minimum_age`: a trigger on `profiles` refuses a new or
        changed birthday under 16 (sign-up and profile update); profiles saved before keep theirs,
        missing or unreadable birthdays stay allowed. The app turns Supabase's "Database error saving
        new user" into "Das hat nicht geklappt. Bitte prüf deinen Geburtstag: hyve up ist erst ab 16
        Jahren."; the mock refuses the same. 1 database test, 1 mock test, 2 error-mapping checks.
- [x] Password reset with the e-mail code (Passwort vergessen?, Code eingeben, Neues Passwort erstellen).
      (2026-10-31, live check)
- [x] Company sign-up creates an organization with status "pending" (the "Vielen Dank" screen); only
      verified organizations get the purple check. (2026-10-31, live check: organizer row
      "pending" with name and phone; the check is `organizer_verified` in `event_cards`.)
- [x] Profile editing saved to the database, avatar and logo upload. (2026-10-31) Steps:
  - [x] Profile picture and logo (2026-10-24): "Profil bearbeiten" has the picture at the top
        (tap it or "Profilbild ändern" / "Logo ändern", "Entfernen"); it is cropped square, scaled
        to 512 px JPEG and saved right away into the `avatars` (people) or `logos` (companies)
        bucket, the old file deleted. Profil shows it, or the initials (until now every account
        showed Emma's demo photo); a company's logo shows on its organizer page and event cards.
        No migration (columns, buckets and policies existed; 2 more database tests). Needs a new
        development build for iOS/Android only if `expo-image-picker`'s crop UI is not in it yet
        (it is already used by Erstelle).
  - [x] Check the text fields against the live project (2026-10-31, live check: bio and city for
        a person, phone for a company).
- [x] Account deletion in Profil (required by the App Store and Play Store): "Konto löschen" with a
      typed confirmation (LÖSCHEN). The app removes the account's uploaded files through the Storage
      API (no Edge Function needed: the "Delete own uploads" policy allows it), then calls
      `delete_my_account()` (migration `20261012010000`), which deletes the auth user; the foreign
      keys remove profile, organizer, events, likes and vouchers. Works on the mock too. (2026-10-12)
      On the live project it works once the migration reaches `main` (the GitHub Action applies it).

## 5. Creating events for real

- [x] Date and time pickers in Erstelle, with validation messages. (2026-10-17) Datum opens the
      system calendar (Android dialog, iOS sheet with "Übernehmen", the browser's picker on the
      web), Zeit holds a start and an end picker in the same box; the end is suggested three hours
      after the start. Checks: date set, not in the past, at most two years ahead, start and end
      set, today's start not over, start ≠ end; an end before the start means "ends the next day"
      and the form says so. Needs a new development build for iOS/Android
      (`@react-native-community/datetimepicker`, also in Expo Go).
- [x] Upload the cover image and the feed image or video to storage, in two steps: (2026-10-22)
  - [x] Cover photo (2026-10-19): Erstelle picks an image, scales it to 1600 px on the longest
        side and saves it as JPEG (`expo-image-manipulator`, a few hundred kB instead of several MB),
        uploads it into the account's folder in `event-media` before the event is created, and
        removes it again if the event is refused. Bucket limits (migration `20261019010000`):
        10 MB images/videos for event media, 5 MB images for avatars and logos. Needs a new
        development build for iOS/Android (image manipulator). Live once "Nightly work" is merged.
  - [x] The "Feed" image or video (2026-10-22). Erstelle and "Event bearbeiten" take a picture or a
        video under "Feed" (a cross removes it). Entdecke shows it instead of the cover: pictures
        full screen, videos muted and looping, only on the visible page while the tab is open (cover
        behind it while loading or if the browser can't play it). A feed picture also joins the
        event page's gallery. Pictures are scaled like the cover; videos MP4 or MOV, up to 60 s and
        10 MB (checked before upload). Stored in `event_media` at position 100; migration
        `20261022010000_feed_media` adds the position to `event_cards` (1 database test). Needs a new
        development build for iOS/Android (`expo-video`, `expo-file-system`). Live once "Nightly
        work" is merged. Later: a poster frame for videos.
  - [x] Sound on/off in the feed (2026-11-27): on pages with a video a white speaker icon sits
        under share ("Ton einschalten" / "Ton ausschalten"). Muted by default, like Reels; once
        on, the next videos play with sound until the app is closed (not saved). Web and
        iOS/Android (iOS/Android with the next build); the smoke test toggles it on the web.
- [x] Address search that returns coordinates for the map. (2026-10-23) Typing in "Adresse" (Erstelle
      and "Event bearbeiten") suggests places in and around München from Photon (komoot, OpenStreetMap
      data, no key); picking one fills venue name, address and Stadtteil and moves the mini map to it.
      Typed but not picked: the best match is used, or the form asks to pick one. The address is now
      required. If Photon can't be reached, the sample venues are suggested. No migration. Later: a
      draggable pin to fine-tune the spot, and moving the search behind our own Edge Function if
      Photon's fair-use limit becomes a problem.
- [x] Edit and delete own events (2026-10-20): the pencil on an own event's page (reached from the
      organizer profile or anywhere else) opens "Event bearbeiten", the Erstelle form filled with the
      event, its cover and voucher code; "Änderungen speichern" or "Event löschen" (asks once more).
      Changing the deal keeps vouchers guests already claimed (they see the new code); removing it
      or the event removes them. A new cover replaces the old photo file; deleting removes the
      uploaded files. Only the creator sees the pencil (sample events have none). No migration
      needed: the database already allowed this (now covered by 2 more database tests).

- [x] The event's "Website" is saved and shown (2026-11-26). Erstelle always had the field (Figma),
      but the app dropped what was typed, while the partner onboarding asks organizers for
      their ticket link. Now it is checked ("club-n.de/tickets" becomes https://…, anything that
      isn't an http(s) link gets "Bitte gib einen gültigen Link an …"), saved (`events.website`
      existed), filled in again in Bearbeiten and copies, and shown on the event page as a
      "Website" section with the host name ("eventim.de") that opens the link. Only http(s) links
      are opened; migration `20261126200000_event_website_check` refuses anything else in the
      database too (2 database tests). `src/lib/website.ts` (6 unit tests), 2 Supabase tests;
      smoke: a wrong link is refused, the right one shows on the page and in the edit form.
      Decided myself (overrule if you like): the section's place (after Preis) and look, a plain
      underlined link (design check list).
- [x] "Feedback senden" in Profil (2026-11-26), for the Play closed-test testers and the first
      users (Phase 2 wants 10 feedback calls): opens an e-mail to the address in the Impressum,
      subject "Feedback zur hyve up App", "Was ist dir aufgefallen? Was fehlt dir?" ("Sie" for
      companies) and the app version and platform at the bottom. The footer's "Version 1.0" now
      shows the real build ("1.0.0+abc1234", previews "-preview"). `src/lib/feedback.ts` (2 unit
      tests); smoke checks the mail opens. When the hyveup.de mailbox exists, change `company.email`
      in `src/content/legal.ts` (Impressum and feedback follow). Decided myself: the entry's place
      (after Meine Events; design check list).
- [x] Link previews (2026-11-26, step 1 of 2): a shared hyveup.de link showed no picture or text in
      WhatsApp, Instagram or iMessage. `public/index.html` now has Open Graph and Twitter tags
      ("hyve up · Was geht heute in München?", one line, `public/og-image.jpg` 1200×630 cut from
      the Play feature graphic), the same card for every page. Step 2, later: a card per event
      (title, date, photo) through a small Vercel function on `/event/:id`.
  - [x] Step 2, a card per event (2026-11-27): a shared `hyveup.de/event/<id>` link now shows the
        event's own title ("The Party · hyve up"), "Sa, 28. Nov. · 22:00 Uhr · Club N!, Schwabing
        · Deal: Freigetränk · tagline" and its first photo (sample events start with
        "Beispiel-Event"). Only preview bots (WhatsApp, iMessage, Telegram, Instagram/Facebook,
        Slack, Discord, LinkedIn, Teams …, matched by user agent in `vercel.json`) go to the Vercel
        function `api/event-preview.js`; people get the app exactly as before (`?web=1` always
        skips it), so a failure can at worst bring back the generic card. Reads `event_cards`
        with the public key (3 s timeout, cached 10 minutes at Vercel's edge, `noindex`); the
        app's four photos are copied to `/og/` at build time. 19 unit tests (texts, escaping,
        fallbacks, which user agents count as bots); the daily live check runs the same code
        against the live database. Live with the next merge; until then the preview link needs
        the Vercel login, which bots don't have. Owner check after the merge: paste an event link
        into a WhatsApp chat with yourself.
  - [x] Step 3, organizers (2026-11-27): a shared `hyveup.de/organizer/<id>` link (the share
        button on every organizer profile) now shows "Club N! · hyve up", "Nächste Events in
        München: The Party (Sa, 28. Nov.), …" (up to three, from today in München) and the logo,
        else the first event photo; people who post events (`user:<id>`) work too, sample
        organizers start with "Beispiel-Veranstalter". `hyveup.de/veranstalter`, the sign-up
        link in the outreach mails, gets its own card: "hyve up für Veranstalter · Deine Events
        in München, kostenlos" with one line on free listing, deals and the numbers. Same
        function and bot rule as events; the Club N! logo is copied to `/og/` too. 6 unit
        tests, and the live check builds the Club N! card against the live database.
- [x] "In Kalender eintragen" on the event page (2026-11-27): a found event should land in the
      person's calendar, not only in hyve up's saved list. The web version (hyveup.de, testers)
      downloads an .ics file (iPhone Safari offers "Hinzufügen", Android and computers open their
      calendar app), in München time with its own time-zone block, an end after midnight on the
      next day, three hours when there's no end, title, place, tagline and the event's link.
      Android opens Google Calendar's filled-in "new event" page; iOS shares the .ics file
      (Kalender takes it; check on the first iOS build). Hidden once the event is over. Works on
      mock data, nothing leaves the device. `src/lib/calendar.ts` (7 unit tests), smoke test
      downloads and checks the file. Decided myself (overrule if you like): the link's place and
      style (design check list). No migration; phones get it with the next native build.
- [x] Copy an own event as a new one (2026-11-09), for the weekly nights bars and clubs run (Phase 1:
      organizers should post their next weeks in a minute). "Als neues Event kopieren" in Event
      bearbeiten opens the form filled with the event, dated the same weekday one week later (or the
      next such day from today), with a muted line "Kopie von „…“: Bilder, Preise und Deal sind
      übernommen. Prüf Datum und Zeit." Cover, feed item, prices and deal come along unless changed;
      on Supabase the uploaded files are copied in the account's folder, so deleting one event never
      breaks the other. No migration. Live check copies its throwaway event too. Decided myself
      (overrule if you like): the button's place and the one-week default (design check list).
  - [x] "Wöchentlich wiederholen" (2026-11-10): the copy form offers "Nur einmal / 2 / 3 / 4
        Wochen"; with more than one, a line lists the dates ("Erstellt 3 Events: 20.11., 27.11. und
        4.12.") and the button says "3 Events erstellen". Each week becomes its own event (own
        page, saves and voucher claims), media copied for each. If one fails half way, the form
        says how many exist and tapping again creates only the rest, never a week twice. Decided
        myself (overrule if you like): at most four weeks (a month ahead, so a bar doesn't post
        nights it may cancel), below Datum/Zeit; design check list. No migration.
  - [x] The copy button on the company Profil cards (2026-11-11): own events on the company
        Profil show a small round copy button (purple outline, bottom right of the card) that
        opens the copy form directly, so the next weeks are posted from the profile without
        opening the event and Bearbeiten first. Only on events the account created; next to the
        card, not inside it, so screen readers reach both ("„Kellerjazz“ als neues Event
        kopieren"). Smoke test: a new company creates an event, copies it from Profil, finds
        both cards; axe check on that Profil. Decided myself (overrule if you like): the
        button's look and place (design check list). No migration.
- [x] A direct sign-up link for organizers (2026-11-27): https://hyveup.de/veranstalter opens the
      company sign-up at "Kontaktdaten" instead of splash, onboarding, login and "Profil anlegen"
      (signed-in people go to the map). The sign-up steps now know their account type, so a direct
      link or a reload mid-sign-up no longer falls into the user flow or creates a user account.
      Smoke test opens the link in a fresh page and signs up through it. No new screen, no
      migration. Next (growth run): use the link in the organizer mails and the one-pager.

- [x] Events for organizers without an account ("we post your events for you", the offer since
      20 Nov), in steps (all done 2026-12-05):
  - [x] Step 1 (2026-12-01): Verwaltung → "Veranstalter": the team adds an organizer without an
        account (name, optional e-mail and address; verified, since the team has its okay in
        writing) and enters its events with the Erstelle form ("Event eintragen",
        `src/app/verwaltung-event/[id].tsx`). The events appear under the organizer's name with
        the check, on the map, list, feed and its profile; whoever entered one can change, copy
        (the copy stays under the organizer) and delete it. They count in the beta scorecard
        (events, active organizers); other team events still don't. Not in Unternehmen or Partner
        (no account, no Monday mail). Migration `20261201010000_team_organizers`
        (`organizers.team_managed`, `admin_create_organizer()`, `admin_team_organizers()`, two
        event policies: only the team, only under these organizers), 1 database test, 4 unit
        tests, smoke flow, live check. Live with the next merge.
  - [x] Step 2a (2026-12-02): "Angaben ändern" on an organizer's card in Verwaltung →
        Veranstalter: any team member corrects name, e-mail and address (a typo in the name was
        unfixable before); its events, map pins and profile show the new name at once. The name
        stays unique among the team's organizers; sample and company organizers stay closed.
        Migration `20261202010000_team_organizer_update` (`admin_update_organizer()`), database
        test extended, 2 unit tests, smoke flow renames Sing Circle.
  - [x] Step 2b (2026-12-03): every team member changes, copies and deletes the events the team
        entered for its organizers (pencil on the event page, "Kopieren" on the organizer's
        profile), with the voucher code and photos; before, only whoever entered an event could
        fix it. A team member's private events, sample and company events stay with their creator;
        `created_by` stays the first member. Migration `20261203010000_team_shared_events` (team
        policies on events, media and deals; `deal_code()` for the team; `event_cards` gains
        `organizer_team_managed`), 1 database test, 3 unit tests, smoke flow (a second team
        login `team2@hyveup.de` renames Sing Circle's evening).
  - [x] Step 2b' (2026-12-04): the organizer's logo from its card in Verwaltung → Veranstalter
        (tap the circle; "Entfernen" takes it away). Any team member sets or replaces it; its map
        pins, cards and profile show it at once. The file lives in `logos/team/<organizer>/`, not in
        a member's own folder, so another member can replace it and "Konto löschen" on a member's
        account never takes it with it. Migration `20261204010000_team_organizer_logo`
        (`admin_set_organizer_logo()`, three storage policies for the team folder,
        `admin_team_organizers()` returns `logo_url`), database test extended, 1 unit test plus
        mock checks, smoke flow uploads Sing Circle's logo.
  - [x] Team events outlive the member who entered them (2026-12-04, evening): "Konto löschen" on
        a team member's account hands the events for organizers without an account (with photos
        and deal) to the longest-standing other team member instead of deleting them; the app
        leaves their photos in place while it empties the member's folders. When nobody else on
        the team could take them over, "Konto löschen" says so (German message) before anything
        is removed. The member's own events go as before. Migration
        `20261204220000_team_events_outlive_member` (`prepare_account_deletion()`,
        `delete_my_account()` replaced, two internal helpers), 1 database test, 3 unit tests,
        live check lists the new functions. Decided myself (overrule if you like): automatic
        hand-over to the longest-standing member, no extra screen to pick who.
  - [x] Step 2c (2026-12-05): hand an organizer over to its own company account once it signs
        up. Verwaltung → Veranstalter shows "Hat jetzt ein eigenes Unternehmenskonto: <Name>
        (<E-Mail>)" on the card when a company confirmed its sign-up with the organizer's e-mail,
        and "An Konto übergeben" (without a match: "An ein Unternehmenskonto übergeben" with the
        e-mail to type) asks once more, then hands it over: the organizer keeps its id (shared
        links, reports, blocks) and becomes the company's, verified, with the company's own name,
        contact details and logo where it has them (else the team's); the company's events, reports
        and blocks from its sign-up organizer move along and that empty organizer goes; the team's
        events for it become the company's own (photos, deal, vouchers), so the company changes,
        copies and deletes them and the team no longer can. The company may read the photos the
        team uploaded (needed to copy them), and a team member's "Konto löschen" keeps files that
        now belong to someone else's event. Migration `20261205010000_team_organizer_handover`
        (`admin_hand_over_organizer()`, `admin_team_organizers()` names the matching account, one
        storage policy, `prepare_account_deletion()` replaced, internal helper
        `company_account_by_email()`), 1 database test, 2 unit tests, smoke flow (Sing Circle signs
        up through /veranstalter, a team member hands it over, the company edits the event), live
        check lists the new functions. Decided myself (overrule if you like): the team decides
        (nothing happens automatically at sign-up, so a typo in an e-mail never moves events), the
        company's own name wins, the hand-over can't be undone in the app. Left as is: photos the
        team uploaded stay in its folders, so when the company later replaces or deletes them the
        old file stays behind in storage (harmless, a few hundred kB each).
        Same night: the owner e-mail "[hyve up] Neues Unternehmenskonto: …" says "Passt zu „<Name>“
        … „An Konto übergeben“" when the company signed up with the e-mail of an organizer the team
        posts for, so it gets handed over instead of verified as a second, empty profile (migration
        `20261205020000_company_notification_team_match`, 1 unit test, database test extended).

- [x] "Von Website übernehmen" in the team's "Event eintragen" (2026-12-07). With the yeses from
      outreach, the team types every organizer event by hand; most event pages carry title, date,
      times, place and prices as schema.org event data (what Google's event results read). A
      link field above the title fills the form from the page; nothing is saved until "Event
      eintragen", and a line says what to check (no event data: only title and description;
      cancelled; date already over; no time or address). Photos are not taken over (pictures need
      the organizer's sentence C). New Vercel function `api/event-import.js` (logic in
      `api/_event-import.js`): only for team accounts (checked with `admin_team_organizers()`
      before anything is fetched), only public http(s) addresses (private networks refused, also
      after redirects), 6 s, 2 MB, returns only the event fields. The demo (mock) gives one example
      for every link. 14 unit tests, smoke step, live check "event import … team only". No
      migration. Decided myself (overrule if you like): team only (not for companies yet), the
      link field's place on top of the form (design check list).
  - [x] Pages without event data (2026-12-08): yesticket.org, where Bake This (the first yes)
        sells its shows, has no schema.org data. The import now also reads the link preview's
        "<Titel> am 28.01.2027 im <Ort> in München" / "… on the Dec 8, 2026 in …" and the visible
        text: the first written date with a start time (German "28.01.2027, 20:00 - 21:45 Uhr" or
        English "Dec 8, 2026, 8:00pm - 9:45pm"), the place after "|", a street line with postcode
        and town, and prices on their own short lines ("Pre-sales 22.00 EUR" → Vorverkauf).
        Scripts are skipped; a time from another day than the preview's is left out. The line
        under the link then says "Datum, Ort und Preise aus dem Seitentext gelesen. Bitte
        besonders genau prüfen." Comedy/Impro/Theater titles get "Kultur". 5 unit tests from the
        page as yesticket showed it on 8 Dec (the cloud can't load the raw page, so the check on a
        real link happens in Verwaltung).
  - [x] The page's picture as the cover, on request (2026-12-09). Two organizers have said yes
        and both allow their pictures (Sing Circle: "You can use the material we share online"),
        but the team had to save each picture and upload it by hand. The import now also finds
        the page's picture (schema.org `image`, else the link preview's `og:image`) and offers
        "Bild übernehmen" with the line "Nur übernehmen, wenn der Veranstalter uns seine Bilder
        erlaubt hat." Only that tap downloads it (through the same team-only Vercel function,
        same address checks, JPEG/PNG/WebP up to 3 MB); it becomes the cover and is scaled and
        uploaded like a picked photo. Nothing is loaded from the organizer's site before the tap.
        3 unit tests, smoke step (the demo gives a purple picture). No migration. Decided myself
        (overrule if you like): a button rather than taking it automatically, because pictures
        need the organizer's okay; its place under the import line (design check list).
  - [x] Calendar pages (2026-12-13): venues list a month of events on one page (most with
        schema.org data for each). A link to such a page now shows "Auf der Seite stehen N
        kommende Events" with one chip per event ("Sa 19.12. · Titel", date order, past ones and
        repeats left out, at most 30); a tap fills the form with that event (and empties what the
        new one lacks; an imported cover from the previous pick is dropped). The page's own event
        stays first when it is still to come. Also fixed: JSON-LD lists were read backwards, so
        "the first full event wins" took the last one. 4 unit tests, smoke step (demo: a link
        with "programm" gives three events). No migration. Decided myself (overrule if you like):
        chips under the import line (design check list).
  - [x] A whole calendar in one sitting (2026-12-14): after "Event eintragen" from a calendar
        page, the form stays open with the page's next event filled in ("„Titel“ ist eingetragen.
        Jetzt das nächste Event der Seite (danach noch N), oder zurück, wenn du fertig bist."),
        scrolled to the top. Entered events get a "✓" and can't be picked again; cover, feed, deal
        and repeat of the saved one are cleared. After the last one it opens the event as before.
        Smoke step extended. No migration. Decided myself (overrule if you like): stay on the form
        rather than a separate list screen; back is the way out (design check list).
  - [x] Partner events from a list instead of by hand (2026-12-17): `scripts/partner-events/` turns
        dates read on the organizers' websites into an insert-only migration
        (`add_partner_events()`, 2 database tests, 4 unit tests). First 16 events: Substanz and
        Glockenbachwerkstatt. An event without a stated price says "Infos zum Preis auf der Website"
        instead of an empty section (design check list). Bake This and Sing Circle are on hold.
  - [ ] Partner refresh in every growth run: read the partners' programme pages, add new dates (about
        eight upcoming per organizer), report moved or cancelled ones to the owner.
        - 2026-12-20 (growth run): Glockenbachwerkstatt +9 January dates (7–28 Jan: rock, indie,
          reggae/ska, punk, free sessions, a DJ night, an English comedy cabaret), so the map has
          their programme through the quiet-beta start. Substanz: nothing new before 14 Jan
          (Silvester already in; "Porno Karaoke" 30 Dec still left out). No moved or cancelled
          events found. Live after the merge: 25 partner events (some already past).
        - 2026-12-24 (growth run): Substanz +8 January dates (2–22 Jan: 80s party, pub quiz,
          karaoke, indie discos, 2000s night, "alles außer Schlager"), so the map has about ten
          Substanz evenings in the first beta weeks; the weekly Munich Music Quiz and "Porno
          Karaoke" (30 Dec) left out. Their 14 Jan Pub Quiz now has a ticket shop (our text still
          says "bald erhältlich"; the team can edit it in the app). Glockenbachwerkstatt unchanged
          (programme through 28 Jan already in). No moved or cancelled events found.
  - [x] Events without a stated price (2026-12-17): 7 of the 16 partner events showed "Infinity €" on
        their card in the list, and the price filter counted them as free. Now the card shows no price,
        and once the price slider is moved these events are left out (app and database, migration
        `20261217190000`). The team's form may leave the price open and says so; until now an empty
        price, also when editing such an event, was saved as "Gratis". Other forms: empty still means
        free. Decided myself (overrule if you like): hide them in a price filter rather than show
        them with a note (design check list: the new hint line under the prices).
  - [ ] Later, if it helps: the same for companies' Erstelle, and an Instagram post link (Instagram
        pages have no event data; would need the caption).

## 6. Discovery

- [ ] Search and filters run on the server; marker clustering on the map. Steps:
  - [x] Filters on the server (already done with the Supabase data layer, 2026-10-11): category,
        date and price go to `event_cards` / `events_in_view` as query parameters.
  - [x] Marker clustering (2026-11-04): dots that would overlap on screen (closer than 24 px)
        become one purple bubble with the number of events, on the web map and on iOS/Android;
        a tap zooms in until the bubble splits (events at the same address select the first one
        instead); from zoom 17 nothing merges. The bubble gets the white ring when it holds the
        selected event. Pure JS (`src/lib/cluster.ts`, 7 unit tests), no new native library, so
        no new development build. On the demo map two Schwabing events now show as "2".
  - [x] Text search (2026-12-05, step 1 of 2): the filter sheet (opened from the search pill)
        has a "Suche" field on top ("Event, Ort oder Veranstalter"). Every word must appear in the
        event's title, tagline, place, district, address, organizer or category; case, accents
        and "ß" don't matter ("cafe" finds "Café"). It combines with the other filters, the pill
        shows the words („olympiapark“), no results get the usual "Keine Events für diese
        Filter." with "Filter zurücksetzen", and a search is not kept after a restart. Runs on the
        device over the loaded events (map, list, Entdecke), so no migration. `src/lib/filters.ts`
        (3 unit tests), smoke flow. Decided myself (overrule if you like): the field's place in
        the filter sheet rather than typing into the pill itself (design check list).
  - [ ] Step 2, once there are several hundred events: the same search on the server
        (`events_in_view` / `event_cards`).
- [x] Events that are over leave the lists, and the demo never looks old (2026-11-03). Steps:
  - [x] On the device (2026-11-01): the sample events (January 2025 in the design) move together
        so the earliest is today (gaps kept: today, tomorrow, the day after), so the demo on
        hyveup.de and in the store screenshots always shows the coming days. Events whose end has
        passed (the next morning for an end before the start, the end of the day without an end
        time) leave the map, list, feed and filter dates; an organizer's own list keeps them and
        their pages still open by link. Karte's "Heute" and "Demnächst" use the real date instead
        of a fixed 25 Jan 2025. Mock backend only; 7 unit tests (`src/lib/upcoming.ts`).
  - [x] On the server (2026-11-02, migration `20261102010000_upcoming_events`): decided myself
        to keep the sample events and move them instead of hiding them. `move_sample_events()`
        moves the seed events (`created_by is null`) forward together so the earliest is today
        (München), gaps kept, never backwards; it runs once in the migration and every hour
        through pg_cron (job `move-sample-events`, a no-op once current; skipped with a notice if
        pg_cron can't be set up). `event_ends_at()` says when an event is over (same rule as the
        app); `events_in_view` and `events_near` leave ended events out, `event_cards` keeps them
        (event page by link, organizer's own list). Visitors can't call `move_sample_events`.
        3 new database tests (75); the tests now start the samples tomorrow, and the test event's
        date is relative, so nothing breaks as the calendar moves on. Live with the next merge.
  - [x] After that merge (2026-11-03; the migration reached the live database with PR #19 on
        2 Nov, "Database migrations" run 41405553298): the app's list on Supabase (map and feed,
        `src/api/supabase.ts`) skips ended events too (`starts_on >= yesterday` plus `upcoming()`;
        an organizer's own list keeps them; 2 new unit tests). The live check now lists
        `event_ends_at` / `move_sample_events` and checks that the earliest sample event is today
        (yesterday is accepted until 02:00, before the hourly job has run) and that the map
        function returns no past events.
        When the samples are no longer needed: remove them and unschedule the job
        (`select cron.unschedule('move-sample-events')`).
- [x] Sample events labelled as examples on the live site (2026-11-26). Since 18 Nov real people
      sign up on hyveup.de, and the nine demo events (real addresses like Leopoldstraße 50 or the
      Olympiapark, vouchers like "Freigetränk") looked like real nights out. Decided myself
      (overrule if you like): label them instead of hiding them, because there are no partner
      events yet and an empty map would look dead to the closed-test users and to organizers we
      pitch. Every event without a creator (`created_by is null`: the seed, same rule as
      `move_sample_events`) gets a dark "Beispiel" pill on its photo (map card, Heute, Popular,
      Event of the day, organizer lists, the feed) and a soft-purple note on its page: "Beispiel-
      Event. So sieht ein Event auf hyve up aus. Dieses findet nicht statt: Die ersten Münchner
      Veranstalter sind bald dabei." The voucher sheet adds "Beispiel-Deal: … An der Tür gilt
      dieser Code nicht." Claiming still works, so people can try the flow (and the live check
      keeps claiming one). `src/lib/sample.ts` (3 unit tests); smoke test checks the note on a
      sample event and its absence on a posted one. No migration. Design check list: the pill and
      the note. Next, once about 10 partner events are live: delete the samples
      (`delete from events where created_by is null`, then `select cron.unschedule('move-sample-events')`)
      and adjust the live check, which uses the sample "The Party".
  - [x] Real events first (2026-11-26): Entdecke's feed and the list's "Heute" and "Demnächst"
        show posted events before the samples (each in date order; `realFirst`, 1 unit test), so
        the first partners' nights don't hide between the examples. The map, "Popular" and
        "Event of the day" are unchanged (by place / editorial flags). Smoke: a new event is the
        feed's first page.
- [x] Likes saved per user, and a place to find them again (2026-10-29). Likes were already saved
      with the account (`likes` table / mock), but nobody could see what they had saved, and a
      claimed voucher's code was only on the event page. New screen Profil → "Gespeichert &
      Voucher" (`/saved`, people only): "Meine Voucher" as purple cards with event, date, deal and
      the code (tap to copy, tap the card for the event), "Gespeicherte Events" as event cards,
      earliest first; hidden events and blocked organizers are left out; events not in the loaded
      list are fetched, with "Erneut versuchen" if that fails; an empty state points to Entdecke.
      Fixed on the way: on the live database the heart's number counted your own save twice
      (`likes_count` already includes it); the mock now counts like the database. No migration.
      Later: a heart on the event page too (design question), and saving while signed out.
- [x] Voucher claims: one claim per person and deal, shown as claimed afterwards (mock backend). (2026-10-10)
- [x] Show the voucher code only after "Voucher sichern" (owner decision 2026-10-13): the event page
      shows the deal (title, terms) with "Tippe hier und sichere dir den Code"; the sheet shows a
      locked box until the voucher is claimed, then the code (copyable), which stays visible. In the
      database (migration `20261013010000`) `anon` and `authenticated` can no longer read
      `deals.code`; `deal_code()` returns it only to the event's creator and people who claimed it
      (used by `event_cards`, `claim_voucher()` and the new `my_vouchers()`). Same on the mock;
      section 5 of the Nutzungsbedingungen updated. (2026-10-13) Reaches the live database when
      "Nightly work" is merged into `main`.
- [x] Empty, loading and error states on every screen (2026-11-07). Steps:
  - [x] Karte (map card and list) and Entdecke (2026-10-27): "Events werden geladen …", an error
        with "Erneut versuchen" (also after 20 s without an answer), "Gerade sind keine Events
        geplant." with "Event erstellen", and "Keine Events für diese Filter." with "Filter
        zurücksetzen". Events already on screen stay when a reload fails. Fixed on the way: the
        list view crashed with no events, and opening a link or reloading the web page directly
        on a screen never restored the login or loaded the events (only the splash started the
        app). Built from existing styles (no Figma frame; added to the design check list).
  - [x] Event page, organizer profile, "Event bearbeiten", company Profil and "Ausgeblendet &
        blockiert" (2026-10-28): a failed load, or 20 s without an answer, says "Event / Veranstalter
        konnte nicht geladen werden." with "Erneut versuchen" (until now: "nicht gefunden" or an
        endless spinner). Company Profil shows a spinner while its events load and "Ihre Events
        konnten nicht geladen werden." with "Erneut versuchen" instead of "Sie haben noch keine
        Events erstellt."; a name in "Ausgeblendet & blockiert" that can't load no longer reads as
        deleted. The saves/voucher numbers stay hidden when they fail (a bonus; decided).
  - [x] Reloading the events when the app comes back to the foreground after 5 minutes or after a
        failed load, and when the browser is back online (2026-10-28).
  - [x] Offline banner (2026-11-07): while the phone or browser has no connection, a dark pill
        "Keine Internetverbindung" sits under the search bar on every screen (taps go through it);
        what is loaded stays, and back online the events reload. `expo-network`, so it arrives on
        phones with the next native build (the reminders need one anyway); live on the web now.
        Smoke flow switches the browser offline and back. Decided myself: the pill's look (design
        check list).
- [x] Simple numbers for organizers on their own profile: how often each event was saved and how
      many vouchers were claimed (the outreach kit promises these). (2026-10-21) The company Profil
      shows "Ihre Events wurden 642× gespeichert und 1 Voucher geholt." above the events and a
      purple line per card ("412× gespeichert", "1 Voucher geholt" when the event has a deal).
      Database function `my_event_stats()` (migration `20261021010000`, 2 database tests): counts
      only, for events the caller created or published under their organizer. Live once "Nightly
      work" is merged. Private people's events: see below (2026-11-16).
      Until partners have accounts, the owner can still send them by hand.
  - [x] Per week (2026-11-15): under the totals the company Profil says "Letzte 7 Tage:
        3× gespeichert und 1 Voucher geholt." (the voucher part only with a deal), so an organizer
        sees what the last week brought, the question a weekly-night partner asks. Migration
        `20261115010000_event_stats_week` adds `saves_week` / `vouchers_week` to
        `my_event_stats()` (real saves and claims of the last 7 days; the sample events' start
        counts only show in the totals); an app on a database without the columns shows 0. Mock
        likes now carry a time. Decided myself (overrule if you like): a rolling 7 days, the
        totals line only (not on each card), and the line also shows 0 (design check list).
        Live with the next merge. Next: per card, once there is a design for it.
  - [x] Private people's events (2026-11-16): a person who posts an event (a WG party, a student
        group without a company account) had no way back to their events except the map. Profil
        now has "Meine Events" under "Gespeichert & Voucher": their own organizer page with the
        same numbers as a company ("Deine Events wurden 4× gespeichert …", "Letzte 7 Tage: …"),
        the numbers on each card and the copy button for the next week; before the first event it
        says "Du hast noch keine Events erstellt." with "Event erstellen". `my_event_stats()`
        already counted a person's own events, so no migration; works on the mock and Supabase
        (a person without events has no organizer row, so the page builds one from the profile).
        Decided myself (overrule if you like): the menu entry's place and name, and reusing the
        organizer page instead of a new screen (design check list).
  - [x] Views (2026-11-27): the outreach kit promises "views, saved, vouchers claimed", but there
        were no views. An event page now counts once per app start, real events only and never
        the organizer's own view; the company Profil (and "Meine Events") shows "Ihre Events wurden
        120× aufgerufen, 12× gespeichert und 3 Voucher geholt.", the same for the last 7 days, and
        "40× aufgerufen" (eye icon) on each card. Migration `20261127190000_event_views`: one
        number per event and day in `event_views` (no user id, IP or device id; closed to everyone
        but the service role), `record_event_view()` for visitors and signed-in people (unknown
        events ignored, at most 5000 a day per event), `views` / `views_week` in
        `my_event_stats()`. 2 database tests, 3 unit tests, smoke checks the organizer's own view
        isn't counted; Datenschutz section on likes says so. Live with the next merge (until then
        the count fails silently and shows 0). Decided myself (overrule if you like): views first
        in the line, counted per app start (a reload counts again on the web), wording "aufgerufen"
        (design check list).

## 7. Release

- [x] `eas.json` with development, preview and production profiles; version and build numbers.
      (2026-10-23, PR #12: `preview` and `production` exist, build numbers counted by EAS;
      2026-11-07: `development` added, with `expo-dev-client`, internal, Android as APK.)
- [x] Reminders about saved events (2026-11-07), as local notifications (`expo-notifications`;
      the phone schedules them, no push server, no token, nothing sent to us). Decided myself
      (overrule if you like): three hours before the start, never after 21:00 (then 21:00) or
      before 09:00 (then 19:00 the evening before); "Heute: The Party" / "22:00 Uhr · Club N!,
      Schwabing"; tapping opens the event. The permission is asked the first time someone saves
      an event in Entdecke; the reminders follow saves, unsaves, changed times, hiding, blocking
      and logout; at most 50 (iOS keeps 64). Logic in `src/lib/reminders.ts` (5 unit tests);
      Datenschutz section 10 says so. Not on the web. Needs the next native build to try; not
      tested on a phone yet.
- [x] No unfinished Google/Apple buttons on the real backend (2026-11-17; the 14 Dec deadline says
      "work or are hidden"). On Supabase they only said "Die Anmeldung mit Google kommt bald", which
      Play testers would meet and Apple's review rejects (guideline 2.1, incomplete features). Now
      the login screen shows them only when `EXPO_PUBLIC_AUTH_PROVIDERS` lists them (e.g.
      `google,apple`, set at build time once the OAuth setup works), and on iOS Google only together
      with Sign in with Apple (guideline 4.8). The mock (hyveup.de demo, smoke test) keeps both, as in
      Figma. `src/lib/socialLogin.ts`, 4 unit tests; the live check fails if the live login shows
      them. Next, once the owner has the OAuth client IDs ("Needs the owner"): the real sign-in.
- [x] Look around without an account (2026-11-18). Until now the app opened on the login screen
      and nothing could be seen without signing up; Apple rejects apps that ask for an account
      before showing content that doesn't need one (guideline 5.1.1(v)), and first-time visitors
      from Instagram or a partner's post bounce at a sign-up wall. The login screen now has
      "Ohne Konto umsehen" under "Neu hier? Registrieren!": map, list, feed, event and organizer
      pages, filters and "Melden" (by e-mail) work as a guest, and the next start opens the map.
      Saving in the feed and "Voucher sichern" open the login with a line saying why ("Melde dich
      an, um dir den Voucher zu sichern.") and return to the same place after logging in ("Zurück
      ohne Anmeldung" goes back without); Erstelle and Profil show a short prompt with "Anmelden"
      and "Registrieren" (Profil with the legal links). Login, sign-up and logout end the guest
      mode. Signed out, Profil used to show the demo "Emma". `src/lib/guest.ts` (2 unit tests),
      1 store test, smoke flow "looking around without an account" and axe on both prompts.
      Decided myself (overrule if you like): the link's wording and place, saving needs an
      account (instead of saving on the device and moving it at login), the prompts' look
      (design check list). Later: keep a guest's saves and move them into the account at sign-up.
  - [x] Keep a guest's saves (2026-11-26). The heart in Entdecke now works without an account:
        the save stays on the device (survives a restart) and moves into the account at login or
        sign-up (`keepGuestSaves` in the store; saving one the account already has is fine, a
        failed one is dropped). The guest Profil says "Du hast 2 Events gemerkt. Melde dich an
        oder registriere dich, damit sie in deinem Konto bleiben." Reminders still need the
        account (no permission prompt for guests). This replaces the 18 Nov decision "saving needs
        an account": a first visitor from a Reel can now collect events before signing up, and
        the sign-up keeps them. Datenschutz section 10 says so. 2 store tests, 2 unit tests; the
        smoke guest flow saves, sees the count, logs in and finds the event in "Gespeichert &
        Voucher"; "Zurück ohne Anmeldung" is now tested in the voucher flow. No migration.
- [ ] Push notifications from the server (an organizer changes or cancels an event, a new event
      from an organizer you follow): needs push tokens, APNs/FCM keys and a server sender, so
      after the Apple Developer account.
- [x] Error reporting (2026-11-26), without Sentry. Decided myself (overrule if you like): our
      own small reporter into Supabase instead of Sentry, because it works today without an
      account for the owner, a new contract or a new processor in the Datenschutz, and the free
      Sentry plan would add a US company for a handful of beta users. A screen that crashes now
      shows "Hier ist etwas schiefgelaufen. … Erneut versuchen" (root `ErrorBoundary`, load-error
      style, design check list) instead of a blank page, and is reported; uncaught script errors
      and rejected promises (web) and the global JS handler (iOS/Android) are reported too. Each
      report: message and stack, the path without query, platform, version "1.0.0+<commit>-<env>"
      (`EXPO_PUBLIC_BUILD` from `scripts/vercel-build.sh`), crashed or not, signed in or not.
      Never who: e-mails, long numbers, tokens and `user:` ids are scrubbed in the app; no user id
      or IP in the table. Network errors and browser-extension noise are skipped; each error once,
      at most 10 per app start. Migration `20261126190000_client_errors` (table closed to everyone
      but the service role; `report_client_error()` for anon and signed-in; at most 200 a day and
      20 per message, kept 14 days; 4 database tests). `src/lib/errorReport.ts` (7 unit tests), 1
      Supabase test. Datenschutz section 5 says so. The mock keeps the last 20 in memory. Live with
      the next merge (until then the call fails silently). Read them in the Supabase SQL editor:
      `select created_at, message, route, platform, app_version, fatal from client_errors order by created_at desc limit 50;`
  - [x] The live check prints the numbers (2026-11-26): before its throwaway accounts exist, the
        signed-in part writes a notice "Live numbers" (people, new people in 7 days, companies,
        companies waiting for verification, real upcoming events, saves and vouchers in 7 days,
        confirmed waitlist, app errors in 24 hours with the top 3 messages). Counts only, never
        fails the check; "?" while a table isn't live. Read it with
        `gh api repos/AsylDevs/hyveup/check-runs/<live job id>/annotations`. The nightly report
        can quote it under Progress.
  - [x] After the merge: add `report_client_error` and `claim_company_notifications` to `FUNCTIONS` in
        `scripts/live_check.py` (with the four other missing ones); a unit test now fails when a migration
        adds a callable function the live check doesn't call. (2026-11-27)
  - [x] The live check's Karte step follows the real-first cards (2026-12-24). The daily check on
        `main` failed on 23 Dec ("app: Karte shows the events"): since that day the map's cards
        start with the real events and the card row renders only its first few, so the sample
        titles it waited for weren't on the page. Production was fine. It now waits for any title
        `event_cards` returns. The failure screenshot couldn't be uploaded either (`app:.png`, a
        colon); names are now like `app-karte-shows-the-events.png`. 2 unit tests; the check on
        `nightly` passes 36/36 against the live project.
  - [ ] Later, with the store builds: Sentry (or the same reporter) for native crashes, which a
        JS handler can't catch. Steps:
    - [x] Step 1 (2026-12-05): notice them with the same reporter. iOS/Android release builds keep
          a small note on the device ("open on screen" / "in the background", last screen,
          version, `src/lib/crashMarker.ts`, 8 unit tests); a start that finds "open on screen"
          sends one fatal report "App unerwartet beendet (beim Start | im Vordergrund, nativ oder
          Speicher)" with that screen, version and how long the session ran at least. Closing
          from the app switcher goes through the background, so it isn't counted; a JS crash
          already reported isn't counted twice; development reloads and the web are left out.
          No new library, no migration (reaches phones with the next build). Datenschutz
          sections 5 and 10 say so (Stand 5. Dezember 2026); a line for the lawyer's check in
          `marketing/legal/README.md`. Decided myself (overrule if you like): device storage
          counted as strictly necessary (§ 25 Abs. 2 Nr. 2 TDDDG), like the login.
    - [ ] Step 2, only if step 1 shows native crashes we can't explain: native stack traces
          (Sentry EU or `expo-updates`' crash info), with a Datenschutz section and a new build.
- [x] "Verwaltung" for the team (2026-11-28, all four steps done 2026-11-29), in steps:
  - [x] Step 1 (2026-11-28): Profil → Verwaltung, only for accounts whose confirmed e-mail is in
        the new table `admins` (seeded: asylbekbug@gmail.com, nisa.cekmeci@gmail.com; more with
        one insert in the SQL editor). Tabs: "Unternehmen" (company accounts, waiting first, with
        contact links, event counts, Verifizieren / Ablehnen / Haken entfernen), "Meldungen" (open
        ones oldest first, red after 24 hours; Entfernt / Bleibt online / Wieder öffnen; the
        answer e-mails to the reporter with the same texts as the report e-mail), "Zahlen" (the
        live check's numbers). Migration `20261128010000_admin` (every `admin_*` function refuses
        everyone else with 42501; 5 database tests), 9 unit tests, smoke flow. The owner e-mails
        about reports and new companies now link to hyveup.de/verwaltung. Mock: `team@hyveup.de`.
  - [x] Step 2 (2026-11-28): take an event down from a report in the app. An open report on an
        event shows "Event löschen" (with a confirmation) instead of "Entfernt": migration
        `20261128100000_admin_remove_event` adds `admin_remove_event()` (deletes the event with
        photos, deal, vouchers, likes and views; every open report on it becomes "Entfernt"; the
        reports keep the event's title in `reports.target_name`) and two storage policies so the
        team can delete the uploaded files through the Storage API. `admin_reports` now says when
        the target is gone; such reports can't be reopened. Organizer reports keep "Entfernt".
        1 database test, 2 unit tests, smoke flow extended, live check knows the function.
  - [x] Step 3 (2026-11-28): the Monday numbers mail per partner, without the SQL editor. New tab
        "Partner" (Letzte Woche / Diese Woche): one card per company account (rejected ones left
        out, busiest first) with events that week, views of its event pages, new saves and vouchers
        with the totals. "E-Mail schreiben" opens the mail of `onboarding.md` §I ("Sie", real
        numbers, "Wir starten gerade …" when nothing was saved; after two weeks without saves and
        vouchers a suggestion instead of the zeros), "Kurztext kopieren" the WhatsApp version, and
        "Per WhatsApp schicken" for German mobile numbers. Migration
        `20261128140000_admin_partner_numbers` (`admin_partner_numbers(weeks_back)`, Monday to
        Sunday in German time; 1 database test), `src/lib/partners.ts` (7 unit tests), smoke flow,
        live check. Decided myself (overrule if you like): views are in the mail (often the only
        number above zero at the start); signed "Ihr hyve up Team" so either of you can send it;
        nothing is sent automatically, the team adds its own sentence in the mail program.
  - [x] Step 4: "Willkommens-Mail" on a company's card in Verwaltung → Unternehmen (2026-11-29): the
        mail of `onboarding.md` §G with the note for the door (§H) below it, as a mailto like the
        Monday mail, shown once the company has an event (not for rejected ones). Migration
        `20261128160000_admin_company_welcome` and `api.admin.welcome()` (2026-11-28); the text in
        `welcomeMail()` (`src/lib/partners.ts`): subject "<Name> ist live auf hyve up", the organizer
        page, the next event (or the latest) with weekday, the verified sentence only when verified,
        the deal paragraph and door note only with a deal, asks for the Instagram handle (none is
        stored), phone from `company.phone`, signed "Ihr hyve up Team". Unit tests and a smoke step.
- [x] The map without WebGL (2026-12-15). The live check's error list had "Failed to initialize
      WebGL (/karte)": some browsers (in-app browsers, older phones, WebGL switched off) can't run
      the map, so Karte stayed an empty grey area with no pins and every visit sent an error report.
      Now the web map catches it and Karte says "Die Karte lässt sich in diesem Browser nicht
      anzeigen. Die Events findest du unten und in der Listenansicht." in muted grey in the middle;
      the cards and the list work as before, the event page's mini map just stays plain, and no
      error report is sent. A failed download of the map code is retried next time instead of
      failing for the whole visit. Smoke step (WebGL switched off). No migration. Decided myself
      (overrule if you like): the note's wording and place (design check list).
- [ ] Product analytics for the beta: "where do people drop off?". Steps:
  - [x] Our own anonymous funnel (2026-11-30), without PostHog. Decided myself (overrule if you
        like), like the error reporter: no account for the owner, no new processor in the
        Datenschutz, no consent banner, because nothing is stored on the device. The app counts
        eight fixed steps, each once per visit: App geöffnet, Einführung abgeschlossen, Event
        angesehen, Event gemerkt, Registrierung begonnen, Registriert, Voucher gesichert, Event
        erstellt. Stored: step, platform, signed in or not, and a random visit id made at each app
        start and kept only in memory. Never who: no user id, IP, device id or event id. The team's
        own accounts and browsers driven by tests (`navigator.webdriver`: smoke test, the daily live
        check on hyveup.de) are not counted. Migration `20261130010000_app_steps` (`track_app_step()`
        for everyone, silent, at most 20,000 rows a day, kept 180 days; `admin_funnel(days)` for the
        team; 1 database test), `src/lib/funnel.ts` + `src/lib/track.ts` (5 unit tests), Verwaltung →
        Zahlen "Wege durch die App" (7 / 30 Tage, share of the opened apps), the live check's "Live
        numbers" add visits and sign-ups started (7 days), Datenschutz section 5 says so (Stand 30.
        November 2026). Live with the next merge (until then the calls fail silently).
  - [x] The sign-up in parts (2026-12-06). The first beta week had 4 visits that started a
        sign-up and 1 that finished, and the funnel couldn't say where the other three stopped.
        Two steps in between: "Daten eingegeben" (personal or company details filled in) and
        "Code angefordert" (e-mail and password accepted, code mail sent). If many reach "Code
        angefordert" but not "Registriert", the code mail is the problem (spam folder, Brevo);
        if they stop before "Daten eingegeben", it's the form. Same rules as before (once per
        visit, anonymous, team not counted). Migration `20261206010000_funnel_signup_steps`
        (database test extended), a unit test keeps the app's list and the database's list the
        same, Datenschutz section 5 lists the two steps (Stand 6. Dezember 2026).
  - [ ] Later, if the steps are not enough: more steps (filter used, shared, map vs. list) or
        PostHog EU with a consent banner.
  - [x] Web visitors never reached the events (2026-12-22). The live numbers (new in the live check:
        web visits, signed-in visits, onboarding, event opened, event saved) for the week to 21 Dec:
        42 visits, all on the web, none signed in; 3 got past the intro and the login screen, 1
        opened an event, 0 saved. Now a first visit on the web skips the two intro slides and the
        login screen and opens the map as a guest (same guest mode as "Ohne Konto umsehen": saves
        stay on the device, vouchers/Erstelle/Profil ask to log in). Logged out or deleted accounts
        still land on the login; the iOS/Android apps keep the Figma flow (intro, then login).
        Decided myself (overrule if you like): web only, and no intro on the web. Note: on the web
        "Einführung abgeschlossen" now counts every first visit, so compare "Event angesehen" and
        "Event gemerkt" with the week before (1 and 0). Smoke step. No migration.
  - [x] The map's first card is a real event (2026-12-23). A first web visit now opens the map,
        but its card row came in database order, so the first card (and the selected pin) was a
        "Beispiel" event dated today: over the holidays there is only one real event before 7 Jan
        (Substanz, Silvester), and it sat behind about ten samples. Now the cards start with the
        real events, soonest first, then the samples as before, and the first card's pin is
        selected from the start. The list view and Entdecke already put real events first. Same
        on iOS/Android (no new build needed: JS only). `mapCards()` in `src/lib/sample.ts` (1 unit
        test), smoke step (fails on the old order). No migration.
  - [x] Visits are people using the app (2026-12-25). In the week to 24 Dec the live check counted
        27 web visits but only 1 "Einführung abgeschlossen", although every first web visit counts
        that step since 22 Dec: most "visits" never reached the app. Two sources: crawlers that run
        the app's script without `navigator.webdriver` (Googlebot, Applebot, Lighthouse, headless
        Chrome, link checkers), and people who only open Impressum / Datenschutz /
        Nutzungsbedingungen, which the landing page links to. Now crawlers that name themselves in
        their user agent are not counted, and "App geöffnet" is counted once the visit shows more
        than the legal pages. Expect fewer visits from here on (a higher share that opens an
        event); compare the re-check below with that in mind. `isBotAgent()` / `countsAsOpen()` in
        `src/lib/funnel.ts`, 3 unit tests. No migration, no Datenschutz change (fewer data, same
        purpose).
  - [x] What a visitor with real events only sees (2026-12-26, found while re-shooting the store
        screens): the list's "Popular" said "Keine beliebten Events für diese Filter." because only
        sample events carry the popular mark; it now fills up to 3 with the most saved events,
        soonest first (`popularEvents()`, 2 unit tests). Long one-word organizer names
        ("Glockenbachwerkstatt") broke mid-word on the organizer page; they now shrink to one line
        (down to 16 px) and hyphenate below that on the web and Android (`fittingFontSize()`, 2
        unit tests). No migration, JS only. Design check list: both.
  - [ ] Re-check after the merge (from ~29 Dec): visits that opened and saved an event. If still
        near zero, look at what the map shows a first visitor (few real events over the holidays).
- [x] Accessibility pass: labels, contrast, larger font sizes, keyboard (2026-11-07). Steps:
  - [x] Labels, roles and contrast (2026-11-05): every main screen and sheet passes axe-core's
        WCAG 2.1 A/AA check (before: 9 kinds of problems on 13 of 14 screens), and the smoke
        test now runs it on 20 screens and sheets, so new screens can't slip back. Decided myself
        (overrule if you like): the muted grey goes from #8A8A8A to #6E6E6E (contrast 3.5:1 →
        5.1:1; added to the design check list). Photos are silent for screen readers except the
        event gallery ("The Party, Bild 1 von 3"); selected/checked states, the tab bar, the price
        slider (values, swipe up/down with VoiceOver/TalkBack) and the login password field
        (password managers) fixed. No new development build needed.
  - [x] Larger font sizes (2026-11-06): all text goes through `@/components/Text` (lint blocks
        React Native's own). Decided myself (overrule if you like): running text grows up to
        200 %, headings from 24 px and text fields up to 150 %, boxes of fixed height (tab bar,
        map card, search bar, date badges, code boxes, "Event of the day") up to 130 %. At
        200 % 13 screens had cut-off or off-screen text (profile name "E…", "Nutzungsbedingungen"
        past the edge, the map card's title cut in half, Erstelle's time past the edge, the deal
        title, stats running out of the card); all fixed. The web simulates the phones' text size,
        and a new smoke flow checks those screens at 200 % on a small phone. Still worth a look on
        a real phone with the next build.
  - [x] Keyboard on the web (2026-11-07): one visible focus ring for every control (purple with
        a white gap, only for keyboard use; date and time fields show it on their box). The
        price slider's thumbs are reachable with Tab and move with the arrows, Page Up/Down and
        Home/End (`src/lib/slider.ts`, 3 unit tests). Back button first in the order on the event
        page and in Erstelle/Bearbeiten; map dots named after their event ("Event anzeigen: The
        Party") and keeping the focus when picked; Entdecke's deal pill no longer an extra stop.
        Sheets already trapped the focus and closed with Escape. New smoke flow: log in, filter,
        slider, Escape, a map dot, the tab bar with the keyboard alone, and a visible focus on
        every stop of 7 screens.
- [x] Accept the terms at sign-up: "Mit der Registrierung akzeptierst du unsere Nutzungsbedingungen.
      Wie wir deine Daten verarbeiten, steht in der Datenschutzerklärung." with both links, under
      "Weiter" on the step that creates the account (Anmeldedaten; "Sie" on the company's
      Zugangsdaten), in the muted style of the login footer. The account records which version of
      the terms was accepted (`terms_version` in the sign-up data, set in `src/content/legal.ts`);
      Datenschutz section 3 says so. (2026-10-13)
- [x] "Melden" on event and organizer pages, and hiding a reported event for that person: Apple
      guideline 1.2 and Google Play require reporting and blocking for apps with user content.
      (2026-10-18) A flag (top right on the event page and on other organizers' profiles) opens a
      sheet: six reasons, optional details, "Event für mich ausblenden" / "<Name> blockieren" (on by
      default). Signed in: saved in the database (`reports`, migration `20261018010000`, only through
      `report_content()`; one open report per person and target, 20 a day; 7 database tests).
      Signed out: a prefilled e-mail. Hidden events and blocked organizers disappear on this device
      (map, feed, filter, organizer lists); their pages say so and offer to undo.
- [x] Reports reach the owner: an e-mail to the owner for each new report, with answer templates
      for the reporter. (2026-10-26) After "Melden" the app calls the new Edge Function
      `report-notify`; it sends asylbekbug@gmail.com one e-mail per new report through Brevo (what,
      reason, details, who reported, links to the event/organizer and the Supabase dashboard;
      "Antworten" goes to the reporter) with three ready German answers as buttons ("Eingang
      bestätigen", "Entfernt", "Nicht entfernt", Art. 16 DSA). Each report is mailed once whoever
      calls the function; a failed e-mail is retried with the next report (migration
      `20261026010000`, `notified_at` + two service-role functions, 2 database tests; 11 unit
      tests). Reports already in the table are mailed with the first new one. Deployed by
      "Supabase functions" on merge; recipient changeable with the function secret `REPORTS_TO`.
      Datenschutz section 4 says so.
  - [x] Daily safety net (2026-11-08): if the app's call is lost (no connection, app closed), the
        report no longer waits for the next one. The daily "Live check" asks `report-notify`, with
        its throwaway person's session, to send whatever is waiting, and fails if anything stays
        unsent. It mails only when something waits (each report once). No migration, no new secret.
- [x] New company accounts reach the owner (2026-11-26). A company that signs up waits as
      "pending" until the owner verifies it, but nothing told the owner (the live numbers show 2
      companies waiting). Now, after a company's sign-up, the app asks `report-notify` to mail
      what's new; the function also sends "[hyve up] Neues Unternehmenskonto: <Name> (wartet auf
      Verifizierung)" with name, contact person, e-mail, phone, address, the three steps to verify
      (Supabase → organizers → verification_status) and a "Willkommen schreiben" button with a
      ready German welcome ("Sie", asks for events and a deal); Antworten goes to the company.
      Each company once (migration `20261126210000_company_notifications`, closed table and
      service-role functions, 2 database tests); failed mails are given back; the live check's
      throwaway companies are never mailed. The daily live check sends what a lost call left
      waiting. Companies already waiting (the 2 today) are mailed on the first call after the
      merge. 3 function tests, 1 Supabase test; Datenschutz section 4 says so. Live once
      "Nightly work" is merged (migration and function deploy on `main`).
- [x] Hidden events and blocks saved with the account, and a list in Profil to undo them.
      (2026-10-25) Table `hidden_content` (migration `20261025010000`, own rows only, at most 1000
      per person, removed with the account; 4 database tests). Hiding or blocking while signed in
      saves it with the account (undone on screen if saving fails); what was hidden signed out, or
      on this device before the update, is added to the account at the next login or start; logout
      clears the lists from the device. Profil → "Ausgeblendet & blockiert" lists blocked organizers
      and hidden events with "Blockierung aufheben" / "Wieder anzeigen". Datenschutz sections 4, 10
      and 12 and Nutzungsbedingungen section 7 updated. Live once "Nightly work" is merged.

## 8. Growth (see `docs/STRATEGY.md`)

Drafts land in `marketing/` (or as private claude.ai pages) for the owner to review; nothing is
posted or sent to third parties by the nightly runs.

- [x] Datenschutz and Impressum drafts in German with clearly marked placeholders for the company
      details, shown on the `info` pages (texts in `src/content/legal.ts`, owner checklist in
      `marketing/legal/README.md`). (2026-10-11)
- [x] Nutzungsbedingungen (AGB) draft: rules for organizers' content and deals, account deletion,
      minimum age; shown as a third `info` page (Profil → Nutzungsbedingungen). Covers the DSA
      (reporting, reasons for removals), the P2B rules for organizers (ranking, 15 days' notice) and
      Jugendschutz for alcohol deals; open decisions in `marketing/legal/README.md`. (2026-10-12)
- [x] Link Impressum and Datenschutz from the login/onboarding screens (small footer links) and later
      the landing page, so they are reachable without an account. Login screen footer "Impressum ·
      Datenschutz · Nutzungsbedingungen"; the info pages also work as direct links (back leads into
      the app), so `/info/datenschutz` can be the privacy URL in the store listings. Onboarding left
      as is (it always ends on the login screen). Landing page still to do. (2026-10-13)
- [x] Competitor notes: Rausgegangen, Fever, Eventbrite, Resident Advisor, Meetup (what they do well,
      where hyve up is different) in `marketing/competitors.md`, with four German pitch lines for the
      outreach kit. Rausgegangen is the closest (free listing, ticketing, giveaways, in München).
      (2026-10-13)
- [x] Organizer outreach kit (`marketing/outreach/`), in two steps: (2026-10-15)
  - [x] The offer (free listing + deal + "we post for you" + numbers sent by hand), a one-page pitch
        (A4 PDF with app screenshots, "Sie"), German e-mail templates (club, bar, student group,
        one follow-up, an Instagram DM), how to send them within § 7 UWG, decisions for the owner.
        (2026-10-14)
  - [x] A list of 30 München organizers (clubs, bars, Fachschaften, ESN, workshop studios) with
        their public contact page and one current event each, as `marketing/outreach/organizers.md`.
        (2026-10-15) Priorities A/B/C, a suggested first 10, a deal idea and a status column per
        row; 12 rows have an event checked in public listings, the rest say "Programm prüfen"
        (venue sites and Instagram can't be opened from the cloud workspace).
- [x] Landing page (German) for guests and organizers (`marketing/landing/`), in two steps: (2026-10-17)
  - [x] The page: hero for guests, three steps, deals, "Für Veranstalter" (the outreach offer),
        waitlist form (guest or organizer, consent checkbox, FAQ), legal links; app screenshots,
        light and dark, phone-ready; private preview page for the owner. The form saves nothing
        yet. (2026-10-16)
  - [x] Make it real (end-of-week sprint 2026-10-17): `waitlist` table closed to visitors
        (migration `20261017200000`, 9 database tests), Edge Function `waitlist` that sends the
        double opt-in e-mail through Brevo ("du" for guests, "Sie" for organizers; limits: 1 mail per
        10 min and 3 per address, 100 a day overall; unconfirmed entries deleted after 30 days;
        10 unit tests), deployed by the new workflow "Supabase functions" on merge to `main`; the
        page served at `/willkommen` (`public/willkommen/`, built by `build.py`) with the real form,
        confirm and unsubscribe links, self-hosted Rubik instead of Google Fonts; Datenschutz
        section 7 "Warteliste"; smoke test flow. Goes live when "Nightly work" is merged.
  - [ ] After the merge: one real sign-up on https://hyveup.de/willkommen to see the e-mail
        arrive from noreply@hyveup.de (owner). Linking the page from the outreach e-mails and the
        one-pager is done (2026-10-18).
- [x] Outreach tracker for the first 30 organizers: a private claude.ai page "hyve up
      Partner-Tracker" (https://claude.ai/artifact/2zUeRuABZBEaVeRCbgGbgU, source
      `marketing/outreach/tracker.html`) with status, dates, channel and notes per organizer,
      "Follow-up fällig" after 6 days, the next Top-10 contact; November events checked for the
      first 10 (`organizers.md`). (2026-10-25)
- [x] Partner onboarding for the first yes: `marketing/outreach/onboarding.md` (reply, Steckbrief,
      written consent for photos and the terms, account setup either way, verification, deal ideas
      with Jugendschutz lines, welcome mail, note for door staff, the Monday numbers mail) and
      `partner-numbers.sql` (read-only weekly numbers per partner for the Supabase SQL editor,
      tried on the test database). (2026-10-26) Next: a weekly digest of these numbers by e-mail to
      the owner, once 3+ partners are live.
- [x] The first 10 outreach e-mails written out in full (`marketing/outreach/first-10.md`): one per
      organizer of the suggested first 10, each with a November event checked in public listings,
      the channel, a deal idea, a "check first" line and a send plan (two a day, Mon 2 – Fri 6 Nov).
      (2026-10-28) Next: once answers come in, the follow-ups (6 days later) and the next 10.
- [x] Round 2 of the outreach e-mails written out in full (`marketing/outreach/next-10.md`): ten
      more organizers (Alte Utting with its ship Christmas market from 27 Nov, Silberfabrik, Link &
      Bikini, Entkorkte Kunst, Jazzbar Vogler, Kongressbar, Palais, Backstage, ISARNOISE, Fachschaft
      MPI TUM), a November event for five of them checked in public listings, "check first" lines
      for the rest, a send plan Mon 9 – Fri 13 Nov next to round 1's follow-ups. (2026-11-02)
      Next: round 3 (Neuraum, Harry Klein, Rote Sonne, more Fachschaften) once the first answers
      show what works.
- [x] Round 3 of the outreach, the last 10 of the list (`marketing/outreach/round-3.md`): mails
      for ArtSpace, STROM, Rote Sonne, Neuraum, Harry Klein and the Fachschaften Medizin LMU and
      BGU TUM; the three bars (Mister B's, Barschwein, Kilian's) as visits with a 30-second opener
      and a "thanks for yesterday" mail. Events checked for Rote Sonne (28.11., 4.12., 11.12.),
      STROM (WesGhost 3.12.), Neuraum (HBz 28.11.), Kilian's karaoke (Tue/Sun); send plan Mon 23 –
      Fri 27 Nov. (2026-11-09)
- [x] A second list of 30 München organizers (HM student council, LMU Fachschaften BWL/Jura,
      Hochschulsport, more workshop studios and bars in Maxvorstadt/Glockenbach), so Phase 1 can
      still reach 12 partners if fewer than 5 of the first 30 say yes by the end of November.
      (2026-11-15) `marketing/outreach/organizers-2.md`: 8 bars (Shamrock, Substanz, Buena Vista/
      Medium Rare, Alter Simpl/Sing Circle …), 7 comedy/culture/community spaces (Vereinsheim,
      Köşk, Glockenbachwerkstatt, Campus Runners …), 6 workshops (Bake This Improv, Montuno salsa,
      three pottery studios …), 9 student groups (StuVe HM, Fachschaft Jura, ESN MESA, tu film,
      TUMChor, ZHS …); 14 with an event checked on a public page, round 4 plan Mon 30 Nov – Fri
      4 Dec with a first line each. Next: an English club template for the English-speaking
      organizers (Bake This, Medium Rare, Montuno, ESN MESA).
- [x] Round 4 of the outreach, list 2's first ten plus four student groups, written out in full
      (`marketing/outreach/round-4.md`), and English templates (venue mail, follow-up, Meetup/
      Instagram message) as sections 6–8 of `emails.md`. (2026-11-16) Four mails in English (The
      Shamrock, whose site is English; Bake This, Medium Rare, ESN MESA), Montuno in German with an
      English line; DMs for Campus Runners and Köşk ("du"); student groups asked about January
      (beta) and April (launch). Bake This 8 Dec re-confirmed on yesticket. Send plan Mon 30 Nov –
      Fri 4 Dec. Next: round 5 (rest of list 2) in the week of 7 Dec if fewer than 8 yes by 4 Dec.
- [x] Restart pack for the hyveup.de mailbox (`marketing/outreach/restart.md`), since outreach
      from Gmail is paused (2026-11-26): new signature, a follow-up text for the five Round-2
      organizers that explains the new address (a new sender can't reply in the Gmail thread),
      the order for the first three sending days (Do 3.12.–Mo 7.12., max. 6 a day, both TUM
      Fachschaften left out), and every dated sentence re-checked: STROM now names Extrabreit
      (5.12.) and Mambo Kurt (12.12.), Rote Sonne and ISARNOISE without a date, ArtSpace moved to
      Zentnerstraße 5. (2026-11-27) Round 4 re-checked for sending 7–9 Dec (2026-11-28, `restart.md`
      §4): new paragraphs for Substanz (next quiz 6 Jan), Bake This (holiday show nearly sold out),
      Sing Circle (hello@singcircle.de from their site) and Köşk; Vereinsheim 14.12., Medium Rare
      15.12. (Am Einlaß 2A) and ambioSonics 14.12./11.1. confirmed; tu film (TUM) left out.
  - [x] The direct sign-up link in the outreach kit (2026-11-27, evening growth run): one line
        with https://hyveup.de/veranstalter before the greeting of every first mail and in the
        Gmail-to-mailbox follow-up, the one-pager's footer names it, and
        `render.py --sender <address>` renders the PDF with the new mailbox address.
- [x] Round 5 of the outreach, the rest of list 2, written out in full
      (`marketing/outreach/round-5.md`, 2026-11-28): mails for UniKult LMU (Uni-Ball 16 Jan,
      ticket sale 16 Dec; U.Kino 3,50 €), fastfood theater (Improcup from 23 Jan), Jazzclub
      Unterfahrt (Sunday jam 5 €), three pottery studios (Munich Clay Collective via its form,
      Studio Babo, Kamishovka), Kulturhaus Milbertshofen (Brettspielabend 18 Dec) and Heppel &
      Ettlich (Open Stage 15 Dec), a DM for the LMU Studiobühne; Maxe Belle Spitz, Kennedy's and
      Hopfendolde as visits. Addresses only from the organizers' own sites. Left out: TUMChor and
      ZHS (TUM), Küchenteufel, Fachschaft BWL. Send plan Thu 10 – Mon 14 Dec, after round 4, once
      the new sender is approved. Next: follow-ups for rounds 4 and 5 from Thu 7 Jan.
- [x] Reply playbook for the outreach answers (`marketing/outreach/replies.md`): 15 ready German
      answers to the likely questions and objections (user numbers, honest; cost later; "already on
      Rausgegangen"; more info; see the app, the demo on hyveup.de; no time; no discounts; the
      code at the door; who is behind it; guest data; call me; no; later; self-service; Instagram),
      a 10-minute call script and a guide for walking in. Linked from `first-10.md` and the kit's
      README. (2026-11-01) Next: after the first week of replies, add what was really asked.
- [ ] App Store and Play Store listing (`marketing/store/`), in three steps:
  - [x] German texts within the limits (name, subtitle, promotional text, keywords, description,
        Play short description; `check_listing.py`), category, URLs, what to answer in Apple's App
        Privacy / Play's Data safety and the age ratings, App Review notes; 5 framed screenshots
        per store (iPhone 1290×2796, Android 1080×1920) rendered from the web build by
        `capture.py` + `compose.py`. (2026-10-18)
  - [x] Play feature graphic (1024×500, two variants: with app screens / text only) and the 512 px
        icon (`marketing/store/graphics/`, rebuilt by `graphics.py`), plus a German message to
        recruit testers for the Play closed test (12+ testers for 14 days). (2026-10-23)
  - [ ] A real map screenshot (tiles don't load in the cloud workspace, take it from a phone);
        demo accounts for Apple's review on the live backend; re-shoot with real partner events
        once they exist.
    - [x] Re-shot with real partner events (2026-12-26): `capture.py` shows what a first visitor
          sees on Fri 8 Jan 2027 18:00 (Substanz, Glockenbachwerkstatt; no samples, as a guest):
          feed, list, event page, organizer page, for iPhone and Android, plus the Play feature
          graphic. Decided myself (overrule if you like): the voucher screen is out while no
          partner offers a deal, and the store texts no longer promise deals on "many events"
          (subtitle "Partys, Konzerte & mehr heute", promo text, Play short description).
          Found on the way: the App Privacy / Data safety notes said "no analytics"; they now
          declare the anonymous usage steps and error reports (not linked to the person).
          Still open: the map screenshot and the review accounts.
- [x] Content plan for TikTok and Instagram Reels: 4 weeks of posts, hooks and captions, built around
      weekly event roundups and voucher giveaways (`marketing/content/plan.md`). (2026-10-19) Five
      formats (Thursday roundup, Deal-Drop, Spot-Check, Studi-Hacks, build in public), 11 Reels with
      hooks, scripts and captions from Thu 5 Nov, a giveaway with Teilnahmebedingungen, rules for
      photos, alcohol and "Werbung", answers for comments, a weekly numbers table. Starts once the
      owner creates the accounts (see "Needs the owner"). Next: a CapCut template (violet cards,
      logo end card) with the promo video below.
- [ ] Weekly Reels from the content plan, queued for the Instagram workflow:
  - [x] Confirm Promo A went out on Thu 29 Oct, the first real post through the API. (2026-10-29)
        Posted by the scheduled run at 20:16 UTC (21:16 in München, its "Post what is due" step
        took 43 s); confirmed at 21:08 UTC by an upload test that skipped promo-a because its
        caption is already on @hyveup.muc. Nothing left for the next run; mention it in the report
        as the first Reel. The bio link is set (owner, 2026-10-29).
  - [x] **Posting time is unreliable** (found 2026-10-29). GitHub starts only 2–3 of the 7
        scheduled "Instagram posts" runs a day, hours late (since 26 Oct one at about 13:10–14:15
        UTC and one at about 20:00–20:30 UTC; the Monday token check set for 06:41 ran at 13:28).
        (2026-10-30) Decided: accept it. A Thursday 18:00 Reel goes out between about 18:00 and
        21:45 (21:00 is still prime time for 18–30), Friday afternoon if the evening run is dropped.
        Made it safer: 7 more `cron` lines at :47 (14 in all) for more chances, and quiet hours in
        `instagram.mjs` (a run between 23:00 and 10:00 München time posts nothing, so a run that
        GitHub starts in the night can't post a Reel at 2 am); 2 new tests. Documented in
        `marketing/social/README.md` and `marketing/content/plan.md`. Check on Wed 4 Nov how many
        runs a day start now:
        `gh api "repos/AsylDevs/hyveup/actions/workflows/instagram-post.yml/runs?event=schedule&per_page=30" --jq '.workflow_runs[].created_at'`.
        If still only 2 a day, nothing more to do; a reliable minute would need an outside
        trigger (e.g. Supabase pg_cron calling the workflow with a GitHub token), only worth it
        if the evening run keeps getting dropped.
  - [x] Roundup #1 "5 Dinge für dein Wochenende" for Thu 5 Nov 18:00: five real events of 6–8 Nov
        (one free), text-only cards, 21 s, rendered by `marketing/video/roundup.py`, queued with a
        hold until the Wednesday re-check. (2026-10-27)
  - [x] Roundup #2 "Noch nichts vor? Diese 5 Events lohnen sich" for Thu 12 Nov 18:00: five real
        events of 13–15 Nov (Papa Roach, 90s Super Show, Münchner Bücherschau free, Hi! Spencer,
        Fatoumata Diawara), 21 s, queued with a hold until the Wednesday re-check. (2026-10-29)
  - [x] Post 5 "Studi in München und pleite? Diese 5 Sachen kosten (fast) nix" (format D) for
        Sun 15 Nov 19:00: Eisbach surfers, Olympiaberg sunset, NS-Dokumentationszentrum, 1-euro
        Sunday museums, Tollwood from 24 Nov; facts checked on muenchen.de, 21 s, rendered by
        `roundup.py` (now also takes a file name and end-card line per entry), queued with a hold.
        (2026-11-03) Week 2 now has two queued Reels; the Spot-Check (post 3) needs filming.
  - [x] Wed 4 Nov (growth run): re-check Roundup #1's five events on the venues' pages, re-render
        if needed, delete the hold. Post 2 (build in public) needs the owner on camera, so by hand.
        (2026-11-04) All five unchanged (Feierwerk/mvp.de, bergson.com, museum-fuenf-kontinente.de,
        olympiapark.de, Songkick); hold removed, no re-render. It posts only once "Nightly work" is
        merged into `main` before Thu 5 Nov ~18:00. Posting runs counted: since the 14 `cron` lines
        (30 Oct) GitHub starts 3–5 runs a day (before: 2–3), the evening ones at about 17:00–23:00
        UTC, so a Thursday 18:00 Reel should go out by about 21:00. Nothing more to do; no outside
        trigger needed.
  - [x] Post 9 "Marienplatz ist voll. Geh lieber hierhin" (format D, five Christmas markets that
        aren't Marienplatz) for Tue 24 Nov 19:00: Tollwood, Mittelaltermarkt Wittelsbacherplatz,
        Pink Christmas, Haidhauser Weihnachtsmarkt, Chinesischer Turm; dates and hours checked on
        public listings and the Haidhauser market's own site, 21 s, rendered by `roundup.py`,
        queued with a hold. (2026-11-05) Week 4 now has a ready Reel next to Roundup #4.
  - [x] Roundup #3 "Glühwein-Start + 4 Ideen fürs Wochenende" for Thu 19 Nov 18:00: Christkindlmarkt
        opening Fr 20 Nov (free), Beast in Black (Zenith), Jazzrausch Bigband "Euphoria" (Bergson),
        Eisbach Treasures (Haus der Kunst), Lakecia Benjamin (Bergson); Sunday 22 Nov is
        Totensonntag (stiller Tag), so no parties that day; 21 s, rendered by `roundup.py`, queued
        with a hold. (2026-11-06)
  - [x] Wed 11 Nov (growth run): re-check Roundup #2 (is Papa Roach sold out? Sun 15 Nov is
        Volkstrauertag: is the Fatoumata Diawara concert still on?), a partner deal on card 1 if
        one exists, delete the hold. (2026-11-11) All five still on. Papa Roach not sold out but
        "Wenige Tickets" (muenchenticket.de), so card 1 says "nur noch wenige Tickets" instead of
        the price; Bücherschau card "über 10.000 Bücher" (sources say 10.000 and 20.000); Fatoumata
        Diawara still sold on mvp.de/Eventim on 11 Nov, so kept. No partner deal yet. Re-rendered,
        hold removed. Posts only if "Nightly work" is merged into `main` before Thu 12 Nov ~18:00.
  - [x] Wed 18 Nov (growth run): re-check Roundup #3 (Beast in Black tickets, Jazzrausch and
        Lakecia Benjamin times, Eisbach Treasures), a partner deal on card 1 if one exists, delete
        the hold. (2026-11-18) All five unchanged (muenchen.de, in-muenchen.de, hausderkunst.de,
        bergson.com): Christbaum Fr 17 Uhr, Beast in Black Fr 19:00 with no sold-out note,
        Jazzrausch Sa 19:00, Eisbach Treasures until 7.2., Lakecia Benjamin So 18:30. No partner
        deal yet, so no re-render; hold removed. Posts Thu 19 Nov ~18:00 once merged into `main`.
  - [x] Roundup #4 "Erstes Adventswochenende: 5 Ideen" for Thu 26 Nov 18:00: Polyphia (Zenith),
        Niklas Dee (Backstage Halle), Tollwood (free), Dicht & Ergreifend (Kesselhaus), HBz Club
        Edition (Neuraum), from the mvp.de listing; 21 s, rendered by `roundup.py`, queued with a
        hold. (2026-11-08) The detail pages couldn't be opened from the cloud shell, so the cards
        show genres instead of start times.
  - [x] Wed 25 Nov (growth run): re-check Roundup #4 (start times, sold out, prices; Tollwood
        hours; a Sunday 29 Nov pick if one exists; NIVO at Sugar Shack ab 18 € as the swap), a
        partner deal on card 1 if one exists, re-render, delete the hold.
        (2026-11-26, a day late: no runs 19–25 Nov) Polyphia is cancelled ("[abgesagt]", mvp.de)
        → NIVO, Sugar Shack, Fr 20 Uhr, 18 €; HBz at Neuraum sold out (Songkick) → Adventsmusik
        vom Rathausbalkon So 29.11. 17:15, free (muenchen.de). Niklas Dee and Dicht & Ergreifend
        still on sale, 20 Uhr added to the cards. No partner deal yet. Re-rendered, hold removed;
        posts on the first workflow run after the merge (up to 48 h late is allowed).
  - [x] Fri 13 Nov (growth run): re-check post 5's facts (Eisbach open, Tollwood dates, free
        entry), re-render if needed, delete the hold. (2026-11-15, done on the posting day because
        the 13 Nov run left no commits) Tollwood, NS-Doku and the 1-euro Sundays confirmed on
        muenchen.de; the Eisbach wave's autumn status couldn't be confirmed (it vanished after
        last year's October cleaning), so card 1 is now "Englischer Garten + Eisbach · Mit Glück
        siehst du Surfer". Re-rendered, hold removed; posts tonight only if merged before ~19:00.
  - [x] Mon 23 Nov (growth run): re-check post 9's markets (dates, hours, Tollwood free entry,
        Chinesischer Turm days), re-render if needed, delete the hold.
        (2026-11-26, missed on 23 Nov; the Tue 24 Nov slot is past the 48 h limit) All five
        unchanged on muenchen.de; moved to Sat 28 Nov 12:00, no re-render, hold removed.
- [x] First promo video: 15–30 s vertical (1080×1920) from app screens and event photos, rendered in
      the cloud workspace, plus two variants of the hook. (2026-10-20) 21 s, three hooks
      (`marketing/video/out/promo-A|B|C.mp4` + covers), storyboard, caption and posting checklist in
      `marketing/video/README.md`, re-render with `render.py`. No sound on purpose (trending sound is
      added in the app). Next: check the photo licences (owner), re-render with real partner events;
      a CapCut template is no longer needed for this format (`render.py` is the template).
- [x] Pitch deck draft (problem, solution, market, traction plan, team, ask) for partners and investors.
      (2026-10-21) 12 German slides as a private claude.ai deck (editable, presentable, downloads
      as PowerPoint or PDF), sources copied to `marketing/pitch/deck/`, notes in
      `marketing/pitch/README.md`. Placeholders for traction, team backgrounds and the amount.
      Next: fill them (owner) and update traction monthly.
- [ ] Content plan part 2, December and the holidays (`marketing/content/december.md`), weeks 5–9
      (30 Nov – 3 Jan) up to the quiet beta:
  - [x] The plan (2026-11-10): 10 posts (Roundups #5–#8, "Winter unter 10 €", "Über die
        Feiertage in München", Silvester, two founder posts), dates that shape it (Heiligabend a
        stiller Tag from 14:00, so the holiday roundup moves to Wed 23 Dec; Silvester/Neujahr not
        silent; Tollwood until 23 Dec; Eiszauber until 10 Jan), a re-check table for the growth
        runs, and the Instagram token running out around 22 Dec. Post 20 "Silvester in München:
        von 0 € bis 40 €" rendered and queued for Mon 28 Dec 19:00 with a hold.
  - [x] Wed 23 Dec (growth run): re-check post 20 (the city's 2026/27 fireworks rules, Tollwood
        party price), re-render if needed, delete the hold. (2026-12-23) All unchanged for 2026/27
        (muenchen.de/silvester updated 22 Dec, Tollwood page, viewpoints open); hold removed, no
        re-render.
  - [x] Post 13 "Winter in München mit nur 10 €?" for Sun 6 Dec 19:00 (format D): Eiszauber
        morning slot 8 €, Tollwood, Adventsmusik vom Rathausbalkon, Krampuslauf Sun 13 Dec,
        Schlosspark Nymphenburg; checked on muenchen.de, 21 s, rendered by `roundup.py`, queued with
        a hold. (2026-11-17) Week 5 now has a ready Reel next to Roundup #5.
  - [x] Fri 4 Dec (growth run): re-check post 13 (Eiszauber price, Adventsmusik, Krampuslauf,
        snow: "Rodeln am Olympiaberg" as card 5), re-render if needed, delete the hold.
        (2026-12-04) All five unchanged on muenchen.de (Eiszauber 10:30–13 Uhr 8 €, Tollwood free
        until 23 Dec, Adventsmusik So–Do 17:15, Krampuslauf So 13 Dec 15 Uhr, free); no snow
        confirmed, so card 5 stays Schlosspark. No re-render; hold removed. Posts Sun 6 Dec 19:00
        if "Nightly work" is merged into `main` before then.
  - [x] Roundup #5 "2. Advent: 5 Ideen, nur eine davon mit Glühwein" for Thu 3 Dec 18:00, picked
        early: HALLER (Backstage), Chloe Slater (Rote Sonne), Ikokuya (Feierwerk, ab 9 €), Tonic
        Walter (Muffathalle), Tollwood (free); from the mvp.de listing, 21 s, rendered by
        `roundup.py`, queued with a hold. (2026-11-28)
  - [x] Wed 2 Dec (growth run): re-check Roundup #5 (start times, sold out; swaps are in the
        queue file's hold), a partner event on card 1 if one exists, re-render, delete the hold.
        Decided 1 Dec: if the Wed run can't open the listings either, it deletes the hold anyway
        (cards show genres, the caption already says "Angaben ohne Gewähr, check kurz die Seite
        der Location"), so the Thursday post doesn't silently drop.
        (2026-12-02) All five still on, none sold out or cancelled (in-muenchen.de, mvp.de,
        muenchen.de); start times added (HALLER 20, Chloe Slater 19:30, Ikokuya 20:30, Tonic
        Walter 20, Tollwood Sa/So ab 11). No partner event yet. Re-rendered, hold removed; posts
        Thu 3 Dec 18:00 only if "Nightly work" is merged into `main` before then.
  - [x] Roundup #6 "Noch 1 Woche Uni, dann Ferien. Das Wochenende davor: 5 Ideen" for Thu 10 Dec
        18:00, picked early: Sustain! (Rote Sonne), Megaloh, Umse & Lakmann (Backstage Halle),
        Mambo Kurt (STROM), viko & penglord (Ampere), Krampuslauf (free); from the mvp.de listing,
        21 s, rendered by `roundup.py`, queued with a hold. (2026-11-28)
  - [x] Wed 9 Dec (growth run): re-check Roundup #6 (the Rote Sonne night, start times, sold out;
        swaps are in the queue file's hold), a partner event on card 1 if one exists, re-render,
        delete the hold. (2026-12-09) All five still on, none sold out or cancelled (in-muenchen.de,
        mvp.de, eventim, muenchen.de); start times added (Megaloh/Umse/Lakmann, Mambo Kurt and
        viko & penglord 20 Uhr), "QZB" fixed to "QBZ". No partner event that weekend (Sing
        Circle's jam is Thu 10 Dec). Re-rendered, hold removed; posts Thu 10 Dec 18:00 if
        "Nightly work" is merged into `main` before then.
  - [x] Roundup #7 "Letzte Chance vor Weihnachten: 5 Events am Wochenende" for Thu 17 Dec
        18:00, picked early: Killerpilze (Backstage Werk, Fr), Blackout Problems (Muffathalle, Sa),
        Danger Dan (Zenith, Sa), Pink Christmas last day (So), Tollwood last weekend (free); from
        the mvp.de listing and muenchen.de, 21 s, rendered by `roundup.py`, queued with a hold.
        (2026-11-28)
  - [x] Wed 16 Dec (growth run): re-check Roundup #7 (sold out, start times; swaps are in the
        queue file's hold), a partner event on card 1 if one exists, re-render, delete the hold.
        (2026-12-16) Killerpilze and Danger Dan are sold out; swapped for Indie Friday at Substanz
        (first partner event in a Reel) and Mola (Muffathalle, So). Re-rendered, hold removed.
  - [x] Roundup #6 (10 Dec) was never posted: every posting run from 9 to 15 Dec started at night,
        12-20 hours late. The posting times now cover the whole day and a missed Reel is reported
        as a warning. (2026-12-16) Not a guarantee, see "Needs the owner".
  - [x] Fri 18 Dec (growth run): did Roundup #7 go out (annotation "Posted: …" or "Missed: …")? If
        not, GitHub's schedule is not good enough for the beta: plan another trigger with the owner.
        (2026-12-20) Yes: posted Thu 17 Dec 20:21 by the scheduled run (annotation "Posted:
        2026-12-17-roundup-7", https://www.instagram.com/reel/DhD6ydROumI/). The all-day posting
        times worked this time; one success is not proof, so the Wed 23 Dec Reel is the next test.
  - [x] Post 18 "Du bleibst über Weihnachten in München? Dann merk dir das" for Sun 20 Dec 19:00
        and Roundup #8 "Weihnachtsessen überstanden? Hier geht's danach weiter" (25–27 Dec) for
        Wed 23 Dec 18:00, picked early from muenchen.de and mvp.de's Christmas listing, 21 s each,
        rendered by `roundup.py`, queued with holds. (2026-11-28) Every planned December Reel
        except the two owner-on-camera posts is now rendered.
  - [x] Fri 18 Dec (growth run): re-check post 18 (Eiszauber holiday hours, Tollwood, the 1-euro
        Sunday on 27 Dec, snow), re-render if needed, delete the hold.
        (2026-12-20, two days late: the Fri and Sat runs didn't happen) Eiszauber and Tollwood
        unchanged on muenchen.de; the Alte Pinakothek now costs 4 € on Sundays (pinakothek.de,
        until 5 Apr 2027), so card 4 names the Pinakothek der Moderne, Brandhorst and Glyptothek
        (1 €). No snow confirmed, card 3 stays. Re-rendered, hold removed; posts Sun 20 Dec 19:00
        if "Nightly work" is merged into `main` before then.
  - [x] Tue 22 Dec (growth run): re-check Roundup #8 (sold out, start times; swaps are in the
        queue file's hold; skip if fewer than four hold), re-render, delete the hold.
        (2026-12-22) All four events still listed on mvp.de, none sold out or cancelled; start
        times added (Isarphilharmonie 19:30, Bluekilla 20 Uhr, Open Mic 18 Uhr; Deelit shows none).
        No partner event on 25-27 Dec. Re-rendered, looked at, hold removed; posts Wed 23 Dec 18:00
        if "Nightly work" is merged before then.
- [ ] Content plan part 3, the quiet beta and Fasching (`marketing/content/january-february.md`),
      weeks 10–15 (4 Jan – 14 Feb):
  - [x] The plan (2026-11-28): 9 posts (Roundups #9–#12, the beta Reel, a deal screen recording,
        the Fasching tips on Thu 4 Feb, a founder post at the checkpoint, exam-week Studi-Hacks),
        the call to action switching from the waitlist to "Jetzt in der Beta" on 7 Jan, dates
        checked on muenchen.de (Damische Ritter Sun 31 Jan 13:13, München narrisch 7–9 Feb, Tanz der
        Marktweiber Tue 9 Feb 11:00, Eiszauber until 10 Jan) plus Uni-Ball 16 Jan and Improcup 23 Jan,
        and a pick/re-check table for the growth runs.
  - [x] A switch in `roundup.py` for the beta end card (2026-11-28): posts dated from 7 Jan 2027
        end on "Jetzt in der Beta: hyve up laden · App Store & Google Play"; an entry can set
        `'cta': 'android'` ("Jetzt in der Beta für Android · bei Google Play") or `'waitlist'`.
        Earlier Reels are unchanged. On Tue 5 Jan: check both store links before rendering.
  - [ ] The dated picks and renders in the plan's table (5, 12, 19, 26 Jan; 1 and 9 Feb).
        (2026-12-25, sprint) Roundup #9 picked, rendered (cover b, "2027") and queued with a
        hold: partner nights first, Eiszauber, Museumssonntag. 5 Jan: re-check and re-render only.
- [ ] Instagram content experiment (owner, 2026-12-17; `marketing/social/experiments.md`):
  - [x] Set up (2026-12-21, growth run): workflow "Instagram stats" (Tue and Sat morning, read-only)
        writes likes and comments of every Reel as annotations, plus views, reach, saves and shares
        once the token allows insights; results table with the 11 posted Reels as the baseline;
        first variant V1 "hook as a question" decided. Works after the merge.
  - [x] First stats run after the merge: fill the table; if "Insights not allowed", owner item.
        (2026-12-22, run by hand) Insights work: views, reach, saves and shares come through. Table
        filled. Reach is small and falling (roundups 47 → 7 people), almost no likes or saves; the
        tips posts (format D) reached more than the roundups. GitHub keeps at most 10 annotations
        per step, so the workflow now writes all posts in one annotation.
  - [ ] V1 "hook as a question" vs S: postponed (owner, 24 Dec) until about 4 roundups with new
        covers are out; then alternate, no winner before ~4 each.
- [ ] New Reel covers, a must (owner, 2026-12-24; `marketing/social/experiments.md` "Covers first"):
  - [x] Step 1 (2026-12-25, growth run): cover styles in `marketing/video/covers.py`, picked per post
        in `roundup.py`: b "Bold type" (one huge word on a strong colour, 5 palettes) and c "Munich
        illustration" (drawn skyline with Frauenkirche, Neues Rathaus, Olympiaturm and the Isar,
        fireworks or snow). The Silvester Reel (Mon 28 Dec) has a new opening and cover in style c;
        cards, caption and time unchanged. `marketing/social/covers_overview.py` renders the last 9
        covers as the profile grid shows them. `owner-photos/` folder with a README.
  - [x] Step 2 (2026-12-25, end-of-week sprint): style a "App" (`'app'`: a real screen of the web
        app in a phone, captured by `marketing/video/app_screens.py` as a first visitor sees it on
        the post's day, with the partners' real events and no samples) and style d "Topic motif"
        (`'motif'`: mic, vinyl, ticket, Fasching mask or ice skate on turning sun rays, 4 palettes).
        Samples in `marketing/social/cover-styles/`. The beta Reel (Mon 11 Jan) is rendered with
        cover a (`marketing/video/beta_reel.py`) and queued with a hold until the store check on
        5 Jan. Roundup #9 (b) and #10 (d) get their covers when their events are picked.
        Found on the way and fixed: events without an end time showed "20:30 - Uhr" in the app.
  - [ ] Step 3: a new or clearly changed style whenever the last ones start to look alike; cover
        style column in the stats table; compare old vs. new covers from ~4 posts.
- [ ] A Telegram community for early users and organizers (owner idea, 2026-10-16), in two steps:
  - [x] The kit (`marketing/telegram/README.md`): a public channel "hyve up · Was geht München"
        (@hyveup_muc) with a linked discussion group, a private partner group later; 20-minute setup
        steps, description, pinned welcome post, group rules, the Thursday list with a poll
        (template + example), Deal-Drop, new-partner post, partner welcome ("Sie"), answers for
        comments, named invite links per source, a Datenschutz draft for the legal review.
        Start with the first Reel on Thu 5 Nov. (2026-10-22)
  - [ ] Once the owner has created it and sent the invite links: "Folge uns auf Telegram" on the
        landing page and in the outreach kit, plus the Datenschutz section.

- [ ] Quiet beta kit for Phase 2 (7 Jan – 9 Feb 2027, `marketing/beta/`), in steps:
  - [x] The kit (2026-11-28, end-of-week sprint): run sheet week by week from Mon 4 Jan to the
        checkpoint on Fri 5 Feb, what must be ready by 7 Jan (owner and runs), every announcement
        text (waitlist e-mail for guests and organizers, Instagram Reel script + caption + stories,
        Telegram, partner heads-up and share kit, WhatsApp to friends, Fachschaft blurb, store
        "Neu" text), the 10 feedback calls (recruiting, 20-minute guide, notes sheet, summing up,
        review ask, survey), `beta-numbers.sql` (weekly scorecard against the beta targets, team
        accounts left out) and `waitlist-export.sql` (confirmed entries with their unsubscribe
        link); both tried on the test database. Decided: the waitlist gets two e-mails only (beta
        and launch, all the consent covers), no incentive for calls, no review campaign, no
        January launch party, calls not recorded.
  - [x] The sender (2026-11-28, product run): GitHub Action "Beta mail" (started by hand only;
        `.github/workflows/beta-mail.yml`, `scripts/beta-mail/`) with three modes: `preview`
        (counts and both e-mails as a download, sends nothing), `test` (both e-mails to the two
        owner addresses only), `send` (needs "send beta mail" typed in). One e-mail per person
        with their `?abmelden=` link, the texts of `announcement.md` §1/§2 (HTML and plain text,
        reply-to the hyveup.de mailbox, "Android only" text without an App Store link), Brevo API
        or SMTP. Migration `20261128120000_beta_mail`: `waitlist.beta_mail_sent_at`, so nobody
        gets it twice, and at most 100 in 24 hours (the rest on the next start). 1 database test,
        10 unit tests.
  - [ ] Mon 11 Jan: when the owner says "send beta mail", a run starts the Action (`gh api
        repos/AsylDevs/hyveup/actions/workflows/beta-mail.yml/dispatches`): `test` first, then
        `send` with the store links, again on the following days until nobody waits.
  - [ ] Thu 7 Jan (product or growth run): `/willkommen` hero "Jetzt in der Beta" with the store
        badges, waitlist form for organizers only (`announcement.md` §5); needs the store links.
        (2026-12-26) Built and tested: put the links into `marketing/landing/stores.json`, run
        `python3 marketing/landing/build.py`, commit (`marketing/landing/README.md`, "Beta
        switch"). Official badge files are optional (`img/badges/`); text buttons otherwise.
  - [x] Profil → "Feedback senden" goes to the hyveup.de mailbox once it exists (2026-11-28:
        `company.email` is kontakt@hyveup.de).
  - [ ] Tue 5 Jan (growth run): re-check the January texts, fill in the store links, render the
        beta Reel (`announcement.md` §3) and queue it for Mon 11 Jan 18:00 with a hold.
        (2026-12-25, sprint) Rendered and queued already (`2027-01-11-beta.json`, with a hold): on
        5 Jan only check the stores (CTA 'beta' / 'android'), re-capture if the partner events
        changed, re-render and remove the hold. No voucher scene and no deals in the caption (no
        partner offers one yet).
  - [x] A read-only way to the scorecard (2026-11-28, product run): migration
        `20261128150000_beta_weeks` adds `beta_weeks(weeks)` (service role) and
        `admin_beta_weeks(weeks)` (team), the same numbers as `beta-numbers.sql` per Monday-to-Sunday
        week, newest first, team accounts left out. Verwaltung → Zahlen shows the last 6 weeks
        under "Beta-Wochen" with the targets; the live check prints the running and the last week
        as the notice "Beta weeks" (read it with `gh api
        repos/AsylDevs/hyveup/check-runs/<live job id>/annotations`). 1 database test, 3 unit tests.
  - [ ] Sundays 10 Jan – 7 Feb (growth run): the week's scorecard row in the report, from the live
        check's "Beta weeks" notice (or the owner reads Verwaltung → Zahlen).

- [x] Outreach restart from partner@hyveup.de, day 1 (2026-11-29, growth run): one-pager rewritten
      for the current offer (permission to post, 3 years free, no deals or numbers, photos
      optional), test mail confirmed the sender, then five follow-ups (round 2) and one first
      contact (Sing Circle). Next: day 2 of `marketing/outreach/restart.md`, at most 6 per run.
- [x] First organizer reply handled (2026-11-30, growth run): Sing Circle asked in English what
      is expected and read "start in 2027" from the one-pager. Ready reply for the owner
      (`replies.md` §P), an English one-pager (`one-pager-en.pdf`, the workflow attaches it with
      `one_pager_lang=en`), and both one-pagers now say "live today on hyveup.de, apps from
      January, big campaign in April". Decided myself: answer English replies in English.
  - [x] "Ja" playbook for the current offer (2026-12-01, growth run): `onboarding.md` rewritten.
        Default is now "we enter your events" in Verwaltung → Veranstalter (no account, no code),
        reply to a yes and welcome mail in German and English, photo/video consent sentence only
        when they send pictures, deals, door note and numbers only on request. Decided myself: a
        written "Ja" is enough for dates, place, price and link; pictures need sentence C.
  - [x] Outreach day 2 (ArtSpace, STROM, Rote Sonne, Link & Bikini, then round 4 from The
        Shamrock): done 2026-12-04 (growth run, evening) with the owner's Impressum addresses: four
        permission-first first contacts from partner@hyveup.de with the one-pager (ArtSpace, STROM,
        Rote Sonne, The Shamrock in English), texts in `marketing/outreach/day-3.md`. Link & Bikini
        skipped (domain does not resolve). Follow-ups due from Fri 11 Dec. Earlier: blocked on 30 Nov because no organizer website could be read from the cloud.
        Again blocked on 1 Dec (web pages can't be opened by the unattended run at all).
        Next run tries again; if still blocked, the owner looks up the addresses (see "Needs the owner").
        Again blocked on 4 Dec (Impressum pages of Heppel & Ettlich, The Shamrock and Rote Sonne
        refused; shamrockmunich.de's home page shows only phone 089 331 081 and a contact form).
  - [x] Outreach day 2, round 5 moved ahead (2026-12-03, growth run): the six round-5 organizers
        whose addresses were read on their own websites on 28 Nov got a first mail from
        partner@hyveup.de with the one-pager: UniKult LMU, fastfood theater, Jazzclub Unterfahrt,
        Studio Babo, Kamishovka, Kulturhaus Milbertshofen. Texts rewritten for the current offer
        (`marketing/outreach/day-2.md`), dates re-checked (Improcup 23 Jan, Brettspielabend 18 Dec;
        Uni-Ball without a date). Decided myself: confirmed addresses go first, rounds 3/4 wait for
        the addresses. Follow-ups due from Thu 10 Dec.
  - [x] Outreach day 3: Neuraum, Harry Klein, then round 4 from Substanz (restart.md §2/§4),
        permission-first. Done 2026-12-05 (growth run, manual Saturday run): addresses read on
        the organizers' own sites this time; four first contacts from partner@hyveup.de with the
        one-pager: Neuraum, Harry Klein, Substanz (Munich Music Quiz 15 Dec), Glockenbachwerkstatt
        (ambioSonics 14 Dec, 11 Jan). Texts in `marketing/outreach/day-4.md`. Follow-ups from Sat 12 Dec.
  - [x] Outreach day 4 (first half of the rest of round 4): done 2026-12-06 (growth run). The
        organizers' own Impressum pages opened when found through a search limited to their
        domains (`allowed_domains`), so four permission-first first contacts went out from
        partner@hyveup.de with the one-pager: Bake This (English), Montuno Club (English), Köşk
        (KJR address), StuVe HM (role address). No dates named. Texts in
        `marketing/outreach/day-5.md`. Follow-ups from Sun 13 Dec.
  - [x] Outreach day 5: done 2026-12-07 (growth run). Two permission-first first contacts from
        partner@hyveup.de with the one-pager: Fachschaft Jura LMU (fachschaft@jura.uni-muenchen.de,
        from their Satirius booklet) and Fachschaft Medizin LMU (info@fachschaft-medizin.de, LMU
        page). Texts in `marketing/outreach/day-6.md`. Follow-ups from Mon 14 Dec.
  - [x] Outreach day 6, round 6 begins: done 2026-12-08 (growth run). Prepared rounds were used
        up, so new organizers were researched and their addresses read on their own sites. Four
        permission-first first contacts from partner@hyveup.de with the one-pager: BLITZ Club,
        Studierendenwerk München Oberbayern (Kultur-Team), Bellevue di Monaco, Giesinger Bahnhof.
        Texts and the ones checked but not mailed (Kafe Kult, Schlachthof, Unter Deck, Café Kosmos,
        Campus Runners, Muffatwerk) in `marketing/outreach/day-7.md`. Follow-ups from Tue 15 Dec.
  - [x] (2026-12-24: answered; 17 Feb goes live with the next merge) Second yes: Sing Circle (7 Dec) says "feel free to share our event", material they share
        online may be used. Owner enters the 10 Dec jam at LEGAL Club and sends the thank-you
        (`replies.md` §R).
  - [x] Outreach day 7, round 6 part 2 begins: done 2026-12-09 (growth run). Two first contacts
        from partner@hyveup.de with the one-pager: OlyDisco (student-run disco in the Olydorf,
        info@olydisco.de) and Kunstlabor 2 (art centre with adult workshops, info@kunstlabor.org).
        Checked but not mailed (Muffatwerk addresses hidden, LUCKY PUNCH Comedy and Atelier Tonga
        without own site → Instagram-DM, Sugar Shack only a form, Fat Cat maybe closing) in
        `marketing/outreach/day-8.md`. Follow-ups from Wed 16 Dec.
  - [x] Outreach day 9, follow-ups for round 5: done 2026-12-13 (growth run). One follow-up
        each from partner@hyveup.de, permission question first, no attachment: UniKult LMU,
        fastfood theater, Jazzclub Unterfahrt, Studio Babo, Kamishovka, Kulturhaus Milbertshofen
        (`marketing/outreach/day-9.md`).
  - [x] (2026-12-24: answered, events live) Third yes: Substanz (9 Dec, Elizaveta Akhler, Marketing): "Gerne könnt ihr unsere
        Veranstaltungen zeigen!" Owner enters their quiz and bingo nights and sends the thank-you
        (`replies.md` §S).
  - [x] Outreach day 10, follow-ups for rounds 3/4 (first half): done 2026-12-14 (growth run).
        One follow-up each from partner@hyveup.de, no attachment, no dates: ArtSpace, STROM, Rote
        Sonne, The Shamrock (EN), Neuraum, Harry Klein (`marketing/outreach/day-10.md`).
  - [x] Outreach day 11, follow-ups for rounds 3/4 (second half): done 2026-12-15 (growth run).
        Glockenbachwerkstatt, Montuno (EN), Köşk, StuVe HM, Fachschaft Jura, Fachschaft Medizin.
  - [x] Last follow-ups before the 21 Dec stop: Wed 16 Dec BLITZ, Studierendenwerk, Bellevue, Giesinger
        Bahnhof, OlyDisco, Kunstlabor 2 (text pattern in `day-11.md`). (2026-12-24: ticked; all six are
        in `sent-log.md` as follow-ups of 16 Dec, the box was never ticked.)
  - [x] Visuals experiment, set up: done 2026-12-15 (growth run). One-pager v2 (short: one question, three
        facts, "Ihr Event" as it looks in the app; German and English), the workflow can attach v1 or v2,
        results table in `marketing/outreach/experiments.md`. v1's screenshots no longer show a
        "Freigetränk" or dates from 2025.
  - [ ] Visuals experiment, first mails: Thu 17 or Fri 18 Dec the three ready first contacts in
        `marketing/outreach/round-7.md` (HochX v2, Boulderwelt Ost v1, Einstein Kultur v2); from
        Thu 7 Jan on alternate v1 and v2 until each has about 10.
  - [ ] More new organizers in January (PATHOS, Theater Drehleier, Kulturladen Westend have no address
        readable from the cloud; OlyLounge, LMU student groups outside TUM not checked yet). In steps:
    - [x] Round 8 (2026-12-24, end-of-week sprint, `marketing/outreach/round-8.md`): 26 new organizers
          of the kind that said yes (open evenings: Contact Jam, swing taster nights, sewing workshop,
          cooking meetups, maker evening, open mic, pub quiz, práctica; student orchestras and choirs
          with concerts on 31 Jan, 1, 13 and 27 Feb; neighbourhood culture centres outside the centre),
          every address read on 24 Dec on the organizer's own site or the city portal. All 26 first
          mails and follow-ups written out, one-pager v1/v2 alternating, send plan Thu 7 – Tue 12 Jan
          (6 a day, Round 7's three follow-ups on Thu 7 Jan), follow-ups Thu 14 – Tue 19 Jan.
          Decided myself (overrule if you like): who goes first, the wording, "Sie" except KJR, the
          Maker Lab and a student choir ("ihr"), MiO in English.
    - [x] Round 9 (2026-12-24, same sprint, same file): 9 more for Wed 13 and Thu 14 Jan (Debattierclub,
          the Neuhausen Slammed poetry slam, M23-Kino, Kunstraum, Lyrik Kabinett, two small dance
          schools with 5-euro socials, Sing mit!, the BBK gallery). 35 first contacts in all.
    - [x] Round 10 (2026-12-24, same sprint, same file): 12 more for Thu 21 – Sun 24 Jan (EineWeltHaus,
          the Motorama library's board-game nights, glitch and Literatur Moths bookshops, Optimal
          Records, two English theatre groups, Lothringer 13, Seidlvilla, youmocracy, Heavens Gate,
          Kulturzentrum 2411). 47 first contacts in all; at most 6 mails a run counting follow-ups,
          which the test now checks.
    - [ ] Send it: growth runs Thu 7 – Sun 24 Jan as in the plan, with the follow-ups (to 31 Jan).
    - [ ] Round 11 from Mon 25 Jan: the leads without an address at the end of `round-8.md`
          (Sinfonietta, StOrch, open mics on Instagram, Rice Cookie Improv …). Tip: WebSearch with
          `allowed_domains` set to the organizer's domain returns its own pages, which WebFetch can open.
  - [x] (2026-12-24: all three confirmed; both shows go live with the next merge) First yes: Bake This (6 Dec) is happy in principle and asks three questions; the owner
        sends the drafted answer (`replies.md` §Q), then the team adds their shows with the
        yesticket links.
  - [ ] Still without an address (tried again 7 Dec): Vereinsheim and Heppel & Ettlich (their
        Impressum/Kontakt pages answer with an error from the cloud: owner looks them up, 1 min
        each), ESN MESA (Instagram-DM nötig), Medium Rare (Meetup only), ISARNOISE (Instagram-DM
        nötig). Next mails: due follow-ups from Thu 10 Dec; new organizers need a round 6.

## Needs the owner

- [ ] **Confirm the removal of sample and test content from the live app** (1 minute): a note attached
      to the manual start on 17 Dec asked for it, but runs treat such notes as information only and
      never delete live data on them. Reply in that run's session, or put it into the task's saved
      instructions. Then: inventory first, a list of exactly what goes, real partner events and real
      accounts untouched. Nothing has been removed so far. (2026-12-17)
- [ ] **Post Thursday's Reel by hand to be sure** (1 minute, Thu 17 Dec between 18:00 and 23:00):
      GitHub → Actions → "Instagram posts" → Run workflow → untick "Only show what would be posted".
      GitHub starts the automatic runs so late that last Thursday's Reel never went out. (2026-12-16)
- [x] (2026-12-22, renewed by the "Instagram token" workflow) **Renew the Instagram token before Sun 20 Dec** (10 minutes): it runs out around 22 Dec, and
      the Reels for 23 and 28 Dec need it. Steps 2, 3 and 6 in `marketing/social/README.md`; step 6
      (`GH_SECRETS_TOKEN`) makes it renew itself from then on. (2026-12-16)
- [x] (2026-12-24, sent in the owner's session) **Answer the four organizers who said yes** (5 minutes): texts in
      `marketing/outreach/four-yeses-replies.md`. Bake This first: its two shows wait for that answer.
      Sing Circle's 17 Feb evening needs its start time (on the Eventbrite page). (2026-12-17)

- [x] (2026-12-04, owner decision) Outreach is permission-first: every organizer mail mainly asks
      "May we show your events on hyve up?"; a short yes is enough, nothing else asked (no account,
      no deals, no numbers). Drop the "Konto in 2 Minuten" line from all templates before sending.
      Details at the top of `marketing/outreach/restart.md`. Don't list this under "Needs you".

- [x] (2026-11-30) Answer Sing Circle (first organizer reply, in English): paste the draft from
      `marketing/outreach/replies.md` §P in Gmail as partner@hyveup.de and attach
      `marketing/outreach/one-pager-en.pdf`. 3 minutes, best today.
      Still open on 1 Dec (no answer in the thread yet). After his yes: `onboarding.md` A (English)
      and D, so the 10 Dec evening is on the map in time.
      Done 2026-12-04 18:48: §P sent from partner@hyveup.de in his thread with `one-pager-en.pdf`
      (owner session). Next: wait for his yes, then onboarding A + D.
- [x] (2026-11-30) Optional, unblocks outreach: the runs can't open organizer websites from the
      cloud. Look up the e-mail in the Impressum of artspace-muc.de, the STROM website,
      rote-sonne.com, schmuckkurs-muenchen.de and shamrockmunich.de and add them to the top of
      `marketing/outreach/restart.md` (or tell Claude in a session). 5 minutes.
      Done 2026-12-04 (commit 766741c): four addresses in `restart.md`; schmuckkurs-muenchen.de
      does not resolve, skipped.

- [x] **Set up the hyveup.de mailbox by Wed 2 Dec** (calendar 18:00, with Claude). Done 2026-11-28,
      0 €: Forward Email (free, DNS only: MX `mx1`/`mx2.forwardemail.net`, TXT
      `forward-email=partner:…,kontakt:…`, SPF `v=spf1 include:spf.forwardemail.net include:spf.brevo.com ~all`)
      forwards partner@ and kontakt@hyveup.de to asylbekbug@gmail.com; Gmail "Send mail as"
      partner@hyveup.de goes out through Brevo SMTP (key "Gmail", expires 28.11.2027 or after 90 days
      unused). Outreach sends from partner@hyveup.de; kontakt@hyveup.de is `company.email`
      (Impressum, Datenschutz, feedback, store listing). The Gmail connector can only send as
      asylbekbug@gmail.com, so the growth run sends outreach through the new workflow "Outreach
      mail" (Brevo, from partner@, copy to partner@); its prompt says so. The workflow can only be
      started once it is on `main`, so the first send is after the next merge.
      Log of every mail: `marketing/outreach/sent-log.md`. (2026-11-26)

- [x] **Switch hyveup.de to real accounts** (done by the owner 2026-11-18, commit fc7addb "DPAs
      signed": `scripts/vercel-build.sh` now builds production with the live project too). Follow-up
      2026-11-26: the "[Prüfen: …]" placeholders are out of Impressum and Datenschutz (Vercel and
      Supabase DPAs, log retention 1 hour / 1 day, OpenFreeMap's operator Hyperknot Software Kft.,
      komoot's new address in Schönefeld, reports kept six months; decided myself), a unit test
      keeps new placeholders off those two pages, and the outreach replies no longer promise the
      demo logins. Was: Every flow now passes on the live
      project (live check 30/30), so Production can leave the sample data. Before real people sign
      up there: sign Supabase's DPA (Dashboard → Organization → Legal Documents, ~2 min) and accept
      Vercel's (`marketing/legal/README.md`, section 2). Then reply "switch": the next run removes
      the `main` exception in `scripts/vercel-build.sh` and it goes live with the next merge. Until
      then hyveup.de keeps the demo logins (any e-mail works).

- [x] Before posting the promo video (`marketing/video/`): check the licence of the event photos from
      the Figma design (party, dancing, concert), or tell the runs to use other photos. (2026-10-20)
      Done: the owner cleared Promo A's hold on 2026-10-26 ("photo licences checked") and said again
      on 2026-10-29 that the licences should be fine, so the runs may use these photos (Reels,
      roundup hooks). Don't list this under "Needs you" again.
- [x] Renew the GitHub secret `SUPABASE_ACCESS_TOKEN` (found 2026-10-19). (Done: the re-run of
      "Database migrations" on `main` succeeded on 2026-10-20, so `upload_limits` is live.) Was: after the merge of PR #6
      the "Database migrations" run failed at "Link the project" with "Invalid access token" (also on
      a re-run), so migration `20261019010000_upload_limits` is not live yet. Supabase → Account →
      Access Tokens → new token, update the secret, then run "Database migrations" on `main` by hand.
      The same token deploys the `waitlist` function and the auth settings.
- [x] Supabase project `hyve-up` (Frankfurt) created, schema and sample data applied, nightly
      preview connected. (2026-10-11) The e-mail templates are applied by GitHub Actions
      (access token set); left for you: an e-mail sender (Brevo account + 3 GitHub secrets,
      `docs/SUPABASE_SETUP.md`), without which sign-up codes can't be sent.
- [x] An e-mail sending service for the sign-up and password codes. (2026-10-12) Brevo, free plan
      (provider for the legal texts: Sendinblue SAS, Paris); sender "hyve up" verified, the GitHub
      secrets `SMTP_USER`, `SMTP_PASS` and `SMTP_SENDER_EMAIL` are set, and the workflow "Supabase
      auth settings" applied sender and templates. Codes are 6 digits (`supabase/auth/settings.json`).
      The sender is a Gmail address, so recipients see a brevosend.com address until an own domain
      is authenticated in Brevo.
- [ ] Remove connectors the scheduled runs don't need (Otto Travel, Microsoft 365, Google Calendar,
      Google Drive, Figma); they only need Gmail, Claude Docs and Claude Code Remote.
- [x] GitHub secrets `SUPABASE_PROJECT_ID` and `SUPABASE_DB_PASSWORD`, then run "Database
      migrations" once by hand. (2026-10-16) Done; the live database has all three migrations, and
      future ones apply automatically when "Nightly work" is merged. Before: (`docs/SUPABASE_SETUP.md`, "Still to do" 1). Found 2026-10-13: the
      workflow has skipped every time, so the live database still has only the first schema;
      account deletion and the voucher-code lock (merged with PR #3) are not live, and on the
      nightly preview signed-in people's likes and vouchers don't load.
- [ ] Apple Developer account and an Expo account for store builds. **Later** (owner, 2026-10-29:
      "will do later"): don't put it under "Needs you" until the owner brings it up again; in the
      Blockers table it can stay as `Waiting on you (later)`. (2026-10-22: the Google Play
      Console account exists; next for Android: start the closed test with 12+ testers for 14 days.)
      2026-10-23: the Expo connector is connected to Claude and `eas.json` is in the repo (profiles
      `preview` = installable APK, `production` = Play bundle, submit to the internal track as a
      draft). Still for the owner: create the project "hyveup" on expo.dev and link the GitHub repo
      (project settings → GitHub), add `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`
      as EAS environment variables (preview + production), then a session adds the project ID to
      `app.json` and starts the first build. The first Play upload is done by hand in Play Console.
      (2026-10-13: the owner opens them as a private person for now.) Expo: free. Apple Developer
      Program as an individual: about 99 €/year; in the EU, App Store Connect asks for "trader"
      details and shows address, phone and e-mail on the product page. Google Play as a personal
      account: one-time 25 USD; before the first public release a closed test with at least 12
      testers opted in for 14 days in a row is required, so start recruiting testers early.
- [ ] Optional, now: ask 15–20 friends with Android phones to test (message ready in
      `marketing/store/listing.md`, "Testers for the closed test"); collect their Gmail addresses
      privately. Google needs 12 testers opted in for 14 days before the public Play release, so
      starting early saves two weeks later. (2026-10-23)
- [x] Google Maps API key for Android release builds. (2026-11-08) Key "hyve up Android (Maps)" in
      the Google Cloud project HiveUp, restricted to the Maps SDK for Android and `com.hyveup.app`
      (SHA-1 of the Play app signing key and of the EAS upload key); billing account linked, budget
      alert at 5 USD/month. The key lives in the EAS environment variable
      `GOOGLE_MAPS_ANDROID_API_KEY` (production + preview, sensitive) and `app.config.js` passes it to
      the `react-native-maps` config plugin. Build 2 (1.0.0) had no key and would crash on Karte.
- [ ] Google and Apple sign-in setup (OAuth client IDs). Not urgent: since 2026-11-17 the buttons
      are hidden on the real backend until this exists, so e-mail login is enough for the beta.
      Apple's needs the Apple Developer account first.
- [x] Company details for Impressum and Datenschutz. (2026-10-14) The owner runs hyve up as a
      private person for now, so legal form, register and VAT ID stay empty. Name (Assylbek
      Bugybay), address (Apianstraße 7, 85774 Unterföhring) and e-mail (asylbekbug@gmail.com) were
      filled in on 2026-10-13, the phone (+49 1521 0689361) on 2026-10-14. After founding, update the
      `company` block in `src/content/legal.ts`.
- [ ] Legal review before launch: work through `marketing/legal/README.md` sections 2–3 (DPAs with
      Vercel and Supabase, OpenFreeMap, a lawyer's check of the texts). The public site stays hidden
      from search engines (`noindex` in `public/index.html`) until then.
- [x] Domain: **hyveup.de** at INWX (5,97 € a year). (2026-10-16) Bought by the owner; https://hyveup.de
      serves the app (www redirects), DNS at INWX (see CLAUDE.md, Hosting), authenticated in Brevo
      with the sender "hyve up <noreply@hyveup.de>". Why: Brevo can't authenticate a Gmail sender,
      and the outreach and landing page need a credible address. hyve-up.vercel.app keeps working.
- [x] Set the GitHub secret `SMTP_SENDER_EMAIL` to `noreply@hyveup.de`, then run "Supabase auth
      settings" once. (2026-10-16) The owner set the secret; run #5 on `main` applied sender and
      templates (Supabase answered 200 twice). Sign-up and password codes now come from
      "hyve up <noreply@hyveup.de>".
- [ ] Later: use hyveup.de in the outreach kit, the one-pager, the landing page and the store
      listing texts (done for all four, 2026-10-18); once the legal review is done, the landing page can take the root and the app
      move to `/app` or `app.hyveup.de`.
- [ ] Social accounts (TikTok, Instagram) with the handle you want; the nightly runs only prepare
      content; Instagram Reels they queue are posted by GitHub Actions once you merge them
      (`marketing/social/README.md`), TikTok stays manual. Suggested: @hyveup.muc, Instagram as a Creator account, bio
      and link in `marketing/content/plan.md` ("Before the first post"); the plan's first post is
      Thursday 5 November.
  - [x] Instagram: **@hyveup.muc** (https://www.instagram.com/hyveup.muc/). (2026-10-23) Done: the
        owner set the bio link on or before 2026-10-29, and Promo A went out that evening. Creator
        account, category "Digital creator" (there is no "App page"), label hidden; name
        "hyve up · Events in München" and the bio are set. Left for you: the link
        `https://hyveup.de/willkommen?utm_source=instagram` (Instagram only lets you edit links in
        the mobile app) and the profile picture `hyveup-instagram-profilbild.png`. Later the same
        day: the profile picture is up (owner).
  - [x] Connect Instagram to the posting workflow (about 20 min): a Meta app, the token as GitHub
        secret `INSTAGRAM_ACCESS_TOKEN`, then `INSTAGRAM_USER_ID`; optional `GH_SECRETS_TOKEN` so
        the token renews itself. Steps in `marketing/social/README.md` ("Setup"). (2026-10-23)
        Done by the owner on 2026-10-23; the reports kept asking because this box wasn't ticked.
        Checked 2026-10-29: "Instagram token" passed its token check (Mon 26 Oct and again on
        29 Oct, step "Check the token" = success), and an upload test of all three queued videos
        passed (see below). `GH_SECRETS_TOKEN` is not set, so the token is checked every Monday but
        not renewed: it runs out about 60 days after it was made (made ~23 Oct, so around 22 Dec).
        Early December: remind the owner to make a new one or set `GH_SECRETS_TOKEN`. How a run
        checks the connection itself: `marketing/social/README.md`, "Reading the results from a run".
  - [x] Clear the `hold` on the first queued Reel (`marketing/social/queue/2026-10-29-promo-a.json`,
        promo video A, Thu 29 Oct 18:00) once the photo licences are checked, and merge
        "Nightly work". Add the bio link first, the caption says "Link in Bio". (2026-10-23)
        Done by the owner on 2026-10-26 (commit f3c2382 on `main`), so Promo A goes out with the
        17:17 UTC run on Thu 29 Oct (about 18:17 in München), the first real post through the API.
        The bio link is set (owner, 2026-10-29). Promo A went out at 21:16, not 18:17 (see
        "Posting time is unreliable" under Growth).
  - [x] Upload test (owner request 2026-10-29: "test the media uploading"): "Instagram posts" got a
        "Test the upload" option that lets Instagram fetch and process every queued video without
        posting, and the script now writes its results as annotations the runs can read. Run on
        2026-10-29 at 08:27 UTC (run 40842255399): Instagram accepted and processed promo-A,
        roundup-2026-11-05 and roundup-2026-11-12 (no sound track and ffmpeg's edit list are fine
        in practice). Nothing was posted. (2026-10-29)
  - [ ] TikTok: not created yet.
- [x] Decide: may companies publish events before they are verified? (2026-10-13) Yes: companies
      publish right away, only the purple check waits for verification (that is how the database
      already works). The terms reserve the switch to "only after verification" with 15 days' notice,
      in case it is needed later.
- [x] Decide: who sees a deal's voucher code? (2026-10-13) Only people who tapped "Voucher sichern"
      (sign-in needed), so organizers can see how many guests came through hyve up. Built in
      section 6.
- [x] Before sending the outreach kit: decide how long listing stays free for the first 30
      partners. (2026-10-16) Until at least the end of 2027. The owner leaves calls like this to
      the runs from now on (`docs/STRATEGY.md`, "Decide, don't wait"). Next growth run: put it into
      the e-mails, the one-pager (and PDF) and the landing page.
- [x] Launch promise on the landing page: "zum Sommersemester 2027". (2026-10-16) Confirmed.
- [ ] Optional: install the official "Marketing" plugin (Anthropic) so the nightly runs can use its
      campaign, content and SEO skills.
- [ ] React to reports within about 24 hours (Apple and Google expect it once the app is in the
      stores). From the merge of "Nightly work" on, each new report arrives as an e-mail
      "[hyve up] Neue Meldung: …" with answer buttons; after deciding, set `status` to `resolved`
      or `rejected` in Supabase → Table Editor → `reports`. (2026-10-26)
- [ ] Pitch deck (`marketing/pitch/README.md`): fill traction numbers and team backgrounds (the
      supporter amount is set: 5.000 € for 6 months, 2026-10-22); check the LMU/TUM student figures once. Share the deck from its Share menu
      when you want to send it. (2026-10-21)
- [ ] Telegram channel (optional, ~20 min, before Thu 5 Nov): create it as described in
      `marketing/telegram/README.md` ("Setup for the owner"), then put the `Landing` and `Outreach`
      invite links here so the runs can add them. (2026-10-22)
- [ ] More event photos: the final Figma frames only use four, so sample events share them.
- [ ] A design check of the screens built from notes (event page, Club N! profile, and the new
      "Konto löschen" screen, built from the form screens) once Figma access is available again.
      Also the Erstelle "Zeit" field: Figma shows one text "18:00 Uhr - 22:00 Uhr"; it is now two
      tappable times in that box ("18:00 – 22:00 Uhr") plus a muted line "Endet am nächsten Tag"
      for events past midnight. And the "Melden" flag: a fourth white button next to link and share
      on the event page, and a flag where the pencil sits on other organizers' profiles. And the
      organizer numbers on the company profile (2026-10-21): a muted total under "Events" and a
      purple line with heart/ticket icons on each event card. And the Erstelle "Feed" field
      (2026-10-22): once a file is picked the row says "Bild/Video ausgewählt ✓" with a cross to
      remove it, and a muted line below explains where it shows and the video limits.
      And the feed's sound button (2026-11-27): a white speaker icon (crossed out while muted)
      under share in Entdecke, only on pages with a video.
      And the Erstelle "Adresse" suggestions (2026-10-23): a white list under the field, one row
      per place with a purple pin, the name in medium and the address muted below.
      And the profile picture / logo (2026-10-24): on "Profil bearbeiten" the grey circle shows
      the picture with a small purple camera badge, "Profilbild ändern" (purple) and "Entfernen"
      (muted) under it; people without a picture get the neon initials disc the organizers use.
      And Karte without WebGL (2026-12-15): a muted, centred note on the empty map background
      ("Die Karte lässt sich in diesem Browser nicht anzeigen. …") between the search pill and the cards.
      And the event screens' loading, error and empty messages (2026-10-27): centred title in
      medium, a muted line and a small purple button; on the map in a white card where the event
      cards sit, in the list under the search bar, in the feed in white on black.
      And "Gespeichert & Voucher" (2026-10-29): first entry of the Profil list; vouchers as purple
      cards like the event page's deal box (event, date · time · venue, deal, dashed line, code with
      a copy icon), saved events as the grey organizer event cards. Is there a Figma frame for saved
      events or a heart on the event page?
      And the map's cluster bubble (2026-11-04): a purple circle (36 pt, 42 pt from 10 events)
      with a white 2 pt ring and the count in white Rubik SemiBold 14; 4 pt ring when it holds
      the selected event. Is there a frame for it, and should the search bar get a text field?
      And the muted grey (2026-11-05): #8A8A8A became #6E6E6E everywhere (secondary texts,
      inactive tab labels, field values), because #8A8A8A on white fails the WCAG contrast
      minimum (3.5:1, needs 4.5:1). Fine to keep, or should Figma's token change too?
      And large system text (2026-11-06): with the phone's text size turned up, Figma's one-line
      titles may take two lines, menu rows, buttons and chips grow taller, Datum and Zeit stack in
      Erstelle, and the tab bar, map card, date badges and "Event of the day" grow only to 130 %.
      Is that how the designs should behave, or are there frames for large text?
      And keyboard focus on the web (2026-11-07): every control shows a 2 px purple ring with a
      2 px white gap when reached with Tab (not on taps or clicks); text fields keep their purple
      border. And the offline pill (2026-11-07): a dark pill with a Wi-Fi-off icon and "Keine
      Internetverbindung" in white Rubik Medium 14, centred under the search bar while there is
      no connection. And "Als neues Event kopieren" (2026-11-09): an outline button above "Event
      löschen" in Event bearbeiten; the copy form has a muted line on top. And "Wöchentlich
      wiederholen" (2026-11-10): a row of outline chips (Nur einmal, 2–4 Wochen) under Datum/Zeit
      in the copy form, with a muted line listing the dates. And the copy button on the company
      Profil cards (2026-11-11): a 28 pt white circle with a purple ring and copy icon, bottom
      right of each own event card, under the category badge. And the week line on the company
      Profil (2026-11-15): "Letzte 7 Tage: …" as a second muted line under the totals. And views (2026-11-27): "40× aufgerufen" with an eye icon before "× gespeichert" on own event cards (the row wraps to two lines on a phone), and "… wurden 120× aufgerufen, …" in the totals. And "Meine Events" for people (2026-11-16): a Profil row under "Gespeichert & Voucher" that opens the person's own organizer page (initials disc, name, "Events" with the numbers and copy buttons; empty: grey box "Du hast noch keine Events erstellt." with "Event erstellen"). And "Ohne Konto umsehen" (2026-11-18): a muted underlined link under "Neu hier? Registrieren!" on the login screen ("Zurück ohne Anmeldung" when the login was opened by a guest's tap, with a reason line instead of the usual subtitle); a guest's Erstelle and Profil show a centred title ("Erstelle dein Event", "Dein Profil"), a muted line, a purple "Anmelden" and an outline "Registrieren" (Profil with the legal links at the bottom). And the reminder text (2026-11-07): "Heute: The Party" / "22:00 Uhr ·
      Club N!, Schwabing". Fine, or are there frames for these?
      Added 2026-11-26 (evening product run): the "Beispiel" pill (dark, 78 % opacity, white
      Rubik SemiBold 11, top left of each sample event's photo; in the feed above the white card)
      and the soft-purple "Beispiel-Event" note with an info icon under the facts on the event page;
      the purple "Du hast 1 Event gemerkt …" line on a guest's Profil; the crash screen ("Hier ist
      etwas schiefgelaufen." with "Erneut versuchen", the load-error style); the event page's
      "Website" section (an external-link icon and the host name, purple, underlined, after
      Preis); "Feedback senden" in the Profil list after "Meine Events"; the footer's "Version
      1.0.0+abc1234"; the link-preview card (`public/og-image.jpg`, from the feature graphic).
      Added 2026-11-27 (product run): "In Kalender eintragen" on the event page, a purple
      underlined link with a calendar-plus icon under the date, place and time (the Website
      link's style); hidden once the event is over.
      Added 2026-12-07: "Von Website übernehmen" on top of the team's "Event eintragen" form, a
      filled field "Link zur Event-Seite" with an outline "Übernehmen" button and a muted line
      below after a tap.
      Added 2026-12-16: the code step's subtitle names the address and the spam folder (three
      lines instead of two), and a muted line under "Code erneut senden" after a tap.
      Added 2026-12-09: under it, when the page has a picture, a muted line "Die Seite hat ein
      Bild. Nur übernehmen, …" with an outline "Bild übernehmen" button on the right.
      Added 2026-12-05 (second run): a "Suche" field at the top of the filter sheet, same style
      as the Locations field with a search icon; the pill shows the search in „…“.
      Added 2026-12-05: the hand-over on a Veranstalter card in Verwaltung, a soft-purple box
      ("Hat jetzt ein eigenes Unternehmenskonto …"), a purple "An Konto übergeben" button and the
      usual inline confirmation with the e-mail field.
      Added 2026-11-28: "Verwaltung" (team only), built from the Profil list, chips and outline
      buttons: white cards with a 1 pt grey border, a status pill (soft purple "Wartet"/"Offen",
      purple "Verifiziert"/"Entfernt", grey "Abgelehnt"/"Bleibt online"), purple underlined links.
      (2026-12-26) The list's "Popular" now also lists the most saved real events when none is
      marked popular, and a long one-word organizer name gets a smaller font (down to 16 px)
      instead of breaking mid-word next to the logo.
