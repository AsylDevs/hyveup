# Supabase

**Status (2026-10-11):** the project exists and the nightly preview uses it.

- Project `hyve-up`, ref `cgdslqefwhxfoqtcrktp`, region Central EU (Frankfurt), free plan, in the
  organization "AsylDevs's Org". Dashboard: https://supabase.com/dashboard/project/cgdslqefwhxfoqtcrktp
- Database: `supabase/migrations/20261010150000_initial_schema.sql` applied (recorded under that
  version, so `supabase db push` won't apply it again) and `supabase/seed.sql` loaded (9 sample
  events). Supabase's security advisor reports no issues.
- The app: `scripts/vercel-build.sh` (the Vercel build) points every **preview** deployment, including
  the nightly preview, at this project. **Production** (`main`) stays on the sample data until the
  steps below are done. Values set in the Vercel project settings win over the defaults in the script.
- The cloud shell of the nightly runs can't reach `*.supabase.co`; the runs use the Supabase
  connector (SQL, migrations, logs) instead.

## Still to do (owner, in the dashboard)

1. **E-mail sender and codes.** The app asks for a 6-digit code, not a link. The templates live in
   `supabase/auth/`; `.github/workflows/supabase-auth.yml` applies sender and templates through the
   Management API whenever they change. `SUPABASE_ACCESS_TOKEN` is set (2026-10-11). Supabase only
   allows own templates with an own sender (the first try answered "not available for free tier
   projects using the default email provider"), so the job waits for three more secrets:
   `SMTP_USER`, `SMTP_PASS` and `SMTP_SENDER_EMAIL`. Brevo (free, 300 e-mails a day, EU): sign up,
   then *SMTP & API → SMTP* shows the login (user) and lets you create an SMTP key (pass); the sender
   address must be verified under *Senders*. Another provider: also set the repository variables
   `SMTP_HOST` and `SMTP_PORT`. Until then sign-up can't finish on the preview (the default
   e-mail contains a link, not the code).
2. **Automatic migrations** (optional, for future database changes): besides the access token
   above, the secrets `SUPABASE_PROJECT_ID` = `cgdslqefwhxfoqtcrktp` and `SUPABASE_DB_PASSWORD`
   (Database settings → reset if unknown). Until then the nightly runs
   apply new migrations with the Supabase connector.
3. **Production:** once sign-up with a code works on the preview, add `EXPO_PUBLIC_SUPABASE_URL` and
   `EXPO_PUBLIC_SUPABASE_ANON_KEY` (values in `scripts/vercel-build.sh`) for Production in the Vercel
   project settings, or ask a session to do it.

Not on Supabase yet (they show a message or the default photo instead): Google/Apple sign-in, photo
uploads from the device, account deletion. See `docs/ROADMAP.md`.
