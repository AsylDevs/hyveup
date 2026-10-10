# hyve up: notes for Claude

Read `AGENTS.md` as well (Expo rules). This file covers the project specifics.

## What this is

- Event discovery app with a German UI for iOS, Android and the web. Expo SDK 57, React Native 0.86,
  React 19, TypeScript, Expo Router (routes in `src/app/`), React Compiler and typed routes enabled.
- **Design source of truth:** Figma file `7U44vCqESNlZhMEAMaZpP9` ("Design" by Nisa-Meryem Çekmeci).
  Only the frames in the **"Finaler Entwurf"** row count. The Figma MCP is rate-limited (Starter plan)
  and unattended runs cannot open Figma, so don't redesign screens: reuse the existing components and
  tokens in `src/theme`, and note design questions in `docs/ROADMAP.md` under "Needs the owner".
- **Data:** mocked in `src/store/app.ts` (Zustand) and `src/data/events.ts`. Backend plan: Supabase in
  the EU (Frankfurt), see `docs/ROADMAP.md`. The old Spring Boot repo `AsylDevs/HiveUpBackend` is not
  used.

## Layout

| Path | What |
| --- | --- |
| `src/app/` | Screens: splash, onboarding, login, `register/[step]`, `password/[step]`, tabs (`karte`, `entdecke`, `erstelle`, `profil`), `event/[id]`, `organizer/[id]`, `profile-edit`, `info/[page]` |
| `src/components/` | UI kit (`ui.tsx`), `FormStep`, `VerifyCode`, `WelcomeScreen`, `EventCards`, `Organizer`, maps, sheets, filter |
| `src/theme/` | Colors (primary `#620CF6`), Rubik font names, radii, shadows |
| `assets/images/events/` | Original 1080 px photos from Figma (party, concert, workshop, dancing), Club N! logo, avatars |
| `scripts/smoke.py` | Playwright smoke test of the main flows against the web build |
| `scripts/build-preview.sh` | Builds the shared web preview into `preview/` |
| `docs/ROADMAP.md` | Prioritised backlog: what to build next, and what needs the owner |
| `docs/NIGHTLY_LOG.md` | What each nightly run did |

## Commands

```bash
npm install
EXPO_OFFLINE=1 EXPO_NO_DEPENDENCY_VALIDATION=1 npx expo install <pkg>   # api.expo.dev is blocked in the cloud workspace
npx tsc --noEmit                                                       # typecheck
CI=1 EXPO_OFFLINE=1 npx expo lint                                      # lint (react-hooks refs / set-state-in-effect rules are on)
EXPO_OFFLINE=1 npx expo export -p web --output-dir dist                # web build
python3 scripts/smoke.py [--shots DIR]                                 # smoke test (needs the web build)
```

`npm run check` runs typecheck and lint; `npm run smoke` the smoke test.

## Gotchas

- `maplibre-gl` must stay on v5: v6's ESM worker fails under Metro. Maps: `EventMap.tsx` (native,
  react-native-maps) and `EventMap.web.tsx` (MapLibre + OpenFreeMap). Map tiles are blocked from the
  cloud shell, so web maps show the plain fallback there; that is expected.
- On the web, tab screens stay mounted, so a button text can exist several times in the DOM. In
  Playwright click the top-most copy (`click_top` in `scripts/smoke.py`).
- figma.com, map tiles and most websites are blocked from the cloud shell; npm and GitHub work.
- Copy is German. Company-facing screens use "Sie", user-facing screens "du".
- Demo logins (mock): any e-mail opens the user Emma; `info@club-n.de` opens the company Club N!.

## Hosting (Vercel)

The web version is hosted on Vercel, connected to this GitHub repo. `vercel.json` holds the build
(`expo export -p web` into `dist/`, single-page rewrites, long caching for hashed files).
Pushes to `main` deploy to production; every other branch (for example `nightly`) and every pull
request gets its own preview deployment, and Vercel posts the link on the pull request. Environment
variables such as `EXPO_PUBLIC_SUPABASE_URL` are set in the Vercel project settings and are baked
in at build time.

## Shared web preview

The owner looks at https://claude.ai/artifact/SA7WuWU3F5pLv4Y8Rbq3mM. To update it:

1. `scripts/build-preview.sh`, which writes `preview/hyve-up.html`, its files and `preview-files.json`.
2. Artifact tool `read` on that URL, then `list` with `scope: "files"`.
3. Artifact `publish` with `url` = that URL, `file_path` = `<repo>/preview/hyve-up.html`,
   `root` = `<repo>/preview`, `files` = the map from `preview-files.json` plus `null` for every
   published path that is not in the new build (old hashed bundles and images).

## Conventions

- Before committing: typecheck, lint, web export and smoke test must all pass.
- Small, focused commits with clear messages. Update the README screen table when screens change and
  keep `scripts/smoke.py` in sync with the flows.
- Never commit secrets. The Supabase project URL and anon key are public by design
  (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`); service-role keys, database passwords
  and access tokens only live in GitHub Actions secrets.
- The app must keep working without a backend: when the Supabase env vars are missing, fall back to the
  mock data so the preview, smoke test and CI keep running.

## Nightly runs

A scheduled task works on this app every night. It commits to the `nightly` branch (never directly to
`main`), keeps one open pull request "Nightly work" into `main`, ticks items in `docs/ROADMAP.md`,
writes a dated entry in `docs/NIGHTLY_LOG.md` and refreshes the shared preview.
