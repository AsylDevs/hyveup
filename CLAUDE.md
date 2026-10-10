# hyve up: notes for Claude

Read `AGENTS.md` as well (Expo rules). This file covers the project specifics.

## What this is

- Event discovery app with a German UI for iOS, Android and the web. Expo SDK 57, React Native 0.86,
  React 19, TypeScript, Expo Router (routes in `src/app/`), React Compiler and typed routes enabled.
- **Design source of truth:** Figma file `7U44vCqESNlZhMEAMaZpP9` ("Design" by Nisa-Meryem Çekmeci).
  Only the frames in the **"Finaler Entwurf"** row count. The Figma MCP is rate-limited (Starter plan)
  and unattended runs cannot open Figma, so don't redesign screens: reuse the existing components and
  tokens in `src/theme`, and note design questions in `docs/ROADMAP.md` under "Needs the owner".
- **Data:** screens talk to the backend only through `api` from `@/api` (`src/api/types.ts` is the
  contract). Today that is `src/api/mock.ts`: sample data from `src/data/events.ts` plus what people
  create, saved on the device under `hyveup-mock-backend`; any e-mail logs in and any 6-digit code
  works. `src/store/app.ts` (Zustand) holds UI state and a cache of the events, saved under
  `hyveup-app` (AsyncStorage, which is `localStorage` on the web); bump `version` in the persist
  options and add a `migrate` step when the saved shape changes. Errors from the backend are
  `ApiError`s with German messages; show them with `messageOf(error)`. `FormStep` accepts an async
  `onSubmit` and shows the spinner and error itself. Backend plan: Supabase in
  the EU (Frankfurt), see `docs/ROADMAP.md`. The old Spring Boot repo `AsylDevs/HiveUpBackend` is not
  used.

## Layout

| Path | What |
| --- | --- |
| `src/app/` | Screens: splash, onboarding, login, `register/[step]`, `password/[step]`, tabs (`karte`, `entdecke`, `erstelle`, `profil`), `event/[id]`, `organizer/[id]`, `profile-edit`, `info/[page]` |
| `src/components/` | UI kit (`ui.tsx`), `FormStep`, `VerifyCode`, `WelcomeScreen`, `EventCards`, `Organizer`, maps, sheets, filter |
| `src/theme/` | Colors (primary `#620CF6`), Rubik font names, radii, shadows |
| `assets/images/events/` | Original 1080 px photos from Figma (party, concert, workshop, dancing), Club N! logo, avatars |
| `src/api/` | Backend contract (`types.ts`), the on-device mock (`mock.ts`) and the `api` instance (`index.ts`) |
| `src/lib/` | Pure helpers (filters, date/time/price parsing) with unit tests in `__tests__/` |
| `scripts/smoke.py` | Playwright smoke test of the main flows against the web build |
| `docs/STRATEGY.md` | Business plan for the nightly runs: goal, phases, channels, how to pick the night's work, guardrails, when to e-mail the owner |
| `docs/ROADMAP.md` | Prioritised backlog: what to build next, and what needs the owner |
| `docs/NIGHTLY_LOG.md` | What each nightly run did |

## Commands

```bash
npm install
EXPO_OFFLINE=1 EXPO_NO_DEPENDENCY_VALIDATION=1 npx expo install <pkg>   # api.expo.dev is blocked in the cloud workspace
npx tsc --noEmit                                                       # typecheck
CI=1 EXPO_OFFLINE=1 npx expo lint                                      # lint (react-hooks refs / set-state-in-effect rules are on)
EXPO_OFFLINE=1 npx expo export -p web --output-dir dist                # web build
npm test                                                               # unit tests (Jest, __tests__/)
python3 scripts/smoke.py [--shots DIR]                                 # smoke test (needs the web build)
```

`npm run check` runs typecheck and lint; `npm run smoke` the smoke test.

## Gotchas

- `maplibre-gl` must stay on v5: v6's ESM worker fails under Metro. Maps: `EventMap.tsx` (native,
  react-native-maps) and `EventMap.web.tsx` (MapLibre + OpenFreeMap). Map tiles are blocked from the
  cloud shell, so web maps show the plain fallback there; that is expected.
- **Icons:** import Lucide icons from `@/components/icons` (one file per icon). Importing from
  `lucide-react-native` itself pulls every icon into the web bundle; lint blocks it. Add new icons to
  `src/components/icons.ts`.
- **Web bundle:** MapLibre loads lazily as its own chunk (`EventMap.web.tsx`). Keep big web-only
  libraries behind `import()` so the first load stays small (entry bundle about 1.5 MB).
- **Web splash:** `public/index.html` is the HTML template (Expo uses it instead of its default). It
  shows a purple splash that `src/app/_layout.tsx` removes once the fonts are loaded.
- On the web, tab screens stay mounted, so a button text can exist several times in the DOM. In
  Playwright click the top-most copy (`click_top` in `scripts/smoke.py`).
- figma.com, map tiles and most websites are blocked from the cloud shell; npm and GitHub work.
- Copy is German. Company-facing screens use "Sie", user-facing screens "du".
- Demo logins (mock): any e-mail opens the user Emma; `info@club-n.de` opens the company Club N!.

## Hosting (Vercel)

The web version is hosted on Vercel (project `hyve-up` in the owner's account, Hobby plan), connected
to this GitHub repo. `vercel.json` holds the build (`expo export -p web` into `dist/`, single-page
rewrites, long caching for hashed files).

- **Production:** https://hyve-up.vercel.app, deployed on every push to `main`.
- **Nightly preview:** https://hyve-up-git-nightly-asylbekbug-gmailcoms-projects.vercel.app, deployed
  on every push to `nightly`. Preview links need a Vercel login (the owner has one).
- Every pull request gets its own preview link; Vercel reports the build as a GitHub commit status.
  Check it with `gh pr checks <number>` or
  `gh api repos/AsylDevs/hyveup/commits/<sha>/statuses --jq '.[] | select(.context|test("Vercel")) | .state'`.
  The cloud shell can't reach Vercel itself, so reproduce a failing build locally with the same
  commands (`npm ci && EXPO_OFFLINE=1 npx expo export -p web`).
- Environment variables such as `EXPO_PUBLIC_SUPABASE_URL` are set in the Vercel project settings
  (by the owner) and are baked in at build time.

The old claude.ai preview (https://claude.ai/artifact/SA7WuWU3F5pLv4Y8Rbq3mM) is a frozen snapshot;
Vercel replaces it.

## Conventions

- Before committing: typecheck, lint, unit tests, web export and smoke test must all pass. CI
  (`.github/workflows/ci.yml`) runs the same checks on every push to `main`/`nightly` and on pull requests.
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
writes a dated entry in `docs/NIGHTLY_LOG.md`; Vercel deploys the `nightly` preview automatically.
