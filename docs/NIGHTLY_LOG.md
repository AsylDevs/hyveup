# Nightly log

Newest entry first. Each run adds: date, what changed, how it was checked, what's next, and anything
the owner needs to do.

## 2026-10-10 (before the nightly runs)

State of the app when the schedule started:

- All "Finaler Entwurf" screens are built: onboarding, login, user and company sign-up, password
  reset, map with list view and filters, Entdecke feed, Create Event, event page with voucher, user
  profile, Club N! organizer profile.
- Photos are the original 1080 px images from the Figma file.
- Everything runs on mock data (`src/store/app.ts`, `src/data/events.ts`).
- Checks: typecheck, lint, web export and `scripts/smoke.py` (7 flows) pass.
- Next: roadmap section 1 (CI), then persistence, then the Supabase data layer and schema.
