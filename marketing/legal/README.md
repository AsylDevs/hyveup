# Impressum und Datenschutz: Entwurf und Checkliste

Stand: 11.10.2026 (growth run). The texts live in `src/content/legal.ts` and are shown in the app under
Profil → Datenschutz / Impressum (`/info/datenschutz`, `/info/impressum`). They are drafts written for
the app as it is built today, not legal advice. Have them checked before the public launch (a lawyer,
or compare with a generator such as eRecht24 / Datenschutz-Generator.de).

## 1. Fill in (owner)

All in the `company` block at the top of `src/content/legal.ts`, so both pages stay consistent.

**Not founded yet (now):** the founder runs hyve up as a private person.

- [ ] Full name (`name` and `representative`)
- [ ] Street and postcode where post reaches you (no P.O. box; a paid "ladungsfähige Anschrift" /
      c/o business address service is fine if you don't want your home address public)
- [ ] E-mail and phone number (a second fast contact channel besides e-mail is required)
- Leave `legalForm`, `register` and `vatId` empty: the pages then drop those sections.

**After founding (UG/GmbH):** company name, `legalForm`, managing director as `representative`,
`register` (court and number) and `vatId` if you have one.

## 2. Check (owner or lawyer)

- [ ] **Vercel:** accept the DPA in the Vercel account; check the address and the log retention period.
- [ ] **Supabase:** sign the DPA (Dashboard → Organization → Legal Documents); check the contracting
      entity and address; region Frankfurt.
- [ ] **E-mail sender** (section 6): put in the real provider once chosen (Brevo suggested) and sign its DPA.
- [ ] **OpenFreeMap** (section 8): operator and seat; alternatively self-host the tiles later.
- [ ] **Minimum age 16** (section 12): fine for 18–30 target group; the sign-up already asks for the birthday.
- [ ] **Nutzungsbedingungen (AGB)** don't exist yet; section 3 refers to them. Needed before launch too
      (rules for organizers' content, deals, account deletion). Next growth step.
- [ ] **Account deletion** (section 11): the in-app button is on the product roadmap (section 4);
      until then deletion by e-mail.

## 3. Add when the service is introduced

Each needs its own section in the Datenschutzerklärung *before* it goes live:

- PostHog (analytics, EU Cloud) — needs consent (banner on the web), § 25 Abs. 1 TDDDG
- Sentry (error reporting) — legitimate interest, EU region
- Push notifications (Expo / Apple / Google)
- Google / Apple sign-in
- Waitlist form on the landing page
- Instagram / TikTok links (plain links are fine; embedded posts need consent)

## 4. Where the pages must be reachable

The Impressum must be reachable "easily and directly" from every page of the public website and the
store listings. Today the app links them only from Profil (after login). Before the web version goes
public: link both from the login/onboarding screen footer and from the landing page, and enter the
Datenschutz URL in App Store Connect and the Play Console.

## Facts used

- § 5 DDG (Digitale-Dienste-Gesetz, replaced § 5 TMG in May 2024); § 18 Abs. 2 MStV for editorial content.
- The EU online dispute resolution platform (OS-Plattform) was shut down on 20 July 2025, so the old
  ODR link is no longer required and has been left out (IHK, Händlerbund).
- § 25 TDDDG (formerly TTDSG) for storage on the device; local storage of the login is "strictly necessary".
- Supervisory authority for private companies in Bavaria: BayLDA, Promenade 18, 91522 Ansbach.
- Rubik fonts are bundled with the app (no Google Fonts request); the location is only turned into a city on the device.
