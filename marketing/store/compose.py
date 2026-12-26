"""Put the raw app screens into framed store screenshots (caption on brand violet).

    python3 marketing/store/compose.py    # after capture.py; writes marketing/store/screenshots/<device>/NN-<screen>.jpg (JPEG, accepted by both stores)

Captions live in SHOTS below (German, "du"). Rendered with Playwright so the Rubik font and the
brand colours match the landing page.
"""
import asyncio
import base64
import pathlib

from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).resolve().parent
FONTS = HERE.parent / 'landing' / 'fonts'

SHOTS = [
    ('feed', 'Was geht heute in München?', 'Partys, Konzerte, Quiz-Abende: alles an einem Ort'),
    ('list', 'Heute, morgen, am Wochenende', 'Finde dein nächstes Event in deiner Nähe'),
    ('event', 'Alles auf einen Blick', 'Zeit, Ort, Preis und Link zum Veranstalter'),
    # No voucher screen while no partner offers a deal (listing.md, "Screenshots").
    ('organizer', 'Deine Lieblingsorte', 'Alle Events einer Location gesammelt'),
]

# Output size, height of the caption area, and the app screen's size inside the frame.
DEVICES = {
    'ios': dict(w=1290, h=2796, top=560, title=96, sub=50),
    'android': dict(w=1080, h=1920, top=400, title=72, sub=38),
}


def data_uri(path, mime):
    return f'data:{mime};base64,' + base64.b64encode(path.read_bytes()).decode()


def page(d, img, title, sub):
    fonts = ''.join(
        f"@font-face{{font-family:Rubik;font-weight:{w};src:url({data_uri(FONTS / f'rubik-{n}.woff2', 'font/woff2')})}}"
        for w, n in [(400, '400regular'), (700, '700bold')])
    shot_h = d['h'] - d['top'] - int(d['h'] * 0.05)
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{fonts}
    html,body{{margin:0;width:{d['w']}px;height:{d['h']}px;overflow:hidden}}
    body{{background:radial-gradient(120% 70% at 50% 0%,#7d3bff 0%,#620CF6 45%,#4a06c0 100%);
      font-family:Rubik,sans-serif;color:#fff;text-align:center}}
    .cap{{height:{d['top']}px;display:flex;flex-direction:column;justify-content:center;padding:0 7%}}
    h1{{font-weight:700;font-size:{d['title']}px;line-height:1.08;margin:0 0 .35em;letter-spacing:-.01em}}
    p{{font-size:{d['sub']}px;margin:0;opacity:.88}}
    img{{height:{shot_h}px;border-radius:{int(d['w'] * 0.055)}px;
      border:{int(d['w'] * 0.012)}px solid #1d1d1f;box-shadow:0 40px 90px rgba(20,0,60,.45)}}
    </style></head><body><div class="cap"><h1>{title}</h1><p>{sub}</p></div>
    <img src="{img}"></body></html>"""


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for name, d in DEVICES.items():
            out = HERE / 'screenshots' / name
            out.mkdir(parents=True, exist_ok=True)
            pg = await browser.new_page(viewport={'width': d['w'], 'height': d['h']})
            for i, (screen, title, sub) in enumerate(SHOTS, 1):
                img = data_uri(HERE / 'raw' / name / f'{screen}.png', 'image/png')
                await pg.set_content(page(d, img, title, sub))
                await pg.evaluate('document.fonts.ready')
                await pg.screenshot(path=str(out / f'{i:02d}-{screen}.jpg'), type='jpeg', quality=90)
            await pg.close()
        await browser.close()


asyncio.run(main())
