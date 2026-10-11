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

1. **E-mail codes** (about 3 minutes). The app asks for a 6-digit code, not a link.
   *Authentication → Emails → Templates*:
   - *Confirm signup*, subject `Dein Bestätigungscode für hyve up`, body:
     `<p>Hallo!</p><p>Dein Bestätigungscode für hyve up: <b>{{ .Token }}</b></p><p>Der Code ist eine Stunde gültig.</p>`
   - *Reset Password*, subject `Dein Code für ein neues Passwort`, body:
     `<p>Dein Code für ein neues Passwort bei hyve up: <b>{{ .Token }}</b></p><p>Wenn du das nicht warst, ignoriere diese E-Mail.</p>`
   *Authentication → Sign In / Providers → Email*: "Confirm email" on, "Email OTP Length" 6.
2. **Sender:** the built-in sender only reaches members of the Supabase organization (2 e-mails per
   hour), so for now only your own address can sign up. Before inviting testers, add an SMTP sender
   (for example Brevo, EU) in *Authentication → Emails → SMTP Settings*.
3. **Automatic migrations** (optional, for future database changes): GitHub repository secrets
   `SUPABASE_PROJECT_ID` = `cgdslqefwhxfoqtcrktp`, `SUPABASE_DB_PASSWORD` (Database settings → reset
   if unknown) and `SUPABASE_ACCESS_TOKEN` (Account → Access Tokens). Until then the nightly runs
   apply new migrations with the Supabase connector.
4. **Production:** once sign-up with a code works on the preview, add `EXPO_PUBLIC_SUPABASE_URL` and
   `EXPO_PUBLIC_SUPABASE_ANON_KEY` (values in `scripts/vercel-build.sh`) for Production in the Vercel
   project settings, or ask a session to do it.

Not on Supabase yet (they show a message or the default photo instead): Google/Apple sign-in, photo
uploads from the device, account deletion. See `docs/ROADMAP.md`.
