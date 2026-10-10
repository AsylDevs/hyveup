# Nightly log

Newest entry first. Each run adds: date, what changed, how it was checked, what's next, and anything
the owner needs to do.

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
