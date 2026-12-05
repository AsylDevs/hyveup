# Impressum, Datenschutz und Nutzungsbedingungen: Entwurf und Checkliste

Stand: 12.10.2026 (growth run). The texts live in `src/content/legal.ts` and are shown in the app under
Profil → Datenschutz / Impressum / Nutzungsbedingungen (`/info/datenschutz`, `/info/impressum`,
`/info/nutzungsbedingungen`). They are drafts written for
the app as it is built today, not legal advice. Have them checked before the public launch (a lawyer,
or compare with a generator such as eRecht24 / Datenschutz-Generator.de).

## 1. Fill in (owner)

All in the `company` block at the top of `src/content/legal.ts`, so both pages stay consistent.

**Not founded yet (now):** the founder runs hyve up as a private person.

- [x] Full name (`name` and `representative`): Assylbek Bugybay (13.10.2026; spelling as on the ID)
- [x] Street and postcode where post reaches you (no P.O. box; a paid "ladungsfähige Anschrift" /
      c/o business address service is fine if you don't want your home address public):
      Apianstraße 7, 85774 Unterföhring (13.10.2026; check 7 vs. 7a/7b, the complex has several
      house numbers, and that your name is on the mailbox)
- [x] E-mail and phone number (a second fast contact channel besides e-mail is required): e-mail
      asylbekbug@gmail.com (13.10.2026), phone +49 1521 0689361 (14.10.2026; a mobile number is
      fine, it should be reachable or have a voicemail)
- Leave `legalForm`, `register` and `vatId` empty: the pages then drop those sections.

**After founding (UG/GmbH):** company name, `legalForm`, managing director as `representative`,
`register` (court and number) and `vatId` if you have one.

## 2. Check (owner or lawyer)

- [x] **Vercel:** DPA accepted (owner, 18.11.2026, commit "DPAs signed"). Log retention in the
      Datenschutz: runtime logs 1 hour on Hobby (vercel.com/docs/observability/limits-and-pricing).
      (26.11.2026)
- [x] **Supabase:** DPA signed (owner, 18.11.2026); region Frankfurt. Logs kept 1 day on the Free
      plan (supabase.com/docs/guides/observability/logs). Contracting entity left as Supabase Inc.,
      Singapore; compare with the signed DPA when you have it open. (26.11.2026)
- [x] **E-mail sender** (section 6): Brevo, entered as Sendinblue SAS, 9-17 rue Salneuve, 75017 Paris
      (the contracting entity in Brevo's terms; Brevo GmbH in Berlin signs for users incorporated in
      Germany, so switch after founding). Brevo's DPA is Appendix 3 of its terms, so it applies
      without a separate signature. (13.10.2026)
- [x] **OpenFreeMap** (section 9): Hyperknot Software Kft., Hungary (openfreemap.org/privacy: no IP
      addresses in access logs, error logs deleted after 7 days). (26.11.2026)
- [x] **Photon address search** (Datenschutz section 9, added 2026-10-23): komoot GmbH, Kienberger Allee 4, 12529 Schönefeld (komoot.com/imprint, 26.11.2026; komoot left Potsdam). A lawyer may still say whether a note is enough or a DPA is needed. Photon is a free public service with a fair-use limit; if it gets too slow or blocks us, switch to a self-hosted Photon or a paid geocoder (only `src/lib/places.ts` changes).
- [ ] **Minimum age 16** (section 12): fine for 18–30 target group; the sign-up already asks for the birthday.
- [x] **Reports ("Melden", Datenschutz section 4, Nutzungsbedingungen section 7, added 18.10.2026):**
      how long reports are kept after the decision (decided 26.11.2026: six months, the same as
      the DSA objection period in the Nutzungsbedingungen); the reporter's
      name and e-mail come from the account, which Art. 16 DSA asks for.
- [x] **Account deletion** (section 11): in the app under Profil → „Konto löschen“ (12.10.2026).

## 3. Nutzungsbedingungen (draft 12.10.2026): what to decide and check

What the draft covers, and why:

| Section | Why it is there |
| --- | --- |
| 1. Was hyve up ist | hyve up only lists; the contract for an event or a deal is between guest and organizer, so hyve up is not liable for events |
| 2. Konto | Minimum age 16 (same as Datenschutz), true data, one account per person, verification of companies |
| 3./4. Regeln | Forbidden content (App Store guideline 1.2 for user content), organizer duties: correct prices incl. VAT (PAngV), image rights, **Jugendschutz for alcohol deals** (beer/wine 16+, spirits 18+), licence to show events in the app and in weekly social posts |
| 5. Deals | One claim per person, the organizer must honour a valid deal, not transferable |
| 6. Reihenfolge | P2B Regulation Art. 5: organizers must know how events are ranked (today: date and time) |
| 7. Melden und Moderation | Digital Services Act: notice-and-action (Art. 16), statement of reasons (Art. 17), contact point (Art. 11/12), content moderation rules in the terms (Art. 14) |
| 8. Kündigung | In-app deletion; 30 days' notice and reasons for organizers (P2B Art. 4) |
| 10. Haftung | Standard German consumer-safe liability clause (§ 309 Nr. 7 BGB) |
| 11. Änderungen | 15 days' notice (P2B Art. 3), with the right to leave; no paid features without consent |

To decide (owner):

- [x] **Publishing before verification** (section 2): yes, companies publish right away; only the
      check waits for verification. Section 2 reserves the switch to "only after verification" with
      15 days' notice. (13.10.2026)
- [ ] **Social posts with organizers' photos** (section 4): the draft lets organizers object any time.
      Fine for the content plan; ask partners anyway when you feature them.
- [ ] **Consumer arbitration** (section 12): "we don't take part" is the usual choice for small companies.

To check (lawyer, before launch):

- [ ] The whole text, especially liability (10), the change clause (11) and the DSA wording (7).
- [ ] Whether a separate "Veranstalter-Bedingungen" for business users is better once paid extras exist.

Still missing in the app (product roadmap):

- [x] **Accept the terms at sign-up** (2026-10-13): a line under "Weiter" on the step that creates
      the account, "Mit der Registrierung akzeptierst du unsere Nutzungsbedingungen. Wie wir deine
      Daten verarbeiten, steht in der Datenschutzerklärung." (companies: "Sie"), both linked. The
      Datenschutz is only pointed to, not "accepted": the account rests on Art. 6 Abs. 1 lit. b DSGVO,
      not on consent. The account stores the accepted terms version (`termsVersion` in
      `src/content/legal.ts`; change it when the terms change). The Figma frames have no such line;
      it uses the small muted style of the login footer. Ask the lawyer whether this is enough.
- [ ] **Report button on events and organizers** ("Melden"): Apple (guideline 1.2) and Google Play
      require a way to report objectionable user content and to block abusive users before they
      approve an app with user-generated content. Today reports go by e-mail only.

## 4. Add when the service is introduced

Each needs its own section in the Datenschutzerklärung *before* it goes live:

- PostHog (analytics, EU Cloud) — needs consent (banner on the web), § 25 Abs. 1 TDDDG. Not used
  for now: since 2026-11-30 our own anonymous funnel in Supabase counts the steps (Datenschutz
  section 5, "Nutzungsstatistik"; nothing stored on the device, so no consent banner). Worth a
  line in the lawyer's check.
- Sentry (error reporting) — legitimate interest, EU region. Not used for now: our own anonymous
  reporter (Datenschutz section 5, "Fehlerberichte"). Since 2026-12-05 the iOS/Android app keeps a
  small note on the device (open on screen or not, last screen, version) to notice a native crash
  at the next start; section 10 counts it as strictly necessary for a working app (§ 25 Abs. 2
  Nr. 2 TDDDG). Worth a line in the lawyer's check; if the lawyer disagrees, it can be switched
  off in one place (`sessionNote` in `src/lib/useErrorReporting.ts`).
- Push notifications (Expo / Apple / Google)
- Google / Apple sign-in
- Waitlist form on the landing page
- Instagram / TikTok links (plain links are fine; embedded posts need consent)

## 5. Where the pages must be reachable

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
- Nutzungsbedingungen: DSA (Regulation (EU) 2022/2065) Art. 11, 12, 14, 16, 17 apply to every hosting
  service incl. small ones; Art. 20 ff. (internal complaint system etc.) don't apply to micro and small
  enterprises (Art. 19). P2B Regulation (EU) 2019/1150 Art. 3 (15 days' notice), 4 (reasons for
  restriction), 5 (ranking) apply to services for business users; internal complaints and mediators
  (Art. 11, 12) are not required for small enterprises. JuSchG § 9: beer, wine and sparkling wine from
  16, spirits and drinks containing spirits from 18.
