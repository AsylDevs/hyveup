#!/usr/bin/env bash
# Builds the web app into preview/ for the shared web preview (a claude.ai artifact).
#
#   scripts/build-preview.sh
#
# Output: preview/hyve-up.html (the page) plus its files, and preview-files.json:
# the `files` map to pass to the Artifact publish call (root = preview/).
# The artifact serves files under a sub-path, so asset URLs are rewritten to be
# relative to the page (window.__HYVE_BASE__) and the router starts at "/".
set -euo pipefail
cd "$(dirname "$0")/.."

rm -rf dist preview preview-files.json
EXPO_OFFLINE=1 npx expo export -p web --output-dir dist >/dev/null
mkdir -p preview
cp -r dist/. preview/
cd preview
rm -f index.html metadata.json
mv _expo web # paths starting with "_" are reserved on the artifact host

ENTRY=$(ls web/static/js/web/entry-*.js)
CSS=$(ls web/static/css/*.css 2>/dev/null | head -1 || true)

python3 - "$ENTRY" <<'EOF'
import re, sys
path = sys.argv[1]
src = open(path).read()
src = src.replace('uri:"/assets/', 'uri:(window.__HYVE_BASE__||"/")+"assets/')
src, _ = re.subn(r'(\.exports=)"/assets/', r'\1(window.__HYVE_BASE__||"/")+"assets/', src)
open(path, 'w').write(src)
EOF

{
  echo '<title>hyve up</title>'
  echo '<style>'
  echo '  /* Single light theme: the app has one look, matching the Figma "Finaler Entwurf". */'
  echo '  :root { --page: #EDEAF5; --ink: #0C0C0C; color-scheme: light; }'
  echo '  html, body { height: 100%; background: var(--page); color: var(--ink); }'
  echo '  body { overflow: hidden; }'
  echo '  #root { display: flex; height: 100%; flex: 1; }'
  echo '</style>'
  if [ -n "$CSS" ]; then echo "<link rel=\"stylesheet\" href=\"$CSS\">"; fi
  echo '<div id="root"></div>'
  echo "<script src=\"$ENTRY\" defer></script>"
  echo '<script>'
  echo '  // Remember where the app files live, then start the router at "/".'
  echo "  window.__HYVE_BASE__ = new URL('.', location.href).href;"
  echo "  try { if (location.pathname !== '/') history.replaceState(null, '', '/' + location.hash); } catch (e) {}"
  echo '</script>'
} > hyve-up.html

python3 - <<'EOF' > ../preview-files.json
import json, os
files = {}
for folder, _, names in os.walk('.'):
    for name in names:
        path = os.path.join(folder, name)[2:]
        if path == 'hyve-up.html':
            continue
        if path.endswith('.ttf'):
            files[path] = {'from': path, 'contentType': 'font/ttf'}
        elif path.endswith('.ico'):
            files[path] = {'from': path, 'contentType': 'image/x-icon'}
        else:
            files[path] = path
print(json.dumps(dict(sorted(files.items())), indent=1))
EOF

echo "Preview ready: preview/hyve-up.html ($(find . -type f | wc -l) files). Files map: preview-files.json"
