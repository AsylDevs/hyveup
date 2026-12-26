"""Build the landing page from page.html.

- marketing/landing/index.html: standalone page (own doctype/head), images and fonts as files next to it.
- public/willkommen/: the hosted copy, served at /willkommen by the web build (Expo copies public/ into
  dist/, Vercel serves dist/willkommen/index.html there). Paths are absolute, so /willkommen works with
  and without a trailing slash. Run this script after every change to page.html, img/ or fonts/ and
  commit the result; the smoke test checks the hosted copy.
- <out>/landing-inline.html (optional arg): same content with images and fonts inlined as data: URIs,
  for publishing as a single-file preview page.
Usage: python3 marketing/landing/build.py [OUT_DIR]

Waitlist or beta: `stores.json` holds the store links. While "play" is empty the page asks guests
onto the waitlist (as since October). Once the Play link is in, the hero says "Jetzt in der Beta"
with the store buttons and "Im Browser öffnen", and the form below only asks organizers
(`announcement.md` §5); with the App Store link too, iPhone is offered as well. page.html marks the
two versions with `<!--if waitlist-->…<!--else-->…<!--end-->` (also `beta`, `ios`; innermost first).
Official badges: put Apple's and Google's German badge files, unchanged, into img/badges/ as
app-store.svg and google-play.png (or .svg); without them the buttons are plain text buttons.
"""
import base64, json, pathlib, re, shutil, sys

here = pathlib.Path(__file__).parent
repo = here.parent.parent

BLOCK = re.compile(r'<!--if (\w+)-->((?:(?!<!--if ).)*?)<!--end-->', re.S)


def store_links(path=here / "stores.json"):
    links = json.loads(path.read_text()) if path.exists() else {}
    play, ios = (links.get("play") or "").strip(), (links.get("appStore") or "").strip()
    if play and not play.startswith("https://play.google.com/"):
        sys.exit("stores.json: play must be a https://play.google.com/ link")
    if ios and not ios.startswith("https://apps.apple.com/"):
        sys.exit("stores.json: appStore must be a https://apps.apple.com/ link")
    return play, ios


def badge(name):
    found = sorted((here / "img" / "badges").glob(name + ".*")) if (here / "img" / "badges").exists() else []
    return found[0].relative_to(here).as_posix() if found else None


def store_button(href, file, alt, text):
    img = badge(file)
    if img:
        return '<a class="badge" href="%s"><img src="%s" alt="%s"></a>' % (href, img, alt)
    return '<a class="btn btn-light" href="%s">%s</a>' % (href, text)


def render(page, play="", ios=""):
    """page.html with one version kept: waitlist (no Play link) or beta (with the store links)."""
    flags = {"waitlist": not play, "beta": bool(play), "ios": bool(play and ios)}

    def keep(m):
        if m.group(1) not in flags:
            sys.exit("page.html: unknown condition " + m.group(1))
        yes, _, no = m.group(2).partition("<!--else-->")
        return yes if flags[m.group(1)] else no

    while BLOCK.search(page):
        page = BLOCK.sub(keep, page)
    if "<!--if " in page or "<!--else-->" in page or "<!--end-->" in page:
        sys.exit("page.html: unbalanced <!--if-->/<!--else-->/<!--end-->")
    page = page.replace("{{play_button}}", store_button(play, "google-play", "Jetzt bei Google Play", "Bei Google Play laden") if play else "")
    return page.replace("{{appstore_button}}", store_button(ios, "app-store", "Laden im App Store", "Im App Store laden") if ios else "")


def main():
    page = render((here / "page.html").read_text(), *store_links())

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
            mime = {".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2"}.get(f.suffix, "image/jpeg")
            return "data:%s;base64,%s" % (mime, base64.b64encode(f.read_bytes()).decode())
        inline = re.sub(r'src="(img/[^"]+)"', lambda m: 'src="%s"' % data_uri(m.group(1)), page)
        inline = re.sub(r'url\("(fonts/[^"]+)"\)', lambda m: 'url("%s")' % data_uri(m.group(1)), inline)
        out = pathlib.Path(sys.argv[1]) / "landing-inline.html"
        out.write_text(inline)
        print(out, out.stat().st_size)


if __name__ == "__main__":
    main()
