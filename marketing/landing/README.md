# Landing page (draft)

Status: 16.10.2026 (growth run), step 1 of 2 done. Nothing is online; the page is not linked from the app.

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

## Step 2 (next): make the waitlist real and put the page online

- Database: new migration with a `waitlist` table (email, role, organization, consent text version,
  created_at, confirmed_at); `anon` may only insert (RLS, no select), one row per e-mail; database tests.
- Double opt-in: a confirmation e-mail through the existing Brevo sender before the address counts
  (needed under § 7 UWG for later e-mails), and an unsubscribe link in every e-mail.
- Datenschutz: add a "Warteliste" section (purpose, legal basis Art. 6 (1) a DSGVO, deletion when
  the person unsubscribes or after launch).
- Hosting: the app owns `/` on hyve-up.vercel.app. Until there is a domain, serve the page at
  `/willkommen` (static file in `public/`); with a domain, the landing page takes the root and the
  web app moves to `app.<domain>` or `/app`.
- Keep `noindex` until the legal review is done (see the roadmap).

## Decisions for the owner

- [x] **Launch promise:** "zum Sommersemester 2027" with an earlier beta for the waitlist. Confirmed
  by the owner 2026-10-16.
- [ ] **Domain:** not a priority for now (owner, 2026-10-16); buy only when he says so. Checked
  2026-10-16: hyveup.app and hyve-up.de are both free; hyveup.app costs 9.99 USD the first year and
  15 USD a year after that through Vercel (which can't sell .de). Until then the page goes to
  `/willkommen` on hyve-up.vercel.app.
- [x] **Founding partners:** free listing until at least the end of 2027 (decided 2026-10-16, see
  `marketing/outreach/README.md`). Update the "Kostenlos gelistet" box and the FAQ answer.
