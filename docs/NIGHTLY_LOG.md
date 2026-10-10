# Nightly log

Newest entry first. Each run adds: date, what changed, how it was checked, what's next, and anything
the owner needs to do.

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
