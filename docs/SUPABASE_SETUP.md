# Connecting Supabase

The app runs on sample data until these steps are done. Everything here happens in the Supabase and
Vercel dashboards; no code changes are needed.

1. **Create the project** in region **Central EU (Frankfurt)**.
2. **Database:** the GitHub Action (coming next) applies `supabase/migrations/`. Until then, paste
   `supabase/migrations/20261010150000_initial_schema.sql` into the SQL editor and run it, then
   `supabase/seed.sql` for the sample events.
3. **E-mail codes:** the app asks for a 6-digit code, not a link. In *Authentication → Email
   Templates*, put the code into the templates:
   - *Confirm signup*: `Dein Bestätigungscode für hyve up: {{ .Token }}`
   - *Reset Password*: `Dein Code für ein neues Passwort: {{ .Token }}`
   - *Change Email Address* may keep its link.
   In *Authentication → Providers → Email*: "Confirm email" on, "Email OTP Length" 6.
4. **Sender:** the built-in sender only reaches your team (2 e-mails per hour). Before inviting
   testers, add an SMTP sender (for example Brevo, EU) in *Authentication → SMTP Settings*.
5. **Connect the app:** in Vercel (project `hyve-up`, *Settings → Environment Variables*) add
   `EXPO_PUBLIC_SUPABASE_URL` (Project URL) and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (anon / publishable
   key) for Production and Preview, then redeploy. Both values are public by design. Never put the
   service-role key into the app or into Vercel.

Not yet on Supabase (they show a message or the default photo instead): Google/Apple sign-in, photo
uploads from the device, account deletion. See `docs/ROADMAP.md`.
