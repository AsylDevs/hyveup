"""Google Play graphics: the 512 px app icon and the 1024 x 500 feature graphic (two variants).

    python3 marketing/store/graphics.py    # writes marketing/store/graphics/*.png

- play-icon-512.png: the app icon (assets/images/icon.png) at 512 x 512, 32-bit PNG as Play asks.
- feature-graphic.png: violet, logo, headline, two app screens (cropped from screenshots/android/,
  so run compose.py first if the screens changed). Uses the Figma event photos inside the screens.
- feature-graphic-plain.png: the same without app screens (no photos, so no licence question).

Both feature graphics are 24-bit PNG (no transparency), which Play requires. Text stays inside the
middle of the image, because Play crops the edges on some surfaces and may put a play button in the
centre when a promo video is added (we have none on Play yet).
"""
import asyncio
import base64
import io
import pathlib

from PIL import Image
from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
FONTS = HERE.parent / 'landing' / 'fonts'
OUT = HERE / 'graphics'

# Where the phone sits inside the framed Android screenshots (1080 x 1920, see compose.py).
PHONE_BOX = (128, 398, 952, 1848)


def png_uri(im):
    buf = io.BytesIO()
    im.save(buf, 'PNG')
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()


def font_css():
    return ''.join(
        f"@font-face{{font-family:Rubik;font-weight:{w};src:url(data:font/woff2;base64,"
        f"{base64.b64encode((FONTS / f'rubik-{n}.woff2').read_bytes()).decode()})}}"
        for w, n in [(400, '400regular'), (500, '500medium'), (700, '700bold'), (800, '800extrabold')])


def bee():
    im = Image.open(ROOT / 'assets/images/android-icon-foreground.png').convert('RGBA')
    return png_uri(im.crop(im.getbbox()))


def phone(name):
    im = Image.open(HERE / 'screenshots/android' / name).convert('RGB').crop(PHONE_BOX)
    return png_uri(im)


def page(with_phones):
    phones = ''
    if with_phones:
        phones = f"""<div class="phones">
          <img class="p2" src="{phone('04-voucher.jpg')}">
          <img class="p1" src="{phone('01-feed.jpg')}">
        </div>"""
    width = '560px' if with_phones else '100%'
    align = 'left' if with_phones else 'center'
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{font_css()}
    html,body{{margin:0;width:1024px;height:500px;overflow:hidden}}
    body{{position:relative;font-family:Rubik,sans-serif;color:#fff;
      background:radial-gradient(90% 120% at 15% 0%,#7d3bff 0%,#620CF6 50%,#4a06c0 100%)}}
    .blob{{position:absolute;border-radius:50%}}
    .b1{{width:520px;height:520px;right:-140px;top:-260px;background:#7B37FF;opacity:.55}}
    .b2{{width:420px;height:420px;left:-170px;bottom:-260px;background:#4400BE;opacity:.5}}
    .text{{position:absolute;top:0;bottom:0;left:{'84px' if with_phones else '0'};width:{width};
      display:flex;flex-direction:column;justify-content:center;text-align:{align};
      align-items:{'flex-start' if with_phones else 'center'}}}
    .brand{{display:flex;align-items:center;gap:16px;margin-bottom:26px}}
    .brand img{{height:62px}}
    .brand span{{font-weight:700;font-size:44px;letter-spacing:-.01em}}
    h1{{font-weight:800;font-size:{'54px' if with_phones else '62px'};line-height:1.04;margin:0 0 16px;
      letter-spacing:-.015em}}
    p{{font-size:25px;margin:0;opacity:.9}}
    .chip{{display:inline-block;margin-top:26px;background:#fff;color:#620CF6;font-weight:700;
      font-size:21px;padding:10px 22px;border-radius:999px}}
    .phones{{position:absolute;right:56px;top:62px;width:330px;height:520px}}
    .phones img{{position:absolute;width:200px;border-radius:30px;
      box-shadow:0 26px 60px rgba(20,0,60,.5)}}
    .p1{{left:0;top:0;transform:rotate(-6deg)}}
    .p2{{left:150px;top:44px;transform:rotate(7deg);opacity:.97}}
    </style></head><body>
    <div class="blob b1"></div><div class="blob b2"></div>
    <div class="text">
      <div class="brand"><img src="{bee()}"><span>hyve up</span></div>
      <h1>Was geht heute{'<br>' if with_phones else ' '}in München?</h1>
      <p>Partys, Konzerte & Workshops auf einer Karte</p>
      <div><span class="chip">+ Deals wie ein Freigetränk</span></div>
    </div>{phones}</body></html>"""


async def main():
    OUT.mkdir(exist_ok=True)
    icon = Image.open(ROOT / 'assets/images/icon.png').convert('RGBA').resize((512, 512), Image.LANCZOS)
    icon.save(OUT / 'play-icon-512.png')
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        pg = await browser.new_page(viewport={'width': 1024, 'height': 500})
        for name, with_phones in [('feature-graphic', True), ('feature-graphic-plain', False)]:
            await pg.set_content(page(with_phones))
            await pg.evaluate('document.fonts.ready')
            raw = await pg.screenshot(type='png')
            Image.open(io.BytesIO(raw)).convert('RGB').save(OUT / f'{name}.png', optimize=True)
        await browser.close()
    for f in sorted(OUT.glob('*.png')):
        im = Image.open(f)
        print(f.name, im.size, im.mode, f'{f.stat().st_size // 1024} kB')


asyncio.run(main())
