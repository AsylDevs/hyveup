#!/bin/sh
# Vercel build for the web version (see vercel.json).
#
# Preview deployments (every branch except main, e.g. the nightly preview) talk to the Supabase
# project "hyve-up" (Frankfurt). Production stays on the sample data until the e-mail templates are
# set up and the flows are checked; then move these two values into the Vercel project settings
# for Production as well. Values set in the Vercel settings always win over these defaults.
# Both values are public by design (row-level security protects the data); never put the
# service-role key here.
set -e

# Production and previews both use the live project (owner switch 2026-11-18, DPAs signed).
  : "${EXPO_PUBLIC_SUPABASE_URL:=https://cgdslqefwhxfoqtcrktp.supabase.co}"
  : "${EXPO_PUBLIC_SUPABASE_ANON_KEY:=sb_publishable_AiY_nsJ1HhNORSghCeOlKg_ZkQWzUWh}"
  export EXPO_PUBLIC_SUPABASE_URL EXPO_PUBLIC_SUPABASE_ANON_KEY

if [ -n "$EXPO_PUBLIC_SUPABASE_URL" ]; then
  echo "Backend: Supabase ($EXPO_PUBLIC_SUPABASE_URL)"
else
  echo "Backend: on-device sample data"
fi

# Error reports say which build they come from: "1.0.0+<commit>" (src/lib/useErrorReporting.ts).
if [ -n "$VERCEL_GIT_COMMIT_SHA" ]; then
  EXPO_PUBLIC_BUILD="$(printf '%s' "$VERCEL_GIT_COMMIT_SHA" | cut -c1-7)"
  # Previews say so ("1.0.0+abc1234-preview"); production shows the plain build.
  if [ -n "$VERCEL_ENV" ] && [ "$VERCEL_ENV" != production ]; then EXPO_PUBLIC_BUILD="$EXPO_PUBLIC_BUILD-$VERCEL_ENV"; fi
  export EXPO_PUBLIC_BUILD
fi

npx expo export -p web --clear

# The app's own event photos and the sample logo for link previews of shared events and organizers (api/_event-preview.js, BUNDLED_PHOTOS).
mkdir -p dist/og
for photo in party concert workshop dancing club-n; do cp "assets/images/events/$photo.jpg" dist/og/; done
