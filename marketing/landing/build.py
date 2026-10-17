"""Build the landing page from page.html.

- marketing/landing/index.html: standalone page (own doctype/head), images and fonts as files next to it.
- public/willkommen/: the hosted copy, served at /willkommen by the web build (Expo copies public/ into
  dist/, Vercel serves dist/willkommen/index.html there). Paths are absolute, so /willkommen works with
  and without a trailing slash. Run this script after every change to page.html, img/ or fonts/ and
  commit the result; the smoke test checks the hosted copy.
- <out>/landing-inline.html (optional arg): same content with images and fonts inlined as data: URIs,
  for publishing as a single-file preview page.
Usage: python3 marketing/landing/build.py [OUT_DIR]
"""
import base64, pathlib, re, shutil, sys

here = pathlib.Path(__file__).parent
repo = here.parent.parent
page = (here / "page.html").read_text()

head = ('<!doctype html>\n<html lang="de">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
        '<meta name="robots" content="noindex">\n')


def standalone(content):
    # Everything before <header> belongs in <head>.
    split = content.index('<header')
    return head + content[:split] + '</head>\n<body>\n' + content[split:] + '</body>\n</html>\n'


(here / "index.html").write_text(standalone(page))

hosted = repo / "public" / "willkommen"
if hosted.exists():
    shutil.rmtree(hosted)
hosted.mkdir(parents=True)
absolute = re.sub(r'(src|href)="(img|fonts)/', r'\1="/willkommen/\2/', page)
absolute = re.sub(r'url\("(fonts/[^"]+)"\)', r'url("/willkommen/\1")', absolute)
(hosted / "index.html").write_text(standalone(absolute))
for folder in ("img", "fonts"):
    shutil.copytree(here / folder, hosted / folder, ignore=shutil.ignore_patterns("*.txt"))
print(hosted / "index.html")

if len(sys.argv) > 1:
    def data_uri(path):
        f = here / path
        mime = {".png": "image/png", ".woff2": "font/woff2"}.get(f.suffix, "image/jpeg")
        return "data:%s;base64,%s" % (mime, base64.b64encode(f.read_bytes()).decode())
    inline = re.sub(r'src="(img/[^"]+)"', lambda m: 'src="%s"' % data_uri(m.group(1)), page)
    inline = re.sub(r'url\("(fonts/[^"]+)"\)', lambda m: 'url("%s")' % data_uri(m.group(1)), inline)
    out = pathlib.Path(sys.argv[1]) / "landing-inline.html"
    out.write_text(inline)
    print(out, out.stat().st_size)
