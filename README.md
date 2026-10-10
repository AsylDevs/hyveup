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

## What's in it

| Screen | Route | Figma frame |
| --- | --- | --- |
| Splash ("bee ready") | `src/app/index.tsx` | Splash |
| Onboarding (2 slides) | `src/app/onboarding.tsx` | Login › "Los geht's" |
| Login, Google/Apple buttons | `src/app/login.tsx` | Login › "Welcome Hyvers!" |
| Registration (User & Unternehmen) | `src/app/register/[step].tsx` | Profil anlegen → … → Willkommen; Kontaktdaten → Zugangsdaten → Vielen Dank |
| Password reset | `src/app/password/[step].tsx` | Passwort vergessen? / Code eingeben / Neues Passwort erstellen |
| **Karte**: map with pins, card carousel (with category badge), filter sheet, list view | `src/app/(tabs)/karte.tsx` | Map, Map List |
| **Entdecke**: full-screen vertical feed | `src/app/(tabs)/entdecke.tsx` | Discover |
| **Erstelle**: create event form | `src/app/(tabs)/erstelle.tsx` | Create Event |
| **Profil**: user profile, or the organizer profile for company accounts | `src/app/(tabs)/profil.tsx` | Profil, Club N! |
| Event detail + deal voucher | `src/app/event/[id].tsx` | Event |
| Organizer profile with its events | `src/app/organizer/[id].tsx` | Club N! |
| Edit profile / company contact details | `src/app/profile-edit.tsx` | Persönliche Daten, Kontaktdaten |

**Demo logins** (any password with 4+ characters): any e-mail opens the user profile "Emma";
`info@club-n.de` opens the company account of the organizer **Club N!** with its events.

Supporting code:

- `src/theme`: colors (primary `#620CF6`), Rubik font names, radii and shadows taken from Figma
- `src/components`: UI kit (buttons, inputs, chips), search bar, floating tab bar, event cards, bottom sheet, filter sheet, range slider
- `src/components/EventMap.tsx` / `EventMap.web.tsx`: `react-native-maps` on phones, MapLibre with OpenFreeMap tiles on the web (no API key)
- `src/data/events.ts`: typed event model and sample events in München
- `src/store/app.ts`: app state (Zustand) for auth, the registration draft, filters, likes and created events
- Logo and splash artwork are the vector exports from the previous Android app (`AsylDevs/HiveUpFrontend`)

## Not done yet

- **Backend:** login, registration and events are mocked in `src/store/app.ts` and `src/data/events.ts`. Swap those for calls to the Hyve Up API.
- **Images:** the sample event photos are low-resolution crops of the Figma renders. Replace them with real exports or API images.
- **Persistence:** state resets on reload. Add secure storage for the session.
- **Organizer logos:** organizers show their initials in a round badge until real logos come from the API.
- **Native maps:** Android needs a Google Maps API key in `app.json` (`android.config.googleMaps.apiKey`) for production builds.
- **Legal texts:** Datenschutz and Impressum are placeholders.
