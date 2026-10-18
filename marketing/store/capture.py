"""Capture raw app screens from the web build for the store screenshots.

    EXPO_OFFLINE=1 npx expo export -p web --output-dir dist
    python3 marketing/store/capture.py            # writes marketing/store/raw/<device>/<screen>.png

Then `python3 marketing/store/compose.py` puts them into the framed store images.
Uses the on-device mock data (demo login Emma), so no backend is needed.
"""
import asyncio
import functools
import http.server
import os
import pathlib
import threading

from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).resolve().parent
DIST = HERE.parent.parent / 'dist'

# iPhone 6.9"/6.7" (1290×2796) and a 9:16 Android phone (1080×1920).
DEVICES = {
    'ios': dict(viewport={'width': 430, 'height': 932}, device_scale_factor=3),
    'android': dict(viewport={'width': 360, 'height': 640}, device_scale_factor=3),
}


class Spa(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send_head(self):
        if not os.path.exists(self.translate_path(self.path)):
            self.path = '/index.html'
        return super().send_head()


def serve():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Spa, directory=str(DIST)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{srv.server_address[1]}'


def vis(pg, text):
    return pg.locator(f'text={text} >> visible=true').first


async def capture(browser, base, name, opts):
    out = HERE / 'raw' / name
    out.mkdir(parents=True, exist_ok=True)
    ctx = await browser.new_context(**opts, is_mobile=True, has_touch=True, locale='de-DE')
    pg = await ctx.new_page()

    async def shot(screen):
        await pg.wait_for_timeout(900)
        await pg.screenshot(path=str(out / f'{screen}.png'))

    await pg.goto(base + '/onboarding')
    await vis(pg, 'Los geht’s!').wait_for(timeout=20000)
    await shot('onboarding')

    await pg.goto(base + '/login')
    await vis(pg, 'Welcome Hyvers!').wait_for(timeout=15000)
    await pg.locator('input[placeholder="E-Mail"] >> visible=true').fill('emma@hyve.de')
    await pg.locator('input[placeholder="Passwort"] >> visible=true').fill('secret123')
    await vis(pg, 'Login').click()
    await pg.wait_for_function("location.pathname.startsWith('/karte')", timeout=10000)
    await shot('map')
    await pg.get_by_label('Listenansicht').click()
    await vis(pg, 'Heute').wait_for()
    await shot('list')
    await pg.get_by_role('tab', name='Entdecke').click()
    await vis(pg, 'The Party').wait_for()
    await shot('feed')
    await pg.get_by_role('tab', name='Erstelle').click()
    await shot('create')

    await pg.goto(base + '/event/the-party')
    hint = 'Tippe hier und sichere dir den Code'
    await vis(pg, hint).wait_for(timeout=15000)
    await shot('event')
    await vis(pg, hint).click()
    await vis(pg, 'Voucher sichern').click()
    await vis(pg, 'Voucher gesichert ✓').wait_for()
    await shot('voucher')

    await pg.goto(base + '/organizer/n-club')
    await pg.wait_for_timeout(1500)
    await shot('organizer')
    await ctx.close()


async def main():
    base = serve()
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for name, opts in DEVICES.items():
            await capture(browser, base, name, opts)
        await browser.close()


asyncio.run(main())
