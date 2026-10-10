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
- [ ] Database schema as SQL migrations in `supabase/migrations/`: `profiles` (user or company),
      `organizations` (contact data, `verification_status`), `events` (PostGIS location, category,
      start/end, prices), `event_media`, `deals`, `voucher_claims`, `likes`. Row-level security so
      people only change their own data; storage buckets for event media, logos and avatars; seed
      data from `src/data/events.ts`. Check the SQL locally with PGlite (`@electric-sql/pglite`),
      because Docker is not available in the cloud workspace.
- [ ] Supabase implementation of the data layer with `@supabase/supabase-js`, switched on when
      `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are set.
- [ ] Map and "near me" queries as database functions: events inside the visible map area and events
      within a radius, both with the category, date and price filters.
- [ ] GitHub Action that applies the migrations to the Supabase project on merge to `main`
      (`supabase db push`, secrets from the owner, see below).

## 4. Accounts on Supabase

- [ ] Sign-up with e-mail and password plus the 6-digit e-mail code (Bestätigungscode); login and logout.
- [ ] Password reset with the e-mail code (Passwort vergessen?, Code eingeben, Neues Passwort erstellen).
- [ ] Company sign-up creates an organization with status "pending" (the "Vielen Dank" screen); only
      verified organizations get the purple check.
- [ ] Profile editing saved to the database, avatar and logo upload.
- [ ] Account deletion in Profil (required by the App Store and Play Store).

## 5. Creating events for real

- [ ] Date and time pickers in Erstelle, with validation messages.
- [ ] Upload the cover image and the feed image or video to storage.
- [ ] Address search that returns coordinates for the map.
- [ ] Edit and delete own events from the organizer profile.

## 6. Discovery

- [ ] Search and filters run on the server; marker clustering on the map.
- [ ] Likes saved per user.
- [ ] Voucher claims: one claim per person and deal, shown as claimed afterwards.
- [ ] Empty, loading and error states on every screen.

## 7. Release

- [ ] `eas.json` with development, preview and production profiles; version and build numbers.
- [ ] Push notifications (`expo-notifications`) for reminders about liked events.
- [ ] Error reporting (Sentry).
- [ ] Accessibility pass: labels, contrast, larger font sizes.

## Needs the owner

- [ ] Create a Supabase project in region **Central EU (Frankfurt)** and send the Project URL and the
      anon (public) key. Then add the GitHub secrets `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`
      and `SUPABASE_PROJECT_ID` so database changes deploy automatically.
- [ ] Apple Developer account, Google Play Console account and an Expo account for store builds.
- [ ] Google Maps API key for Android release builds.
- [ ] Google and Apple sign-in setup (OAuth client IDs).
- [ ] Real Datenschutz and Impressum texts (company name, address, contact person).
- [ ] More event photos: the final Figma frames only use four, so sample events share them.
- [ ] A design check of the screens built from notes (event page, Club N! profile) once Figma access
      is available again.
