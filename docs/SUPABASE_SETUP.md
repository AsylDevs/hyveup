# Supabase

**Status (2026-10-12):** the project exists, the nightly preview uses it, and its e-mails go out
through Brevo.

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
- E-mail (2026-10-12): the sign-up and password e-mails carry a 6-digit code, not a link, and go out
  through Brevo (free plan, 300 e-mails a day, EU; sender "hyve up", verified in Brevo).
  `.github/workflows/supabase-auth.yml` applies the sender and the templates and settings in
  `supabase/auth/` through the Management API whenever they change. It needs the secrets
  `SUPABASE_ACCESS_TOKEN`, `SMTP_USER`, `SMTP_PASS` and `SMTP_SENDER_EMAIL` (all set); host and port
  default to Brevo, another provider also needs the repository variables `SMTP_HOST` and `SMTP_PORT`.
  Re-run the workflow after changing a secret. `settings.json` pins `mailer_otp_length` to 6
  because the project default was 8 and the app's code fields take 6 digits. The sender is a Gmail
  address, so Brevo replaces it with a brevosend.com address until an own domain is authenticated.

## Still to do (owner, in the dashboard)

1. **Automatic migrations** (needed now): besides the access token above, the secrets
   `SUPABASE_PROJECT_ID` = `cgdslqefwhxfoqtcrktp` and `SUPABASE_DB_PASSWORD` (Database settings →
   reset if unknown). Then GitHub → Actions → "Database migrations" → "Run workflow" on `main`.
   Without them the workflow skips (it still shows green): on 2026-10-13 the live database had only
   the initial schema, so account deletion (`20261012010000`) and the voucher-code lock
   (`20261013010000`) were merged but not live. The nightly runs don't apply migrations by hand.
2. **Production:** once sign-up with a code works on the preview, add `EXPO_PUBLIC_SUPABASE_URL` and
   `EXPO_PUBLIC_SUPABASE_ANON_KEY` (values in `scripts/vercel-build.sh`) for Production in the Vercel
   project settings, or ask a session to do it.

Not on Supabase yet (they show a message or the default photo instead): Google/Apple sign-in, photo
uploads from the device, account deletion. See `docs/ROADMAP.md`.
