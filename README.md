# hyve up

Event discovery app for iOS, Android and the web, built with **Expo (React Native + TypeScript)** and **Expo Router**.
The UI follows the "Finaler Entwurf" frames in the Hyve Up Figma file.

## Run it

```bash
npm install
npx expo start          # press i (iOS), a (Android) or w (web); or scan the QR code with Expo Go
```

- **Phone:** install **Expo Go** from the App Store / Play Store and scan the QR code from `npx expo start`.
- **Web:** `npx expo start --web`, or build static files with `npx expo export -p web` (output in `dist/`).
- **Store builds:** `npx eas-cli@latest build -p ios|android` (no Xcode/Android Studio needed).

Checks before committing:

```bash
npx tsc --noEmit
npx expo lint
```

## Hosting

The web version deploys to **Vercel** from GitHub (`vercel.json`): `main` goes to production at
https://hyve-up.vercel.app, the `nightly` branch and pull requests get preview links.
Build: `expo export -p web`, output `dist/`.

## What's in it

| Screen | Route | Figma frame |
| --- | --- | --- |
| Splash ("bee ready") | `src/app/index.tsx` | Splash |
| Onboarding (2 slides; iOS/Android only: a first visit on the web opens the map as a guest) | `src/app/onboarding.tsx`, `src/app/index.tsx` | Login › "Los geht's" |
| Login, Google/Apple buttons, "Ohne Konto umsehen" (guests see map, feed and event pages; saves stay on the device and move into the account at login; vouchers, Erstelle and Profil ask to log in and come back) | `src/app/login.tsx`, `src/components/SignInPrompt.tsx` | Login › "Welcome Hyvers!" (the guest link and the Erstelle/Profil prompts need a design check) |
| Registration (User & Unternehmen) | `src/app/register/[step].tsx` | Profil anlegen → … → Willkommen; Kontaktdaten → Zugangsdaten → Vielen Dank |
| Link for organizers | `src/app/veranstalter.tsx` | hyveup.de/veranstalter opens the company sign-up (Kontaktdaten) directly |
| Password reset | `src/app/password/[step].tsx` | Passwort vergessen? / Code eingeben / Neues Passwort erstellen |
| **Karte**: map with pins (overlapping ones merge into a bubble with the count), card carousel (with category badge), filter sheet, list view | `src/app/(tabs)/karte.tsx` | Map, Map List |
| **Entdecke**: full-screen vertical feed | `src/app/(tabs)/entdecke.tsx` | Discover |
| **Erstelle**: create event form with address search (form in `src/components/EventForm.tsx`, search in `src/lib/places.ts`) | `src/app/(tabs)/erstelle.tsx` | Create Event |
| Edit or delete an own event (pencil on the event page) | `src/app/event-edit/[id].tsx` | Create Event (same form) |
| Copy an own event as a new one, a week later ("Als neues Event kopieren" in Bearbeiten, or the copy button on the company Profil cards) | `src/app/event-copy/[id].tsx` | Create Event (same form) |
| **Profil**: user profile (with "Feedback senden"), or the organizer profile for company accounts (with saves and claimed vouchers per event) | `src/app/(tabs)/profil.tsx` | Profil, Club N! |
| Event detail + deal voucher, "Melden" (report, hide), pencil on own events | `src/app/event/[id].tsx` | Event |
| Organizer profile with its events, "Melden" (report, block); a person's own events with their numbers and the copy button (Profil → Meine Events) | `src/app/organizer/[id].tsx` | Club N! (the person's version needs a design check) |
| Edit profile / company contact details | `src/app/profile-edit.tsx` | Persönliche Daten (with profile picture), Kontaktdaten (with logo) |
| Delete account (type LÖSCHEN to confirm) | `src/app/account-delete.tsx` | none (built from the form screens; needs a design check) |
| Hidden events and blocked organizers, to undo (Profil → Ausgeblendet & blockiert) | `src/app/hidden.tsx` | none (built from the Profil list style; needs a design check) |
| Verwaltung for the hyve up team (Profil → Verwaltung): companies to verify, reports to decide (a reported event can be deleted there), a welcome mail with the door note once a company has an event, each partner's week with the Monday mail ready to open, numbers | `src/app/verwaltung.tsx` | none (team-only, built from the form and card styles) |
| Event eintragen for an organizer without an account (Verwaltung → Veranstalter): the Erstelle form, published under that organizer | `src/app/verwaltung-event/[id].tsx` | none (team-only, the Erstelle form) |
| Saved events and claimed vouchers with their codes (Profil → Gespeichert & Voucher) | `src/app/saved.tsx` | none (built from the deal box and organizer event cards; needs a design check) |

**Demo logins** (mock backend only: local builds, CI and the smoke test without the Supabase
settings; hyveup.de runs on real accounts since 2026-11-18; any password with 4+ characters): any e-mail opens the user profile "Emma";
`info@club-n.de` opens the company account of the organizer **Club N!** with its events.

Supporting code:

- `src/theme`: colors (primary `#620CF6`), Rubik font names, radii and shadows taken from Figma
- `src/components`: UI kit (buttons, inputs, chips), search bar, floating tab bar, event cards, bottom sheet, filter sheet, range slider
- `src/components/EventMap.tsx` / `EventMap.web.tsx`: `react-native-maps` on phones, MapLibre with OpenFreeMap tiles on the web (no API key)
- `src/data/events.ts`: typed event model and sample events in München
- `src/store/app.ts`: app state (Zustand) for auth, the registration draft, filters, likes and created events
- Logo and splash artwork are the vector exports from the previous Android app (`AsylDevs/HiveUpFrontend`)

## Working on it

- `docs/ROADMAP.md`: what gets built next, and what only the owner can do (accounts, keys, texts).
- `docs/NIGHTLY_LOG.md`: what each nightly run changed.
- `CLAUDE.md`: commands, gotchas and conventions for working on the code.
- `python3 scripts/smoke.py` walks the main flows in a headless browser against the web build and runs an axe-core accessibility check (WCAG 2.1 AA) on the main screens.
- The workflow "Live check" (`scripts/live_check.py`) checks the web app and database against the live
  Supabase project every day: what visitors can read, and the signed-in flows (sign-up, voucher,
  Erstelle, password reset, account deletion) with throwaway accounts it removes again.
- `npm run test:db` checks the Supabase schema in `supabase/` (PGlite with PostGIS, no Docker needed).
- `scripts/build-preview.sh` builds the shared web preview.

Main gaps today: the app runs on mock data until a Supabase project is connected (schema in
`supabase/`, client in `src/api/supabase.ts`, steps in `docs/SUPABASE_SETUP.md`), Android release builds need a Google Maps key, and
Datenschutz, Impressum and Nutzungsbedingungen have the owner's details but still need a legal
review before launch (`marketing/legal/README.md`).
