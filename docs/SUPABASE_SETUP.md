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

1. **E-mail codes.** The app asks for a 6-digit code, not a link. The templates live in
   `supabase/auth/` and `.github/workflows/supabase-auth.yml` applies them through the Management
   API whenever they change. It needs one GitHub secret, `SUPABASE_ACCESS_TOKEN` (Supabase → Account
   → Access Tokens → Generate new token; GitHub → Settings → Secrets and variables → Actions → New
   repository secret). Until then the job only leaves a notice.
2. **Sender:** the built-in sender only reaches members of the Supabase organization (2 e-mails per
   hour), so for now only your own address can sign up. Before inviting testers, add an SMTP sender
   (for example Brevo, EU) in *Authentication → Emails → SMTP Settings*.
3. **Automatic migrations** (optional, for future database changes): besides the access token
   above, the secrets `SUPABASE_PROJECT_ID` = `cgdslqefwhxfoqtcrktp` and `SUPABASE_DB_PASSWORD`
   (Database settings → reset if unknown). Until then the nightly runs
   apply new migrations with the Supabase connector.
4. **Production:** once sign-up with a code works on the preview, add `EXPO_PUBLIC_SUPABASE_URL` and
   `EXPO_PUBLIC_SUPABASE_ANON_KEY` (values in `scripts/vercel-build.sh`) for Production in the Vercel
   project settings, or ask a session to do it.

Not on Supabase yet (they show a message or the default photo instead): Google/Apple sign-in, photo
uploads from the device, account deletion. See `docs/ROADMAP.md`.
