# Landing page (draft)

Status: 17.10.2026 (end-of-week sprint), both steps done. The page is served at `/willkommen` (nightly preview now, https://hyveup.de/willkommen once "Nightly work" is merged); `noindex` stays until the legal review.

- Preview for the owner (private claude.ai page): https://claude.ai/artifact/5sdcR9BVPGRfhUibA9tUKG
- Source: `page.html` (copy, styles, script). `python3 marketing/landing/build.py [OUT_DIR]` writes
  `index.html` (standalone, `noindex`, images from `img/`) and, with `OUT_DIR`, a single-file copy with
  the images inlined (what the preview shows).

## What's on it

1. Hero for guests ("du"): "Was geht heute in München?", the map + deals promise, two app screenshots,
   an example Friday evening (marked as example).
2. Three steps: Karte öffnen, Event speichern, Deal sichern.
3. Deals: what they are, code only after "Voucher sichern", free for guests.
4. Für Veranstalter ("Sie"): the same four offers as the outreach one-pager (free listing in the start
   phase, own deal, measurable, zero effort) and "Gründungspartner werden".
5. Waitlist: role (guest or organizer, organizers also give their venue), e-mail, consent checkbox,
   short FAQ, launch "zum Sommersemester 2027", beta for people on the list.
6. Footer: Impressum, Datenschutz, Nutzungsbedingungen (links to the app's info pages).

Brand: violet `#620CF6` and Rubik, as in the app; works in light and dark mode and on phones.

## Step 2 (done 2026-10-17): the waitlist is real

How it works:

1. The form posts `{action: "join", email, role, organization, consent, consentVersion}` to the Edge
   Function `waitlist` (`supabase/functions/waitlist/`, logic in `handler.ts`).
2. The function asks the database (`waitlist_request()`, migration `20261017200000_waitlist.sql`)
   whether to send; if yes it e-mails a confirmation link through Brevo from `SMTP_SENDER_EMAIL`
   (noreply@hyveup.de). The answer is the same for new, waiting and already confirmed addresses.
3. The link opens `/willkommen?bestaetigen=<token>`; the page posts the token and shows the result.
   Every e-mail has `/willkommen?abmelden=<token>`, which asks once ("Ja, abmelden") and then
   deletes the entry. Links go to the page, not the function, so mail scanners can't confirm or
   unsubscribe anybody.

Limits: one e-mail per address every 10 minutes and 3 in total; 100 waitlist e-mails a day overall
(Brevo's free plan has 300 a day, shared with the sign-up codes); a hidden honeypot field; only the
hyve up origins may call the function from a browser. Unconfirmed entries are deleted after 30 days.

Deploying: the workflow "Supabase functions" deploys the function and sets its secrets (the same
`SMTP_*` GitHub secrets as the sign-up codes) when it changes on `main`; "Database migrations" adds
the table. Supabase blocks outgoing SMTP on port 587, so the function uses 465; if that ever fails,
create a Brevo API key and add it as the GitHub secret `BREVO_API_KEY` (then the HTTP API is used).

Reading the list: Supabase dashboard → Table editor → `waitlist` (only confirmed rows, `confirmed_at`
set, may receive the launch e-mail). The runs never send to the list.

Editing the page: change `page.html`, then `python3 marketing/landing/build.py` (writes `index.html`
and `public/willkommen/`) and commit both. Fonts: Rubik, Latin subset, in `fonts/` (OFL licence).

## Decisions for the owner

- [x] **Launch promise:** "zum Sommersemester 2027" with an earlier beta for the waitlist. Confirmed
  by the owner 2026-10-16.
- [x] **Domain:** hyveup.de (decided 2026-10-16, bought at INWX by the owner). Until it is connected
  the page goes to `/willkommen` on https://hyve-up.vercel.app.
- [x] **Founding partners:** free listing until at least the end of 2027 (decided 2026-10-16, see
  `marketing/outreach/README.md`). Update the "Kostenlos gelistet" box and the FAQ answer.

## Beta switch (prepared 2026-12-26)

The page has two versions in `page.html` (`<!--if waitlist-->…<!--else-->…<!--end-->`): the
waitlist for guests (now) and the quiet beta (`marketing/beta/announcement.md` §5): hero "Jetzt in
der Beta", store buttons and "Im Browser öffnen", nav "App laden", and the form below only for
organizers ("Ihre Events auf hyve up", role preset, "Eintragen"). The confirm and unsubscribe links
of the e-mails work in both. To switch on Thu 7 Jan:

1. Put the links into `stores.json` (`play`: https://play.google.com/…, `appStore`:
   https://apps.apple.com/…). With only the Play link the page says "fürs iPhone bald".
2. Optional: Apple's and Google's official German badges, unchanged, as `img/badges/app-store.svg`
   and `img/badges/google-play.png`; without them the buttons are plain text buttons.
3. `python3 marketing/landing/build.py`, commit with `public/willkommen/`, merge.

`__tests__/landing.test.ts` checks all three versions and that the hosted copy matches `stores.json`.
The hero's two phones show the partners' real events (from `marketing/store/capture.py`, 26 Dec).
