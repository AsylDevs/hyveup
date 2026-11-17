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
  because the project default was 8 and the app's code fields take 6 digits. Since 2026-10-16 the domain
  `hyveup.de` is authenticated in Brevo (brevo-code, DKIM and DMARC records at INWX) and the sender
  "hyve up <noreply@hyveup.de>" is verified there. `SMTP_SENDER_EMAIL` holds
  `noreply@hyveup.de` (set by the owner; sessions may not write secrets), applied by run #5 of
  "Supabase auth settings" on 2026-10-16. Before, the sender was a Gmail address, which Brevo can't
  authenticate, so recipients saw a brevosend.com address.

## Still to do (owner, in the dashboard)

1. [x] **Automatic migrations** (done 2026-10-16): the secrets `SUPABASE_PROJECT_ID` and
   `SUPABASE_DB_PASSWORD` are set, and the first manual run of "Database migrations" applied
   account deletion (`20261012010000`) and the voucher-code lock (`20261013010000`). From now on the
   workflow runs **by itself** whenever a merge into `main` brings a new file in
   `supabase/migrations/`; nobody needs to press "Run workflow". The database password lives only in
   that GitHub secret; if it is ever needed again, reset it in Database settings and update the
   secret. The nightly runs still never apply migrations by hand.
2. **Production:** once sign-up with a code works on the preview, add `EXPO_PUBLIC_SUPABASE_URL` and
   `EXPO_PUBLIC_SUPABASE_ANON_KEY` (values in `scripts/vercel-build.sh`) for Production in the Vercel
   project settings, or ask a session to do it.

Not on Supabase yet: Google/Apple sign-in. On Supabase the login screen hides both buttons until
`EXPO_PUBLIC_AUTH_PROVIDERS` (e.g. `google,apple`) is set at build time (Vercel/EAS); on iOS Google
only shows together with Apple (`src/lib/socialLogin.ts`). The mock keeps both (demo logins). Set
the variable only once the providers really work. See `docs/ROADMAP.md`.
