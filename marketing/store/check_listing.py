"""Check the store texts in listing.md against Apple's and Google's character limits.

    python3 marketing/store/check_listing.py
"""
import pathlib
import re
import sys

text = (pathlib.Path(__file__).resolve().parent / 'listing.md').read_text()
ok = True


def field(name):
    m = re.search(r'^\| ' + re.escape(name) + r'[^|]*\| (\d+) \| `([^`]*)` \|', text, re.M)
    return (int(m.group(1)), m.group(2)) if m else (None, None)


for name in ['Name', 'Untertitel', 'Werbetext', 'Keywords', 'App-Name', 'Kurzbeschreibung']:
    limit, value = field(name)
    if value is None:
        print(f'missing: {name}'); ok = False; continue
    n = len(value.encode()) if name == 'Keywords' else len(value)  # Apple counts keyword bytes
    flag = 'OK ' if n <= limit else 'TOO LONG'
    ok &= n <= limit
    print(f'{flag} {name}: {n}/{limit}')

desc = re.search(r'### Beschreibung.*?```text\n(.*?)```', text, re.S).group(1).strip()
print(f"{'OK ' if len(desc) <= 4000 else 'TOO LONG'} Beschreibung: {len(desc)}/4000")
ok &= len(desc) <= 4000
sys.exit(0 if ok else 1)
