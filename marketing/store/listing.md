# Store listing (App Store and Google Play)

Stand: 18.10.2026 (growth run); 26.12.2026: screenshots with the partners' real events, deal lines
worded for the beta (no partner offers a deal yet), App Privacy / Data safety with the anonymous
usage steps and error reports. Draft for the owner; nothing is uploaded. Texts are German (the
app is German only). Character limits are checked by `check_listing.py` (run it after edits).

Screenshots: `screenshots/ios/` (JPEG, 1290 × 2796, iPhone 6.9"/6.7", the one size Apple requires) and
`screenshots/android/` (1080 × 1920, Play phone). Rebuild them with `capture.py` then `compose.py`
(see the end of this file).

---

## App Store (App Store Connect)

| Field | Limit | Text |
| --- | --- | --- |
| Name | 30 | `hyve up: Events in München` |
| Untertitel | 30 | `Partys, Konzerte & mehr heute` |
| Werbetext (promotional text, changeable any time) | 170 | `Neu in München: Partys, Konzerte, Quiz-Abende und Jam Sessions von heute auf einer Karte. Jetzt in der Beta, kostenlos und ohne Werbung.` |
| Keywords (comma-separated, no spaces) | 100 | `party,club,bar,konzert,festival,workshop,ausgehen,nachtleben,studenten,freigetränk,heute,wochenende` |
| Kategorie | | Primär: Unterhaltung · Sekundär: Lifestyle |
| Support-URL | | https://hyveup.de/willkommen |
| Marketing-URL | | https://hyveup.de/willkommen |
| Datenschutz-URL | | https://hyveup.de/info/datenschutz |
| Copyright | | `2026 Assylbek Bugybay` |

Words already in the name and subtitle (München, Events, Partys, Konzerte) count for search anyway, so
they are not repeated in the keywords.

### Beschreibung (App Store and Play, max. 4000)

```text
Was geht heute in München? hyve up zeigt dir alle Events in deiner Nähe auf einer Karte: Partys, Konzerte, Quiz-Abende, Jam Sessions, Workshops und mehr. Und wenn ein Veranstalter ein kleines Extra anbietet, sicherst du es dir mit einem Tipp.

KARTE STATT ENDLOS-FEED
Sieh auf einen Blick, was heute, morgen oder am Wochenende in deiner Nähe los ist. Filtere nach Kategorie, Datum und Preis und finde genau das Event, das zu dir passt.

DEALS, DIE SICH LOHNEN
Veranstalter können ihren Events ein kleines Extra mitgeben, zum Beispiel ein Freigetränk oder 2 für 1. Tippe auf "Voucher sichern" und zeig den Code an der Bar oder an der Tür.

ALLE INFOS AUF EINEN BLICK
Zeit, Ort, Preise für Studierende und alle anderen, Fotos und wer veranstaltet. Speichere Events mit einem Herz und teile sie mit deinen Freunden.

DEINE LIEBLINGSLOCATIONS
Jeder Club, jede Bar und jeder Veranstalter hat ein eigenes Profil mit allen kommenden Events. Verifizierte Veranstalter erkennst du am Haken.

FÜR VERANSTALTER
Club, Bar, Fachschaft oder Workshop-Studio? Erstelle ein Unternehmenskonto und stell deine Events in wenigen Minuten ein, mit Fotos, Preisen und einem eigenen Deal. Für unsere Gründungspartner ist das bis mindestens Ende 2027 kostenlos.

SICHER UNTERWEGS
Unpassende Inhalte kannst du direkt in der App melden und Veranstalter blockieren. hyve up ist für Personen ab 16 Jahren.

hyve up startet in München und wächst mit dir. Fragen oder Ideen? Schreib uns: kontakt@hyveup.de
```

### Neue Funktionen (first version)

```text
Die erste Version von hyve up: Events in München auf der Karte und in der Liste, Events speichern und teilen, Voucher sichern und als Veranstalter eigene Events einstellen.
```

### App-Datenschutz ("App Privacy" questionnaire) — what to answer

Based on what the app does today (check again before submitting):

| Data | Collected? | Linked to the person | Purpose | Tracking |
| --- | --- | --- | --- | --- |
| E-Mail-Adresse | Yes (account) | Yes | App functionality | No |
| Name, Benutzername | Yes (profile) | Yes | App functionality | No |
| Telefonnummer, Adresse | Companies only | Yes | App functionality | No |
| Geburtsdatum | Yes (minimum age) | Yes | App functionality | No |
| Fotos | Event images and profile picture people upload | Yes | App functionality | No |
| Ungefährer Standort | Yes: at sign-up the phone's position fills in the city, and only the city name is saved; the map uses the position on the device only | Yes | App functionality | No |
| Nutzerinhalte (events, reports) | Yes | Yes | App functionality | No |
| Gespeicherte Events, Voucher | Yes | Yes | App functionality | No |
| Produktinteraktion (Nutzungsdaten) | Yes: which of the fixed steps a visit reached (app opened, event opened, event saved, sign-up started …), with platform and signed in or not; a random visit id kept only in memory (Datenschutz section 5) | No | Analytics | No |
| Absturzdaten, sonstige Diagnosedaten | Yes: error message, stack, screen path, platform, app version (Datenschutz section 5) | No | App functionality | No |

No ads, no tracking SDKs and no third-party analytics, so no App Tracking Transparency prompt is
needed. The usage steps and error reports are our own and anonymous (no user id, IP or device id
stored), which is why they are "not linked" to the person; they must still be declared.

### Altersfreigabe (age rating questionnaire)

Answer honestly: alcohol is referenced often (deals like "Freigetränk"), the app has user-generated
content (organizers' events) with reporting and blocking, no unrestricted web access, no gambling.
Expect **16+ or 18+**; both fit the target group (18–30) and the minimum age of 16 in the terms.

### App Review notes (Apple)

```text
hyve up is an event discovery app for München (German UI).
Demo user account: <e-mail and password of a test account on the live backend>
Demo organizer account: <e-mail and password>
User-generated content: organizers publish events. Every event and organizer page has a flag button ("Melden") to report content; reporting also hides the event or blocks the organizer for that user. Reports are reviewed by the developer within 24 hours. Terms of use: https://hyveup.de/info/nutzungsbedingungen
Account deletion: Profil → Konto löschen.
```

The demo accounts must exist on the live (Supabase) backend before submitting; sign-up codes are
e-mailed, so Apple's reviewer needs a ready account.

---

## Google Play (Play Console)

| Field | Limit | Text |
| --- | --- | --- |
| App-Name | 30 | `hyve up: Events in München` |
| Kurzbeschreibung | 80 | `Partys, Konzerte, Quiz & Jam Sessions in München auf einer Karte. Kostenlos.` |
| Vollständige Beschreibung | 4000 | same as the App Store description above |
| Kategorie | | Unterhaltung (alternative: Lifestyle) |
| Tags | | Events, Nachtleben, Lokale Veranstaltungen (pick from Play's list) |
| E-Mail-Adresse | | kontakt@hyveup.de (shown publicly) |
| Website | | https://hyveup.de/willkommen |
| Datenschutzerklärung | | https://hyveup.de/info/datenschutz |

Graphics Play asks for besides the screenshots:

- **App-Symbol** 512 × 512 PNG: `graphics/play-icon-512.png` (the app icon, 32-bit PNG). (23.10.2026)
- **Feature-Grafik** 1024 × 500 (24-bit PNG, no transparency): `graphics/feature-graphic.png`
  (logo, "Was geht heute in München?", two app screens) or `graphics/feature-graphic-plain.png`
  (same text, no screens). Use the one **with screens**; switch to the plain one if the photo
  licences (see `marketing/video/README.md`) aren't settled by the time you upload. Text sits in the
  middle, away from the edges Play crops. Rebuild with `python3 marketing/store/graphics.py` after
  `compose.py`. (23.10.2026)

### Datensicherheit (Data safety form)

Same facts as the Apple table: personal info (name, e-mail, phone/address for companies, birth
date), approximate location (the city), photos, app activity (saved events, vouchers, reports) are collected for app functionality; app
interactions (the anonymous usage steps, purpose "Analytics") and crash logs / diagnostics (purpose
"App functionality") are collected too, not linked to an account,
not shared with third parties for their own purposes, encrypted in transit (HTTPS), and people can
delete their account in the app (Profil → Konto löschen). Account deletion URL for the form:
https://hyveup.de/info/datenschutz (section on deletion) until a dedicated page exists.

### Inhaltseinstufung (IARC questionnaire)

Category "Social / communication-free reference app" does not fit; choose "Alle anderen App-Typen".
Answer yes to references to alcohol and to user-generated content with moderation. Expect USK 16
or similar; fine for the target group.

### Closed test (personal developer account)

Before the first public release Google requires a closed test with at least 12 testers opted in for
14 days in a row. Start recruiting now (friends, the first waitlist sign-ups who agreed to test).

### Testers for the closed test: message to send (WhatsApp, Instagram DM)

Play adds testers by the e-mail address of their Google account (a list in the Play Console or a
Google Group), then sends them an opt-in link. Collect 15 to 20 names, so 12 still remain after
14 days. Ask now, send the link once the first build is in the closed test.

```text
Hey! Ich baue gerade hyve up, eine App für München: alle Partys, Konzerte und Workshops von heute auf einer Karte, dazu Deals wie ein Freigetränk. 🐝

Bevor sie in den Play Store darf, braucht Google 12 Leute, die sie 14 Tage lang testen. Hast du ein Android-Handy und Lust mitzumachen? Dauert 2 Minuten: Du schickst mir die Gmail-Adresse von deinem Handy, ich schicke dir den Link, du installierst die App und lässt sie einfach 14 Tage drauf. Feedback ist super, aber kein Muss.

Danke dir! 🙏
```

Track who agreed (name, Gmail address, date opted in) in a private list, not in this repo.

---

## Screenshots: what is shown and how to rebuild

| # | Screen | Caption |
| --- | --- | --- |
| 1 | Entdecke (feed): Seaside at Substanz | Was geht heute in München? · Partys, Konzerte, Quiz-Abende: alles an einem Ort |
| 2 | Karte, Listenansicht (Heute, Popular) | Heute, morgen, am Wochenende · Finde dein nächstes Event in deiner Nähe |
| 3 | Event page: Arcane Allies x Ubu.zip (Glockenbachwerkstatt) | Alles auf einen Blick · Zeit, Ort, Preis und Link zum Veranstalter |
| 4 | Organizer profile (Glockenbachwerkstatt) | Deine Lieblingsorte · Alle Events einer Location gesammelt |

Since 26.12.2026 the screens show the partners' real events (Substanz, Glockenbachwerkstatt; all
four partners agreed to being shown, `scripts/partner-events/events.json`) as a first visitor sees
them on Fri 8 Jan 2027 at 18:00, with no sample events. Decided (overrule if you like): the voucher
screen ("Freigetränk inklusive") is gone, because no partner offers a deal yet and Apple and Google
expect screenshots to show what people will really find; it comes back once a partner has a deal.
Another day: `python3 marketing/store/capture.py 2027-01-15`.

```bash
EXPO_OFFLINE=1 npx expo export -p web --output-dir dist
python3 marketing/store/capture.py    # raw screens from the web build (partners' events, as a guest)
python3 marketing/store/compose.py    # framed images with captions
```

Known gaps (fix before the real upload):

- **The map itself is missing:** map tiles can't load in the cloud workspace, so the map screen
  is blank there. Take that screenshot on a phone (or from https://hyveup.de) and add it as #2.
- ~~Sample data~~ (done 26.12.2026: real partner events; the photos are the app's own, no partner
  logos used).
- Web build in a phone-sized browser, not the native app; status bar and fonts differ slightly.
  Good enough for TestFlight and the Play closed test; re-shoot from the native build for launch.
