"""Build the landing page from page.html.

- marketing/landing/index.html: standalone page (own doctype/head), images as files in img/.
- <out>/landing-inline.html (optional arg): same content with images inlined as data: URIs,
  for publishing as a single-file preview page.
Usage: python3 marketing/landing/build.py [OUT_DIR]
"""
import base64, pathlib, re, sys

here = pathlib.Path(__file__).parent
page = (here / "page.html").read_text()

head = ('<!doctype html>\n<html lang="de">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
        '<meta name="robots" content="noindex">\n')
# Everything before <header> belongs in <head>.
split = page.index('<header')
standalone = head + page[:split] + '</head>\n<body>\n' + page[split:] + '</body>\n</html>\n'
(here / "index.html").write_text(standalone)

if len(sys.argv) > 1:
    def inline(m):
        f = here / m.group(1)
        mime = "image/png" if f.suffix == ".png" else "image/jpeg"
        return 'src="data:%s;base64,%s"' % (mime, base64.b64encode(f.read_bytes()).decode())
    out = pathlib.Path(sys.argv[1]) / "landing-inline.html"
    out.write_text(re.sub(r'src="(img/[^"]+)"', inline, page))
    print(out, out.stat().st_size)
