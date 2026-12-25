"""Capture app screens with the partners' real events, for Reels (cover style a "App", the beta Reel).

    EXPO_OFFLINE=1 npx expo export -p web --output-dir dist
    python3 marketing/video/app_screens.py [YYYY-MM-DD]   # default 2027-01-11, 18:00 in München

Writes marketing/video/screens/<date>/<screen>.jpg (1290×2796, iPhone 6.9"): karte, liste,
entdecke, event. Unlike marketing/store/capture.py (sample data, logged in as the demo user Emma)
this shows what a first visitor on hyveup.de will see on that day: the partners' real events from
scripts/partner-events/events.json (the same ones the migrations put on the live database), no
sample events, as a guest. The browser clock is set to the given day, so "Heute" and the
order of the cards are right for the post.

Map tiles are blocked from the cloud workspace, so the map shows its plain fallback there; for a
Reel prefer 'liste', 'entdecke' and 'event' (or a phone screenshot by the owner).
"""
import asyncio
import datetime as dt
import functools
import http.server
import json
import os
import pathlib
import re
import sys
import threading

from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
DIST = ROOT / 'dist'
PARTNERS = ROOT / 'scripts' / 'partner-events' / 'events.json'
SAMPLES = ROOT / 'src' / 'data' / 'events.ts'
DEVICE = dict(viewport={'width': 430, 'height': 932}, device_scale_factor=3)


class Spa(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send_head(self):
        if not os.path.exists(self.translate_path(self.path.split('?')[0])):
            self.path = '/index.html'
        return super().send_head()


def serve():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Spa, directory=str(DIST)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{srv.server_address[1]}'


def photo_url(base, name):
    """The bundled photo (assets/images/events/<name>.jpg) as the web build serves it."""
    found = sorted((DIST / 'assets' / 'assets' / 'images' / 'events').glob(f'{name}.*.jpg'))
    if not found:
        sys.exit(f'{name}.jpg not in dist/: run the web export first')
    return f'{base}/{found[0].relative_to(DIST).as_posix()}'


def slug(s):
    s = s.lower().translate(str.maketrans({'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss'}))
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def partner_events(base, day):
    """The partners' events from `day` on, in the app's event shape (as the mock backend saves them)."""
    data = json.loads(PARTNERS.read_text())
    out = []
    for o in data['organizers']:
        place = o['place']
        organizer = {'id': f'partner-{slug(o["name"])}', 'name': o['name'], 'verified': True,
                     'email': o.get('email', ''), 'address': o.get('address', '')}
        for e in o['events']:
            if e['date'] < day:
                continue
            ev = {
                'id': f'{slug(e["title"])}-{e["date"]}',
                'title': e['title'], 'tagline': e.get('tagline', ''), 'description': e.get('description', ''),
                'category': e['category'], 'date': e['date'], 'start': e['start'], 'end': e.get('end', ''),
                'venue': place['venue'], 'district': place['district'], 'city': 'München',
                'address': place['address'],
                'coordinate': {'latitude': place['latitude'], 'longitude': place['longitude']},
                'prices': [{'label': label, 'amount': amount} for label, amount in e.get('prices', [])],
                'organizer': organizer,
                'images': [{'uri': photo_url(base, e.get('cover', 'party'))}],
                'likes': 0,
                # Real events have a creator (src/lib/sample.ts): no "Beispiel" label.
                'createdBy': 'team',
            }
            if e.get('url'):
                ev['website'] = e['url']
            out.append(ev)
    return sorted(out, key=lambda e: (e['date'], e['start']))


def sample_ids():
    """Ids of the sample events in src/data/events.ts, hidden for the capture."""
    src = SAMPLES.read_text()
    body = src[src.index('export const events'):]
    return re.findall(r"^    id: '([^']+)'", body, re.M)


def vis(pg, text):
    return pg.locator(f'text={text} >> visible=true').first


async def capture(day):
    out = HERE / 'screens' / day
    out.mkdir(parents=True, exist_ok=True)
    base = serve()
    events = partner_events(base, day)
    if not events:
        sys.exit(f'no partner events from {day} on')
    mock = {'session': None, 'pending': {}, 'accounts': {}, 'events': events, 'organizers': [], 'likes': {},
            'likedAt': {}, 'claims': {}, 'reports': [], 'hidden': {}, 'logos': {}, 'views': {},
            'verification': {}, 'teamOrganizers': [], 'removedSamples': sample_ids()}
    first = events[0]
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(**DEVICE, is_mobile=True, has_touch=True, locale='de-DE',
                                        timezone_id='Europe/Berlin')
        await ctx.add_init_script(
            "try { if (!localStorage.getItem('hyveup-mock-backend')) "
            f"localStorage.setItem('hyveup-mock-backend', {json.dumps(json.dumps(mock))}); }} catch (e) {{}}")
        pg = await ctx.new_page()
        await pg.clock.install(time=dt.datetime.fromisoformat(f'{day}T18:00:00+01:00'))

        async def shot(name):
            await pg.wait_for_timeout(1200)
            await pg.screenshot(path=str(out / f'{name}.jpg'), type='jpeg', quality=90)
            print(out.relative_to(ROOT) / f'{name}.jpg')

        # A first visit on the web lands on the map as a guest.
        await pg.goto(base + '/')
        await pg.wait_for_function("location.pathname.startsWith('/karte')", timeout=30000)
        await vis(pg, first['title']).wait_for(timeout=20000)
        await shot('karte')
        await pg.get_by_label('Listenansicht').click()
        await vis(pg, first['title']).wait_for()
        await shot('liste')
        await pg.get_by_role('tab', name='Entdecke').click()
        await pg.wait_for_timeout(800)
        await shot('entdecke')
        pick = next((e for e in events if e['prices'] and e['date'] == day), first)
        await pg.goto(f'{base}/event/{pick["id"]}')
        await vis(pg, pick['title']).wait_for(timeout=15000)
        await shot('event')
        await browser.close()


if __name__ == '__main__':
    asyncio.run(capture(sys.argv[1] if len(sys.argv) > 1 else '2027-01-11'))
