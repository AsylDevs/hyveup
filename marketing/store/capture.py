"""Capture raw app screens from the web build for the store screenshots, with the partners' real events.

    EXPO_OFFLINE=1 npx expo export -p web --output-dir dist
    python3 marketing/store/capture.py [YYYY-MM-DD]   # default 2027-01-08 (a Friday), 18:00 in München

Writes marketing/store/raw/<device>/<screen>.png. Then `python3 marketing/store/compose.py` puts
them into the framed store images.

Like marketing/video/app_screens.py (whose helpers it uses), it shows what a first visitor sees on
that day: the partners' real events from scripts/partner-events/events.json (all four said yes to
being shown), no sample events, as a guest, with the browser clock set to that day. No backend and
no login needed. Map tiles are blocked from the cloud workspace, so there is no map screen here
(listing.md, "Known gaps").
"""
import asyncio
import datetime as dt
import json
import pathlib
import sys

from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'video'))
from app_screens import partner_events, sample_ids, serve, vis  # noqa: E402

# iPhone 6.9"/6.7" (1290×2796) and a 9:16 Android phone (1080×1920).
DEVICES = {
    'ios': dict(viewport={'width': 430, 'height': 932}, device_scale_factor=3),
    'android': dict(viewport={'width': 360, 'height': 640}, device_scale_factor=3),
}

# The event page and the organizer page: a concert with prices that evening at Glockenbachwerkstatt.
EVENT_ORGANIZER = 'Glockenbachwerkstatt'


def mock_state(events):
    return {'session': None, 'pending': {}, 'accounts': {}, 'events': events, 'organizers': [], 'likes': {},
            'likedAt': {}, 'claims': {}, 'reports': [], 'hidden': {}, 'logos': {}, 'views': {},
            'verification': {}, 'teamOrganizers': [], 'removedSamples': sample_ids()}


async def capture(browser, base, day, events, name, opts):
    out = HERE / 'raw' / name
    out.mkdir(parents=True, exist_ok=True)
    ctx = await browser.new_context(**opts, is_mobile=True, has_touch=True, locale='de-DE',
                                    timezone_id='Europe/Berlin')
    await ctx.add_init_script(
        "try { if (!localStorage.getItem('hyveup-mock-backend')) "
        f"localStorage.setItem('hyveup-mock-backend', {json.dumps(json.dumps(mock_state(events)))}); }} catch (e) {{}}")
    pg = await ctx.new_page()
    await pg.clock.install(time=dt.datetime.fromisoformat(f'{day}T18:00:00+01:00'))

    async def shot(screen):
        await pg.wait_for_timeout(1200)
        await pg.screenshot(path=str(out / f'{screen}.png'))
        print(out.relative_to(HERE.parent.parent) / f'{screen}.png')

    first = events[0]
    # A first visit on the web lands on the map as a guest.
    await pg.goto(base + '/')
    await pg.wait_for_function("location.pathname.startsWith('/karte')", timeout=30000)
    await vis(pg, first['title']).wait_for(timeout=20000)
    await pg.get_by_label('Listenansicht').click()
    await vis(pg, first['title']).wait_for()
    await shot('list')
    await pg.get_by_role('tab', name='Entdecke').click()
    await pg.wait_for_timeout(800)
    await shot('feed')

    pick = next(e for e in events
                if e['organizer']['name'] == EVENT_ORGANIZER and e['date'] == day and any(p['amount'] for p in e['prices']))
    await pg.goto(f'{base}/event/{pick["id"]}')
    await vis(pg, pick['title']).wait_for(timeout=15000)
    await shot('event')

    await pg.goto(f'{base}/organizer/{pick["organizer"]["id"]}')
    await vis(pg, pick['title']).wait_for(timeout=15000)
    await shot('organizer')
    await ctx.close()


async def main(day):
    base = serve()
    events = partner_events(base, day)
    if not events:
        sys.exit(f'no partner events from {day} on')
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for name, opts in DEVICES.items():
            await capture(browser, base, day, events, name, opts)
        await browser.close()


if __name__ == '__main__':
    asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else '2027-01-08'))
