#!/usr/bin/env python3
"""Smoke test for the web build.

    npx expo export -p web --output-dir dist
    python3 scripts/smoke.py [dist-dir] [--shots DIR]

Serves the build on a free local port, walks the main flows in headless Chromium
(Playwright, preinstalled in the cloud workspace) and exits non-zero when a flow
breaks or the page throws. Keep the flows in sync when screens change.
"""
import argparse
import asyncio
import datetime
import functools
import http.server
import os
import re
import sys
import threading
import urllib.parse

from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
_parser = argparse.ArgumentParser(description='Smoke test for the hyve up web build.')
_parser.add_argument('dist', nargs='?', default=os.path.join(HERE, '..', 'dist'), help='web build folder (default: dist/)')
_parser.add_argument('--shots', help='folder for screenshots of the main screens')
_args = _parser.parse_args()
ROOT = os.path.abspath(_args.dist)
SHOTS = _args.shots
REPO = os.path.dirname(HERE)


class SpaHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send_head(self):
        if not os.path.exists(self.translate_path(self.path)):
            self.path = '/index.html'
        return super().send_head()


def serve():
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(SpaHandler, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f'http://127.0.0.1:{server.server_address[1]}'


# Tab screens stay mounted on the web, so several copies of a button can exist.
# Click the copy that is actually on top.
TOP_JS = """([sel, text]) => {
  const els = [...document.querySelectorAll(sel)].filter(d => text === null || (d.textContent === text && d.children.length === 0));
  for (const el of els) {
    const r0 = el.getBoundingClientRect();
    if (r0.width === 0 || r0.height === 0) continue;
    el.scrollIntoView({block: 'center'});
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (hit && (hit === el || el.contains(hit) || hit.contains(el))) return [r.x + r.width / 2, r.y + r.height / 2];
  }
  return null;
}"""


async def click_top(pg, sel, text=None):
    pt = await pg.evaluate(TOP_JS, [sel, text])
    if not pt:
        raise AssertionError(f'nothing clickable for {sel} {text or ""}')
    await pg.wait_for_timeout(200)
    await pg.mouse.click(pt[0], pt[1])


def visible(pg, text):
    return pg.locator(f'text={text} >> visible=true').first


async def click_text(pg, text):
    await visible(pg, text).click()


async def fill(pg, placeholder, value):
    await pg.locator(f'input[placeholder="{placeholder}"] >> visible=true').fill(value)


async def fill_schedule(pg, start='22:00'):
    """Picks a date three days ahead and a start time in Erstelle; the end is suggested."""
    day = (datetime.date.today() + datetime.timedelta(days=3)).isoformat()
    await pg.locator('input[aria-label="Datum wählen"] >> visible=true').fill(day)
    await pg.locator('input[aria-label="Beginn wählen"] >> visible=true').fill(start)


PHOTON = 'https://photon.komoot.io/api/'
# Stand-in answers for the address search (Photon isn't reachable from CI or the cloud shell).
PHOTON_PLACES = [
    {'name': 'Olympiapark', 'street': 'Spiridon-Louis-Ring', 'housenumber': '21', 'postcode': '80809',
     'city': 'München', 'district': 'Milbertshofen', 'type': 'house', 'osm_key': 'leisure', 'at': [11.5518, 48.1755]},
    {'street': 'Leopoldstraße', 'housenumber': '50', 'postcode': '80802', 'city': 'München',
     'district': 'Schwabing', 'type': 'house', 'osm_key': 'place', 'at': [11.5868, 48.1622]},
]


async def fake_photon(route):
    import json
    from urllib.parse import parse_qs, urlparse
    q = parse_qs(urlparse(route.request.url).query).get('q', [''])[0].lower()
    hits = [p for p in PHOTON_PLACES if q.split()[0] in f"{p.get('name', '')} {p['street']}".lower()]
    features = [{'type': 'Feature', 'geometry': {'type': 'Point', 'coordinates': p['at']},
                 'properties': {k: v for k, v in p.items() if k != 'at'} | {'countrycode': 'DE'}} for p in hits]
    await route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'},
                        body=json.dumps({'type': 'FeatureCollection', 'features': features}))


async def fill_address(pg, text):
    await pg.locator('input[aria-label="Adresse suchen"] >> visible=true').fill(text)


async def expect_text(pg, text, timeout=8000):
    await visible(pg, text).wait_for(timeout=timeout)


async def expect_path(pg, prefix, timeout=8000):
    await pg.wait_for_function('p => location.pathname.startsWith(p)', arg=prefix, timeout=timeout)


async def shot(pg, name):
    if SHOTS:
        os.makedirs(SHOTS, exist_ok=True)
        await pg.screenshot(path=os.path.join(SHOTS, f'{name}.png'))


async def login(pg, base, email):
    await pg.goto(base + '/login')
    await expect_text(pg, 'Welcome Hyvers!', 15000)
    await fill(pg, 'E-Mail', email)
    await fill(pg, 'Passwort', 'secret123')
    await click_text(pg, 'Login')
    await expect_path(pg, '/karte')


async def flow_onboarding(pg, base):
    # A first visit on the web goes straight to the map as a guest (no intro, no login screen).
    await pg.goto(base + '/')
    await expect_path(pg, '/karte', 15000)
    await expect_text(pg, 'The Party')
    assert await pg.evaluate("JSON.parse(localStorage.getItem('hyveup-app')).state.guest") is True, 'first visit is not a guest'
    await pg.goto(base + '/')
    await expect_path(pg, '/karte', 15000)
    # The intro (the apps' first screen) still opens by link and leads to the login.
    await pg.goto(base + '/onboarding')
    await expect_text(pg, 'Los geht’s!', 15000)
    await shot(pg, 'onboarding')
    await click_text(pg, 'Los geht’s!')
    await pg.wait_for_timeout(400)
    await click_text(pg, 'Los geht’s!')
    await expect_path(pg, '/login')


async def flow_legal_without_account(pg, base):
    await pg.goto(base + '/login')
    await expect_text(pg, 'Welcome Hyvers!', 15000)
    await click_text(pg, 'Impressum')
    await expect_path(pg, '/info/impressum')
    await expect_text(pg, 'Angaben gemäß')
    await pg.get_by_label('Zurück').first.click()
    await expect_path(pg, '/login')
    await click_text(pg, 'Datenschutz')
    await expect_path(pg, '/info/datenschutz')
    # A direct link (store listing, landing page) has no history: back leads into the app.
    await pg.goto(base + '/info/datenschutz')
    await expect_text(pg, '2. Website und Hosting', 15000)
    await pg.get_by_label('Zurück').first.click()
    await pg.wait_for_function("p => !location.pathname.startsWith(p)", arg='/info', timeout=8000)


async def flow_guest(pg, base):
    await pg.goto(base + '/login')
    await expect_text(pg, 'Welcome Hyvers!', 15000)
    await click_text(pg, 'Ohne Konto umsehen')
    await expect_path(pg, '/karte')
    await expect_text(pg, 'The Party')
    # Erstelle and Profil say what an account is for.
    await pg.get_by_role('tab', name='Erstelle').click()
    await expect_text(pg, 'Erstelle dein Event')
    await pg.get_by_role('tab', name='Profil').click()
    await expect_text(pg, 'Dein Profil')
    assert await pg.get_by_text('Emma').count() == 0, 'a guest sees the demo profile'
    await expect_text(pg, 'Impressum')
    await shot(pg, 'guest-profile')
    # The choice survives a restart: the splash opens the map, not the login.
    await pg.goto(base + '/')
    await expect_path(pg, '/karte', 15000)
    # Saving in the feed works without an account: the save stays on the device ...
    await pg.get_by_role('tab', name='Entdecke').click()
    await pg.wait_for_function(TOP_JS, arg=['[aria-label="Gefällt mir"]', None], timeout=15000)
    await click_top(pg, '[aria-label="Gefällt mir"]')
    await pg.wait_for_timeout(300)
    assert '/entdecke' in await pg.evaluate('location.pathname'), 'a guest\'s save opened the login'
    # ... Profil counts it and says how to keep it ...
    await pg.get_by_role('tab', name='Profil').click()
    await expect_text(pg, 'Du hast 1 Event gemerkt.')
    await shot(pg, 'guest-profile-saves')
    # ... and logging in moves it into the account ("Gespeichert & Voucher").
    await click_top(pg, 'div', 'Anmelden')
    await expect_path(pg, '/login')
    await expect_text(pg, 'Melde dich an, um Events zu speichern, Voucher zu sichern und eigene Events zu erstellen.')
    await shot(pg, 'guest-login')
    await fill(pg, 'E-Mail', 'emma@hyve.de')
    await fill(pg, 'Passwort', 'secret123')
    await click_text(pg, 'Login')
    await expect_path(pg, '/profil')
    await click_text(pg, 'Gespeichert & Voucher')
    await expect_path(pg, '/saved')
    await expect_text(pg, 'Gespeicherte Events')
    await pg.goto(base + '/profil')
    await expect_text(pg, 'Gespeichert & Voucher', 15000)
    # Logout ends the guest mode too: the next start shows the login.
    await click_text(pg, 'Logout')
    await expect_path(pg, '/login')
    await pg.goto(base + '/')
    await expect_path(pg, '/login', 15000)


async def flow_user_tabs(pg, base):
    await login(pg, base, 'emma@hyve.de')
    await shot(pg, 'map')
    # Dots that would overlap show as one bubble with the count; a tap zooms in until it splits.
    bubble = pg.get_by_label('Events hier, hineinzoomen')
    await bubble.first.wait_for(timeout=8000)
    dots = await pg.get_by_label('Event anzeigen').count()
    await bubble.first.click()
    await pg.wait_for_function(
        "n => document.querySelectorAll('[aria-label^=\"Event anzeigen\"]').length > n", arg=dots, timeout=8000)
    await shot(pg, 'map-zoomed')
    await pg.get_by_label('Listenansicht').click()
    await expect_text(pg, 'Heute')
    await shot(pg, 'list')
    await pg.get_by_role('tab', name='Entdecke').click()
    await expect_text(pg, 'The Party')
    await shot(pg, 'feed')
    await pg.get_by_role('tab', name='Profil').click()
    await expect_text(pg, 'Datenschutz')
    # "Feedback senden" opens a prefilled e-mail (caught here instead of leaving the page).
    await expect_text(pg, 'Feedback senden')
    await pg.evaluate("window.__opened = []; window.open = (u) => { window.__opened.push(String(u)); return null; }")
    await click_top(pg, 'div', 'Feedback senden')
    await pg.wait_for_timeout(300)
    opened = await pg.evaluate('window.__opened.concat([location.href])')
    assert any(u.startswith('mailto:') and 'Feedback' in u for u in opened), f'feedback mail not opened: {opened}'
    await shot(pg, 'profile')
    await click_text(pg, 'Nutzungsbedingungen')
    await expect_path(pg, '/info/nutzungsbedingungen')
    await expect_text(pg, '7. Inhalte melden und Moderation')
    await pg.go_back()
    await expect_path(pg, '/profil')
    await pg.get_by_role('tab', name='Erstelle').click()
    await fill(pg, 'Titel...', 'Smoke Test Event')
    # Without a date the form asks for one.
    await click_top(pg, 'div', 'Event erstellen')
    await expect_text(pg, 'Bitte wähle ein Datum.')
    await fill_schedule(pg)
    # 22:00 + 3 h runs past midnight, so the form says when it ends.
    await expect_text(pg, 'Endet am nächsten Tag um 01:00 Uhr.')
    # The address is needed, and picked from the search's suggestions.
    await click_top(pg, 'div', 'Event erstellen')
    await expect_text(pg, 'Bitte gib eine Adresse an.')
    await fill_address(pg, 'Olympia')
    await pg.locator('[aria-label="Olympiapark, Spiridon-Louis-Ring 21, 80809 München"] >> visible=true').first.wait_for(timeout=8000)
    await shot(pg, 'address-search')
    await click_top(pg, '[aria-label="Olympiapark, Spiridon-Louis-Ring 21, 80809 München"]')
    value = await pg.locator('input[aria-label="Adresse suchen"] >> visible=true').input_value()
    assert value == 'Olympiapark, Spiridon-Louis-Ring 21, 80809 München', value
    await shot(pg, 'create-schedule')
    # Cover photo: picked from a file, scaled and re-encoded as JPEG before the event is created.
    async with pg.expect_file_chooser() as chooser:
        await pg.get_by_label('Titelbild hinzufügen').click()
    await (await chooser.value).set_files(os.path.join(REPO, 'assets/images/events/concert.jpg'))
    await pg.get_by_label('Titelbild ändern').wait_for()
    await click_top(pg, 'div', 'Event erstellen')
    await expect_path(pg, '/event/')
    await expect_text(pg, 'Smoke Test Event')
    await expect_text(pg, '22:00 - 01:00 Uhr')
    await expect_text(pg, 'Spiridon-Louis-Ring 21, 80809 München')
    await pg.wait_for_function(
        "() => [...document.querySelectorAll('img')].some(i => /^(data:image\\/jpeg|blob:)/.test(i.src) && i.naturalWidth > 0)",
        timeout=8000,
    )
    # The backend keeps it: a reload (deep link to the event) still finds it.
    await pg.reload()
    await expect_text(pg, 'Smoke Test Event', 15000)
    # Posted events come before the samples: it is the feed's first page.
    await pg.goto(base + '/entdecke')
    await pg.wait_for_function(
        """() => [...document.querySelectorAll('div')].some(d => d.textContent === 'Smoke Test Event' && d.children.length === 0
            && (r => r.width > 0 && r.top >= 0 && r.bottom <= innerHeight)(d.getBoundingClientRect()))""",
        timeout=15000,
    )


async def flow_edit_delete_event(pg, base):
    await login(pg, base, 'emma@hyve.de')
    await pg.get_by_role('tab', name='Erstelle').click()
    await fill(pg, 'Titel...', 'Edit Test Event')
    await fill_schedule(pg, '19:00')
    # Typed but not picked: the search's best match is used.
    await fill_address(pg, 'Leopoldstraße 50')
    await fill(pg, 'Titel', 'Freigetränk')
    await fill(pg, 'Code', 'EDIT1')
    # "Website": a link without https:// is completed; not a link is refused.
    await fill(pg, 'Link', 'keine adresse')
    await click_top(pg, 'div', 'Event erstellen')
    await expect_text(pg, 'Bitte gib einen gültigen Link an')
    await fill(pg, 'Link', 'tickets.example.de/edit-test')
    await click_top(pg, 'div', 'Event erstellen')
    await expect_path(pg, '/event/')
    event_path = await pg.evaluate('location.pathname')
    await expect_text(pg, 'tickets.example.de')
    assert await pg.get_by_label('Website öffnen: tickets.example.de').count() > 0, 'website link missing'
    # Own events show the pencil instead of "Melden".
    assert await pg.get_by_label('Melden').count() == 0, 'own event shows Melden'
    # A posted event is real: no "Beispiel" note (sample events have one, see flow_voucher).
    assert await pg.get_by_text('Beispiel-Event', exact=True).count() == 0, 'own event labelled as sample'
    await pg.get_by_label('Event bearbeiten').click()
    await expect_path(pg, '/event-edit/')
    await expect_text(pg, 'Änderungen speichern')
    title = pg.locator('input[placeholder="Titel..."] >> visible=true')
    assert await title.input_value() == 'Edit Test Event', 'edit form not filled'
    assert await pg.locator('input[placeholder="Link"] >> visible=true').input_value() == 'https://tickets.example.de/edit-test', 'website not filled'
    assert await pg.locator('input[placeholder="Code"] >> visible=true').input_value() == 'EDIT1', 'deal code not filled'
    await title.fill('Edited Test Event')
    # Feed: a video (the promo clip) replaces the cover in Entdecke.
    async with pg.expect_file_chooser() as chooser:
        await click_top(pg, '[aria-label="Bild oder Video für den Feed hochladen"]')
    await (await chooser.value).set_files(os.path.join(REPO, 'marketing/video/out/promo-A.mp4'))
    await expect_text(pg, 'Video ausgewählt ✓')
    await shot(pg, 'event-edit')
    await click_top(pg, 'div', 'Änderungen speichern')
    await pg.wait_for_function('p => location.pathname === p', arg=event_path, timeout=8000)
    await expect_text(pg, 'Edited Test Event')
    await expect_text(pg, '19:00 - 22:00 Uhr')
    await expect_text(pg, 'Leopoldstraße 50, 80802 München')
    # The feed shows the video (Playwright's Chromium can't decode H.264, so only the element is checked).
    await pg.go_back()
    await pg.get_by_role('tab', name='Entdecke').click()
    await expect_path(pg, '/entdecke')
    await pg.wait_for_function(
        "() => [...document.querySelectorAll('video')].some(v => /^blob:/.test(v.currentSrc || v.src))", timeout=8000
    )
    await shot(pg, 'feed-video')
    # Muted by default; the sound button under share turns it on and off again.
    blob_muted = "() => [...document.querySelectorAll('video')].filter(v => /^blob:/.test(v.currentSrc || v.src))"
    assert await pg.evaluate(blob_muted + ".every(v => v.muted)"), 'the feed video plays with sound by default'
    await click_top(pg, '[aria-label="Ton einschalten"]')
    await pg.wait_for_function(blob_muted + ".some(v => !v.muted)", timeout=5000)
    await click_top(pg, '[aria-label="Ton ausschalten"]')
    await pg.wait_for_function(blob_muted + ".every(v => v.muted)", timeout=5000)
    await click_top(pg, 'div', 'Edited Test Event')
    await pg.wait_for_function('p => location.pathname === p', arg=event_path, timeout=8000)
    # The edit form remembers it, and the cross removes it again.
    await pg.get_by_label('Event bearbeiten').click()
    await expect_path(pg, '/event-edit/')
    await expect_text(pg, 'Video ausgewählt ✓')
    await click_top(pg, '[aria-label="Feed-Datei entfernen"]')
    await pg.wait_for_function("() => !document.querySelector('[aria-label=\"Feed-Datei entfernen\"]')", timeout=8000)
    await click_top(pg, 'div', 'Änderungen speichern')
    await pg.wait_for_function('p => location.pathname === p', arg=event_path, timeout=8000)
    # "Als neues Event kopieren": the form comes filled, one week later; the copy gets its own page.
    await pg.get_by_label('Event bearbeiten').click()
    await expect_path(pg, '/event-edit/')
    await click_top(pg, 'div', 'Als neues Event kopieren')
    await expect_path(pg, '/event-copy/')
    await expect_text(pg, 'Kopie von „Edited Test Event“')
    assert await pg.locator('input[placeholder="Titel..."] >> visible=true').input_value() == 'Edited Test Event', 'copy not filled'
    assert await pg.locator('input[placeholder="Code"] >> visible=true').input_value() == 'EDIT1', 'copy lost the deal'
    week_later = (datetime.date.today() + datetime.timedelta(days=10)).isoformat()
    assert await pg.locator('input[aria-label="Datum wählen"] >> visible=true').input_value() == week_later, 'copy not a week later'
    # "Wöchentlich wiederholen": three weeks create three copies, one week apart.
    await click_top(pg, 'div', '3 Wochen')
    later = [datetime.date.today() + datetime.timedelta(days=d) for d in (10, 17, 24)]
    days = [f'{d.day}.{d.month}.' for d in later]
    await expect_text(pg, f'Erstellt 3 Events: {days[0]}, {days[1]} und {days[2]}')
    await shot(pg, 'event-copy')
    await click_top(pg, 'div', '3 Events erstellen')
    await pg.wait_for_function("p => location.pathname.startsWith('/event/') && location.pathname !== p", arg=event_path, timeout=8000)
    copy_path = await pg.evaluate('location.pathname')
    await expect_text(pg, 'Edited Test Event')
    event_date = (datetime.date.today() + datetime.timedelta(days=3)).isoformat()
    copies = await pg.evaluate(
        """() => JSON.parse(localStorage.getItem('hyveup-mock-backend')).events
            .filter(e => e.title === 'Edited Test Event').map(e => e.date).sort()"""
    )
    assert copies == [event_date, *[d.isoformat() for d in later]], f'weekly copies: {copies}'
    await expect_text(pg, 'Freigetränk')
    # Profil → "Meine Events": a person's own events with their numbers and the copy button.
    await pg.goto(base + '/profil')
    await click_text(pg, 'Meine Events')
    await expect_path(pg, '/organizer/user')
    await expect_text(pg, 'Deine Events wurden', 15000)
    await pg.locator('[aria-label="„Edited Test Event“ als neues Event kopieren"] >> visible=true').first.wait_for(timeout=8000)
    assert await pg.get_by_label('Veranstalter melden').count() == 0, 'own page shows Melden'
    await axe_check(pg, 'Meine Events')
    await shot(pg, 'my-events')
    await pg.goto(base + copy_path)
    await expect_text(pg, 'Edited Test Event', 15000)
    # Back from the copy goes to the original, not to the form.
    await pg.go_back()
    await pg.wait_for_function("() => !location.pathname.startsWith('/event-copy/')", timeout=8000)
    await pg.goto(base + event_path)
    await expect_text(pg, 'Edited Test Event', 15000)
    # Delete asks once more, then the event is gone (the copy stays).
    await pg.get_by_label('Event bearbeiten').click()
    await expect_path(pg, '/event-edit/')
    await click_top(pg, 'div', 'Event löschen')
    await expect_text(pg, 'Möchtest du dieses Event wirklich löschen?')
    await click_top(pg, 'div', 'Endgültig löschen')
    await expect_path(pg, '/karte')
    await pg.goto(base + event_path)
    await expect_text(pg, 'Event nicht gefunden.', 15000)
    await pg.goto(base + copy_path)
    await expect_text(pg, 'Edited Test Event', 15000)
    # Karte's first card is the next real event (the first of the three copies, ten days ahead), not
    # a sample dated today.
    await pg.goto(base + '/karte')
    await pg.wait_for_function(
        """() => [...document.querySelectorAll('[role="button"]')].some((b) => {
            const day = new Date(Date.now() + 10 * 864e5).toLocaleDateString('de-DE', {day: '2-digit', month: '2-digit', year: 'numeric'});
            if (!b.innerText.includes('Edited Test Event') || !b.innerText.includes(day)) return false;
            const r = b.getBoundingClientRect();
            return r.width > 0 && r.left >= 0 && r.right <= innerWidth;
        })""", timeout=15000)
    # Sample events can't be edited or copied.
    await pg.goto(base + '/event-edit/the-party')
    await expect_text(pg, 'Nur wer das Event erstellt hat, kann es bearbeiten.', 15000)
    await pg.goto(base + '/event-copy/the-party')
    await expect_text(pg, 'Nur wer das Event erstellt hat, kann es kopieren.', 15000)


async def flow_voucher(pg, base):
    hint = 'Tippe hier und sichere dir den Code'
    await pg.goto(base + '/event/the-party')
    await expect_text(pg, hint, 15000)
    # The code is only shown after "Voucher sichern".
    assert await pg.get_by_text('drink up').count() == 0, 'voucher code visible before claiming'
    # Sample events say they are examples, on the page and in the voucher sheet.
    await expect_text(pg, 'Beispiel-Event')
    # "In Kalender eintragen" downloads the event as an .ics file in München time.
    async with pg.expect_download(timeout=8000) as dl_info:
        await click_top(pg, '[aria-label="„The Party“ in den Kalender eintragen"]')
    dl = await dl_info.value
    assert dl.suggested_filename == 'the-party.ics', dl.suggested_filename
    ics = open(await dl.path(), encoding='utf-8').read()
    assert 'BEGIN:VEVENT' in ics and 'SUMMARY:The Party' in ics and 'DTSTART;TZID=Europe/Berlin:' in ics, ics[:300]
    await click_text(pg, hint)
    await expect_text(pg, 'Code nach dem Sichern')
    await expect_text(pg, 'An der Tür gilt dieser Code nicht.')
    # Signed out, "Voucher sichern" opens the login with the reason and comes back afterwards.
    await click_text(pg, 'Voucher sichern')
    await expect_path(pg, '/login')
    await expect_text(pg, 'Melde dich an, um dir den Voucher zu sichern.')
    # "Zurück ohne Anmeldung" goes back to the event; asking again opens the login again.
    await click_text(pg, 'Zurück ohne Anmeldung')
    await expect_path(pg, '/event/the-party')
    await click_text(pg, hint)
    await click_text(pg, 'Voucher sichern')
    await expect_path(pg, '/login')
    await fill(pg, 'E-Mail', 'emma@hyve.de')
    await fill(pg, 'Passwort', 'secret123')
    await click_text(pg, 'Login')
    await expect_path(pg, '/event/the-party')
    await click_text(pg, hint)
    await click_text(pg, 'Voucher sichern')
    await expect_text(pg, 'Voucher gesichert ✓')
    await expect_text(pg, 'drink up')
    await shot(pg, 'voucher')
    # Claimed vouchers stay claimed, with their code, after a restart.
    await pg.goto(base + '/event/the-party')
    await expect_text(pg, 'Code: drink up', 15000)
    await click_text(pg, 'Code: drink up')
    await expect_text(pg, 'Voucher gesichert ✓')
    # "Gespeichert & Voucher" in Profil: the voucher with its code, and an event saved in the feed.
    await pg.goto(base + '/entdecke')
    await pg.locator('[aria-label="Gefällt mir"] >> visible=true').first.wait_for(timeout=15000)
    await click_top(pg, '[aria-label="Gefällt mir"]')
    await pg.get_by_role('tab', name='Profil').click()
    await click_text(pg, 'Gespeichert & Voucher')
    await expect_path(pg, '/saved')
    await expect_text(pg, 'Meine Voucher')
    await expect_text(pg, 'drink up')
    await expect_text(pg, 'Gespeicherte Events')
    await shot(pg, 'saved')
    # "Meine Events" before the first own event: an empty state that leads to Erstelle.
    await pg.goto(base + '/profil')
    await click_text(pg, 'Meine Events')
    await expect_text(pg, 'Du hast noch keine Events erstellt.', 15000)
    await click_top(pg, 'div', 'Event erstellen')
    await expect_path(pg, '/erstelle')


async def flow_remembers_login(pg, base):
    await login(pg, base, 'emma@hyve.de')
    await pg.get_by_role('tab', name='Entdecke').click()
    await pg.get_by_label('Gefällt mir').first.click()
    # A fresh start of the app goes straight to the map and keeps the like.
    await pg.goto(base + '/')
    await expect_path(pg, '/karte', 10000)
    liked = await pg.evaluate("JSON.parse(localStorage.getItem('hyveup-app')).state.liked")
    if not any(liked.values()):
        raise AssertionError(f'like was not saved: {liked}')
    await pg.get_by_role('tab', name='Profil').click()
    await click_top(pg, 'div', 'Logout')
    await expect_path(pg, '/login')
    await pg.goto(base + '/')
    await expect_path(pg, '/login', 10000)


async def flow_event(pg, base):
    await pg.goto(base + '/event/the-party')
    await expect_text(pg, 'Informationen', 15000)
    await expect_text(pg, 'Freigetränk')
    await shot(pg, 'event')
    await pg.get_by_label('Veranstalter Club N!').click()
    await expect_path(pg, '/organizer/n-club')
    await expect_text(pg, 'Events')
    await shot(pg, 'organizer')


async def flow_empty_filters(pg, base):
    await login(pg, base, 'emma@hyve.de')
    # No sample event is in "Business": the map card and the list say so and reset the filters.
    await click_top(pg, '[aria-label="Suche: München"]')
    await expect_text(pg, 'Categories')
    await pg.wait_for_timeout(600)  # the sheet slides in
    await click_top(pg, 'div', 'Business')
    await click_top(pg, 'div', 'Apply')
    await expect_text(pg, 'Keine Events für diese Filter.')
    await pg.wait_for_timeout(600)  # the sheet slides out
    await shot(pg, 'map-filtered')
    await pg.get_by_label('Listenansicht').click()
    await expect_text(pg, 'Filter zurücksetzen')
    await shot(pg, 'list-filtered')
    await click_top(pg, 'div', 'Filter zurücksetzen')
    await expect_text(pg, 'Heute')
    await pg.get_by_label('Kartenansicht').click()
    await expect_text(pg, 'The Party')
    # Text search: the pill shows the words; a search without results offers the reset too.
    await click_top(pg, '[aria-label="Suche: München"]')
    await expect_text(pg, 'Categories')
    await pg.wait_for_timeout(600)
    await click_top(pg, 'input[placeholder="Event, Ort oder Veranstalter"]')
    await pg.keyboard.type('olympiapark')
    await pg.keyboard.press('Enter')
    await expect_text(pg, 'The Concert')
    await pg.wait_for_selector('[aria-label="Suche: „olympiapark“"] >> visible=true', timeout=8000)
    await pg.get_by_label('Listenansicht').click()
    await expect_text(pg, 'The Concert')
    assert await pg.locator('text=The Party >> visible=true').count() == 0, 'search kept The Party'
    await shot(pg, 'list-search')
    await click_top(pg, '[aria-label="Suche: „olympiapark“"]')
    await pg.wait_for_timeout(600)
    await click_top(pg, 'input[placeholder="Event, Ort oder Veranstalter"]')
    await pg.keyboard.press('Control+A')
    await pg.keyboard.type('gibt es nicht')
    await click_top(pg, 'div', 'Apply')
    await expect_text(pg, 'Keine Events für diese Filter.')
    await pg.wait_for_timeout(600)  # the sheet slides out
    await shot(pg, 'list-search-empty')
    await click_top(pg, 'div', 'Filter zurücksetzen')
    await expect_text(pg, 'The Party')


async def flow_report(pg, base):
    state = "k => JSON.parse(localStorage.getItem('hyveup-app')).state[k]"
    # Signed out (direct link), the report goes out by e-mail.
    await pg.goto(base + '/event/the-party')
    await expect_text(pg, 'Informationen', 15000)
    await pg.get_by_label('Melden', exact=True).click()
    await expect_text(pg, 'Event melden')
    await click_text(pg, 'Betrug oder Spam')
    await expect_text(pg, 'Per E-Mail melden')
    await click_text(pg, 'Abbrechen')

    await login(pg, base, 'emma@hyve.de')
    await pg.goto(base + '/event/the-party')
    await expect_text(pg, 'Informationen', 15000)
    await pg.get_by_label('Melden', exact=True).click()
    await expect_text(pg, 'Event melden')
    await pg.locator('textarea[placeholder="Was ist das Problem? (optional)"] >> visible=true').fill('Ticketlink wirkt unseriös.')
    # "Meldung senden" stays disabled until a reason is picked.
    disabled = pg.locator('[role=button][aria-disabled=true] >> visible=true', has_text='Meldung senden')
    assert await disabled.count() == 1, 'report button enabled without a reason'
    await click_text(pg, 'Falsche oder irreführende Angaben')
    await shot(pg, 'report')
    await click_text(pg, 'Meldung senden')
    await expect_text(pg, 'Danke für deine Meldung')
    await click_text(pg, 'Fertig')
    await expect_path(pg, '/karte')
    hidden = await pg.evaluate(state, 'hidden')
    assert hidden == {'the-party': True}, f'event not hidden: {hidden}'
    reports = await pg.evaluate("JSON.parse(localStorage.getItem('hyveup-mock-backend')).reports")
    assert len(reports) == 1 and reports[0]['reason'] == 'misleading', f'report not saved: {reports}'
    # A direct link says it is hidden and can undo it.
    await pg.goto(base + '/event/the-party')
    await expect_text(pg, 'Du hast dieses Event ausgeblendet.', 15000)
    await click_text(pg, 'Wieder anzeigen')
    await expect_text(pg, 'Informationen')

    # Blocking an organizer hides their events and profile.
    await pg.goto(base + '/organizer/n-club')
    await expect_text(pg, 'Events', 15000)
    await pg.get_by_label('Veranstalter melden').click()
    await expect_text(pg, 'Club N! blockieren', 8000)
    await click_text(pg, 'Etwas anderes')
    await click_text(pg, 'Meldung senden')
    await click_text(pg, 'Fertig')
    await expect_path(pg, '/karte')
    blocked = await pg.evaluate(state, 'blocked')
    assert blocked == {'n-club': True}, f'organizer not blocked: {blocked}'
    saved = await pg.evaluate("JSON.parse(localStorage.getItem('hyveup-mock-backend')).hidden")
    assert saved == {'demo-emma': {'events': [], 'organizers': ['n-club']}}, f'block not saved with the account: {saved}'
    # Saved with the account: forgotten on logout, back after logging in.
    await pg.goto(base + '/profil')
    await click_text(pg, 'Logout')
    await expect_path(pg, '/login')
    assert await pg.evaluate(state, 'blocked') == {}, 'block kept after logout'
    await login(pg, base, 'emma@hyve.de')
    await pg.wait_for_function("JSON.parse(localStorage.getItem('hyveup-app')).state.blocked['n-club'] === true", timeout=8000)
    await pg.goto(base + '/event/the-party')
    await expect_text(pg, 'Du hast Club N! blockiert.', 15000)
    # Profil lists it and can undo it.
    await pg.goto(base + '/profil')
    await click_text(pg, 'Ausgeblendet & blockiert')
    await expect_text(pg, 'Blockierte Veranstalter', 15000)
    await expect_text(pg, 'Club N!')
    await shot(pg, 'hidden-list')
    await click_text(pg, 'Blockierung aufheben')
    await expect_text(pg, 'Du hast nichts ausgeblendet oder blockiert.')
    await pg.goto(base + '/event/the-party')
    await expect_text(pg, 'Informationen', 15000)


async def flow_user_signup(pg, base):
    await pg.goto(base + '/register/role')
    await expect_text(pg, 'Profil anlegen', 15000)
    await click_text(pg, 'User')
    # Under 16 can't continue and is told why; the birthday line says who sees it.
    young = datetime.date.today() - datetime.timedelta(days=15 * 365)
    await fill(pg, 'Vorname', 'Mia')
    await fill(pg, 'Geburtstag', young.strftime('%d%m%Y'))
    await expect_text(pg, 'hyve up ist erst ab 16 Jahren')
    await expect_text(pg, 'Deinen Geburtstag sieht niemand außer uns')
    await shot(pg, 'signup-under-16')
    for placeholder, value in (('Vorname', 'Mia'), ('Nachname (optional)', 'Test'), ('Nutzername (optional)', 'mia'), ('Geburtstag', '01021999')):
        await fill(pg, placeholder, value)
    await click_text(pg, 'Weiter')
    # A reload one step later has lost the details: back to them instead of an account without a name.
    await expect_path(pg, '/register/credentials')
    await pg.reload()
    await expect_path(pg, '/register/personal', 15000)
    await fill(pg, 'Vorname', 'Mia')
    await fill(pg, 'Geburtstag', '01021999')
    await click_text(pg, 'Weiter')
    await fill(pg, 'E-Mail', 'mia@hyve.de')
    await fill(pg, 'Passwort', 'supersecret')
    await fill(pg, 'Passwort wiederholen', 'supersecret')
    # The terms line under the button links to the terms; back keeps what was typed.
    await expect_text(pg, 'Mit der Registrierung akzeptierst du')
    await pg.get_by_role('link', name='Nutzungsbedingungen').locator('visible=true').first.click()
    await expect_path(pg, '/info/nutzungsbedingungen')
    await expect_text(pg, '2. Konto')
    await pg.get_by_label('Zurück').locator('visible=true').first.click()
    await expect_path(pg, '/register/credentials')
    await click_text(pg, 'Weiter')
    await pg.get_by_label('Bestätigungscode eingeben').click()
    await pg.keyboard.type('123456')
    await click_text(pg, 'Bestätigen')
    await fill(pg, 'Suche nach einer Stadt', 'München')
    await click_text(pg, 'Weiter')
    await expect_text(pg, 'Los geht’s!')
    await click_text(pg, 'Los geht’s!')
    await expect_path(pg, '/karte')


async def flow_signup_resumes(pg, base):
    """The code step survives a reload and a restart (people fetch the code from their mail app)."""
    async def to_code(email):
        await pg.goto(base + '/register/role')
        await expect_text(pg, 'Profil anlegen', 15000)
        await click_text(pg, 'User')
        # Nachname and Nutzername are optional.
        for placeholder, value in (('Vorname', 'Lea'), ('Geburtstag', '01021999')):
            await fill(pg, placeholder, value)
        await click_text(pg, 'Weiter')
        await fill(pg, 'E-Mail', email)
        await fill(pg, 'Passwort', 'supersecret')
        await fill(pg, 'Passwort wiederholen', 'supersecret')
        await click_text(pg, 'Weiter')
        await expect_text(pg, f'an {email} gesendet')

    async def enter_code():
        await pg.get_by_label('Bestätigungscode eingeben').locator('visible=true').first.click()
        await pg.keyboard.type('123456')
        await click_text(pg, 'Bestätigen')
        await expect_text(pg, 'Was ist deine')

    # A fresh start opens the code step again, with the address; back starts over instead of looping.
    await to_code('lea@hyve.de')
    await pg.goto(base + '/')
    await expect_path(pg, '/register/verify', 10000)
    await expect_text(pg, 'an lea@hyve.de gesendet')
    await axe_check(pg, 'code step after a restart')
    await shot(pg, 'signup-code-resumed')
    await pg.get_by_label('Zurück').locator('visible=true').first.click()
    await expect_path(pg, '/register/personal')
    await pg.goto(base + '/')
    await pg.wait_for_function("() => ['/karte', '/login'].includes(location.pathname)", timeout=10000)
    # Logging in with the unconfirmed address leads to the code step, not to a dead end.
    await pg.goto(base + '/login')
    await fill(pg, 'E-Mail', 'lea@hyve.de')
    await fill(pg, 'Passwort', 'supersecret')
    await click_text(pg, 'Login')
    await expect_path(pg, '/register/verify')
    await expect_text(pg, 'an lea@hyve.de gesendet')
    # A reload on the code step keeps the address, so the code still works.
    await pg.reload()
    await expect_text(pg, 'an lea@hyve.de gesendet', 15000)
    await enter_code()


async def flow_company_signup(pg, base):
    await pg.goto(base + '/register/role')
    await expect_text(pg, 'Profil anlegen', 15000)
    await click_text(pg, 'Unternehmen')
    await expect_text(pg, 'Kontaktdaten')
    # The link for organizer mails opens the same step directly, in a fresh tab without history.
    await pg.goto(base + '/veranstalter')
    await expect_path(pg, '/register/contact', 15000)
    await expect_text(pg, 'Kontaktdaten')
    await fill(pg, 'Name der Veranstaltungsorganisation', 'Kulturkeller')
    await fill(pg, 'Telefonnummer', '089 123456')
    await fill(pg, 'Adresse', 'Tegernseer Landstraße 75, 81539 München')
    await click_text(pg, 'Weiter')
    await fill(pg, 'E-Mail', 'hallo@kulturkeller.de')
    await fill(pg, 'Passwort', 'supersecret')
    await fill(pg, 'Passwort wiederholen', 'supersecret')
    await expect_text(pg, 'Mit der Registrierung akzeptieren Sie')
    await click_text(pg, 'Weiter')
    await pg.get_by_label('Bestätigungscode eingeben').click()
    await pg.keyboard.type('123456')
    await click_text(pg, 'Bestätigen')
    await expect_text(pg, 'Vielen Dank für Ihre Registrierung!')
    await click_text(pg, 'Alles klar!')
    await click_text(pg, 'Los geht’s!')
    await expect_path(pg, '/karte')
    await pg.get_by_role('tab', name='Profil').click()
    await expect_text(pg, 'Kulturkeller')
    # Its own event gets a copy button on the Profil card (the weekly night in two taps).
    await pg.get_by_role('tab', name='Erstelle').click()
    await fill(pg, 'Titel...', 'Kellerjazz')
    await fill_schedule(pg, '20:00')
    await fill_address(pg, 'Leopoldstraße 50')
    await click_top(pg, 'div', 'Event erstellen')
    await expect_path(pg, '/event/')
    await pg.goto(base + '/profil')
    await expect_text(pg, 'Kellerjazz', 15000)
    # Views count for the numbers, but not the organizer's own (it just opened the event page).
    await expect_text(pg, 'Ihre Events wurden 0× aufgerufen')
    await axe_check(pg, 'company Profil with own event')
    await shot(pg, 'company-profile-copy')
    await click_top(pg, '[aria-label="„Kellerjazz“ als neues Event kopieren"]')
    await expect_path(pg, '/event-copy/')
    await expect_text(pg, 'Kopie von „Kellerjazz“')
    await expect_text(pg, 'Prüfen Sie Datum und Zeit.')
    await click_top(pg, 'div', 'Event erstellen')
    await expect_path(pg, '/event/')
    await pg.go_back()
    await expect_path(pg, '/profil')
    await pg.wait_for_function(
        "() => document.querySelectorAll('[aria-label=\"„Kellerjazz“ als neues Event kopieren\"]').length >= 2", timeout=8000
    )


async def flow_admin(pg, base):
    # A company signs up through the organizer link ...
    await pg.goto(base + '/veranstalter')
    await expect_path(pg, '/register/contact', 15000)
    await fill(pg, 'Name der Veranstaltungsorganisation', 'Bar Neun')
    await fill(pg, 'Telefonnummer', '089 999')
    await fill(pg, 'Adresse', 'Neunerweg 9, 80331 München')
    await click_text(pg, 'Weiter')
    await fill(pg, 'E-Mail', 'hallo@bar-neun.de')
    await fill(pg, 'Passwort', 'supersecret')
    await fill(pg, 'Passwort wiederholen', 'supersecret')
    await click_text(pg, 'Weiter')
    await pg.get_by_label('Bestätigungscode eingeben').click()
    await pg.keyboard.type('123456')
    await click_text(pg, 'Bestätigen')
    await expect_text(pg, 'Vielen Dank für Ihre Registrierung!')
    await pg.goto(base + '/profil')
    await click_text(pg, 'Logout')
    await expect_path(pg, '/login')
    # ... and someone reports an event; people don't see "Verwaltung".
    await login(pg, base, 'emma@hyve.de')
    await pg.goto(base + '/event/the-party')
    await expect_text(pg, 'Informationen', 15000)
    await pg.get_by_label('Melden', exact=True).click()
    await click_text(pg, 'Betrug oder Spam')
    await click_text(pg, 'Meldung senden')
    await click_text(pg, 'Fertig')
    await pg.goto(base + '/profil')
    await expect_text(pg, 'Gespeichert & Voucher', 15000)
    assert await pg.locator('text=Verwaltung >> visible=true').count() == 0, 'Verwaltung shown to a person'
    await pg.goto(base + '/verwaltung')
    await expect_text(pg, 'Das ist nur für das hyve up Team.', 15000)
    await pg.goto(base + '/profil')
    await click_text(pg, 'Logout')
    await expect_path(pg, '/login')

    # The team verifies the company and decides the report.
    await login(pg, base, 'team@hyveup.de')
    await pg.goto(base + '/profil')
    await click_text(pg, 'Verwaltung')
    await expect_path(pg, '/verwaltung')
    await expect_text(pg, 'Bar Neun', 15000)
    await expect_text(pg, 'Unternehmen (1)')
    await expect_text(pg, 'Wartet')
    await axe_check(pg, 'Verwaltung, Unternehmen')
    await shot(pg, 'admin-companies')
    await pg.get_by_role('button', name='Verifizieren', exact=True).click()
    await expect_text(pg, 'Haken entfernen')
    await expect_text(pg, 'Verifiziert')
    org = await pg.evaluate("JSON.parse(localStorage.getItem('hyveup-mock-backend')).organizers.find(o => o.name === 'Bar Neun')")
    assert org['verified'] is True, f'not verified: {org}'

    # Once Bar Neun has an event, its card offers the welcome mail with the note for the door.
    await pg.evaluate("""() => {
      const data = JSON.parse(localStorage.getItem('hyveup-mock-backend'));
      const o = data.organizers.find(o => o.name === 'Bar Neun');
      const day = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
      data.events.push({ id: 'bar-neun-quiz', title: 'Neuner Quiz', tagline: 'Quiz', description: 'Quiz', category: 'party',
        date: day, start: '20:00', end: '23:00', venue: 'Bar Neun', district: 'Altstadt', city: 'München',
        address: o.address, coordinate: { latitude: 48.137, longitude: 11.575 }, prices: [{ label: 'Eintritt', amount: 0 }],
        deal: { type: 'drink', title: 'Freigetränk', description: 'Ein Getränk', code: 'NEUN9', terms: 'Bis 21 Uhr' },
        organizer: o, images: [], likes: 0, createdBy: data.accounts && Object.values(data.accounts).find(a => a.organizerId === o.id)?.id });
      localStorage.setItem('hyveup-mock-backend', JSON.stringify(data));
    }""")
    await pg.reload()
    await expect_text(pg, 'Willkommens-Mail zu „Neuner Quiz“', 15000)
    await expect_text(pg, 'mit Hinweis für die Tür')
    await pg.evaluate("() => { window.__opened = []; window.open = (url) => { window.__opened.push(String(url)); return null; }; }")
    await pg.get_by_role('button', name='Willkommens-Mail schreiben', exact=True).click()
    await pg.wait_for_function('() => window.__opened.length > 0', timeout=5000)
    mail = urllib.parse.unquote(await pg.evaluate('() => window.__opened[0]'))
    assert mail.startswith('mailto:hallo@bar-neun.de?subject=Bar Neun ist live auf hyve up'), mail[:120]
    for part in ('https://hyveup.de/organizer/', 'lila Haken', 'den Code NEUN9', 'hyve up Deal: Freigetränk', 'Gilt: Bis 21 Uhr.'):
        assert part in mail, f'welcome mail without {part!r}: {mail}'
    await shot(pg, 'admin-welcome')

    await pg.get_by_role('button', name='Meldungen (1)', exact=True).click()
    await expect_text(pg, 'The Party')
    await expect_text(pg, 'Betrug oder Spam')
    await expect_text(pg, 'Eingang bestätigen (E-Mail)')
    await axe_check(pg, 'Verwaltung, Meldungen')
    await shot(pg, 'admin-reports')
    await pg.get_by_role('button', name='Bleibt online', exact=True).click()
    await expect_text(pg, 'Keine offenen Meldungen.')
    await pg.get_by_role('button', name='Entschieden', exact=True).click()
    await expect_text(pg, 'Person informieren (E-Mail)')
    reports = await pg.evaluate("JSON.parse(localStorage.getItem('hyveup-mock-backend')).reports")
    assert reports[0]['status'] == 'rejected', f'report not decided: {reports}'

    # Reopened, the report is decided again by taking the event down.
    await pg.get_by_role('button', name='Wieder öffnen', exact=True).click()
    await expect_text(pg, 'Noch keine entschiedenen Meldungen.')
    await pg.get_by_role('button', name='Offen', exact=True).click()
    await pg.get_by_role('button', name='Event löschen', exact=True).click()
    await expect_text(pg, 'wirklich löschen?')
    await axe_check(pg, 'Verwaltung, Event löschen')
    await shot(pg, 'admin-remove-event')
    await pg.get_by_role('button', name='Endgültig löschen', exact=True).click()
    await expect_text(pg, 'Keine offenen Meldungen.')
    await pg.get_by_role('button', name='Entschieden', exact=True).click()
    await expect_text(pg, 'The Party (gelöscht)')
    await expect_text(pg, 'Person informieren (E-Mail)')
    assert await pg.locator('text=Wieder öffnen >> visible=true').count() == 0, 'a removed event can be reopened'
    data = await pg.evaluate("JSON.parse(localStorage.getItem('hyveup-mock-backend'))")
    assert 'the-party' in data['removedSamples'], f'event not removed: {data.get("removedSamples")}'
    assert data['reports'][0]['status'] == 'resolved', f'report not resolved: {data["reports"]}'

    # The Monday numbers for each partner, with the mail ready to open.
    await pg.get_by_role('button', name='Partner', exact=True).click()
    await expect_text(pg, 'Ihrer Event-Seiten', 15000)
    await expect_text(pg, 'Bar Neun')
    await expect_text(pg, 'E-Mail schreiben')
    await axe_check(pg, 'Verwaltung, Partner')
    await shot(pg, 'admin-partners')
    await pg.get_by_role('button', name='Diese Woche', exact=True).click()
    await expect_text(pg, '(läuft noch)')
    assert await pg.locator('text=Per WhatsApp schicken >> visible=true').count() == 0, 'WhatsApp link for a landline'

    await pg.get_by_role('button', name='Zahlen', exact=True).click()
    await expect_text(pg, 'Echte kommende Events')
    await expect_text(pg, 'Offene Meldungen')
    # The anonymous funnel (browsers driven by a test aren't counted, so the rows exist with 0).
    await expect_text(pg, 'Wege durch die App')
    await expect_text(pg, 'Registrierung begonnen')
    await pg.get_by_role('button', name='30 Tage', exact=True).click()
    await expect_text(pg, 'Voucher gesichert')
    await expect_text(pg, 'Beta-Wochen')
    await expect_text(pg, 'Verifizierte Unternehmen')
    await axe_check(pg, 'Verwaltung, Zahlen')
    await shot(pg, 'admin-numbers')


async def flow_team_organizer(pg, base):
    # The team adds an organizer without an account and enters its event.
    await login(pg, base, 'team@hyveup.de')
    await pg.goto(base + '/verwaltung')
    await pg.get_by_role('button', name='Veranstalter', exact=True).click()
    await expect_text(pg, 'Noch keine Veranstalter ohne Konto.', 15000)
    await click_text(pg, 'Anlegen und Event eintragen')
    await expect_text(pg, 'Bitte gib den Namen des Veranstalters ein.')
    await fill(pg, 'z. B. Sing Circle', 'Sing Circle')
    await fill(pg, 'hello@beispiel.de', 'hello@singcircle.de')
    await axe_check(pg, 'Verwaltung, Veranstalter')
    await click_text(pg, 'Anlegen und Event eintragen')
    await expect_path(pg, '/verwaltung-event/')
    await expect_text(pg, 'Für „Sing Circle“', 15000)
    await shot(pg, 'admin-team-event')
    # "Von Website übernehmen" fills in the form (the demo gives one example for every link).
    await fill(pg, 'Link zur Event-Seite', 'singcircle.de/abend')
    await click_top(pg, 'div', 'Übernehmen')
    await expect_text(pg, 'Übernommen. Bitte alles prüfen, bevor du speicherst.', 15000)
    title_value = await pg.locator('input[placeholder="Titel..."] >> visible=true').first.input_value()
    assert title_value == 'Winterjazz im Keller', title_value
    await axe_check(pg, 'Event eintragen, übernommen')
    # A calendar page ("programm" in the demo) offers its other upcoming events to pick from.
    await fill(pg, 'Link zur Event-Seite', 'club-n.de/programm')
    await click_top(pg, 'div', 'Übernehmen')
    await expect_text(pg, 'Auf der Seite stehen 3 kommende Events.', 15000)
    await pg.get_by_role('button', name=re.compile('Salsa-Nacht')).first.click()
    title_value = await pg.locator('input[placeholder="Titel..."] >> visible=true').first.input_value()
    assert title_value == 'Salsa-Nacht', title_value
    assert await pg.get_by_text('Bild übernehmen', exact=True).count() == 0, 'picture offered for an event without one'
    await axe_check(pg, 'Event eintragen, Kalenderseite')
    await shot(pg, 'admin-team-event-choices')
    await pg.get_by_role('button', name=re.compile('Winterjazz im Keller')).first.click()
    title_value = await pg.locator('input[placeholder="Titel..."] >> visible=true').first.input_value()
    assert title_value == 'Winterjazz im Keller', title_value
    # The page's picture only on request (the organizer's okay); it becomes the cover.
    await click_top(pg, 'div', 'Bild übernehmen')
    await expect_text(pg, 'Bild der Seite ist jetzt das Titelbild.', 15000)
    await pg.locator('[aria-label="Titelbild ändern"] >> visible=true').first.wait_for(timeout=8000)
    await shot(pg, 'admin-team-event-imported')
    await fill(pg, 'Titel...', 'Sing Circle Abend')
    await fill_schedule(pg, '19:30')
    await fill_address(pg, 'Leopoldstraße 50')
    await click_top(pg, 'div', 'Event eintragen')
    # From a calendar page the form stays open with the next event of the page, the saved one ticked.
    await expect_text(pg, '„Sing Circle Abend“ ist eingetragen.', 15000)
    await expect_text(pg, 'Auf der Seite stehen 3 kommende Events, 1 davon schon eingetragen.')
    title_value = await pg.locator('input[placeholder="Titel..."] >> visible=true').first.input_value()
    assert title_value == 'Salsa-Nacht', title_value
    await pg.get_by_text(re.compile('✓ .*Winterjazz im Keller')).first.wait_for(timeout=8000)
    assert await pg.get_by_role('button', name=re.compile('Winterjazz im Keller')).count() == 0, 'entered event can be picked again'
    assert await pg.locator('[aria-label="Titelbild hinzufügen"] >> visible=true').count() > 0, 'cover of the saved event kept'
    # Back at the top, so the next event's line and title are what the team member sees.
    top = await pg.locator('input[placeholder="Titel..."] >> visible=true').first.evaluate('e => e.getBoundingClientRect().top')
    assert 0 <= top < await pg.evaluate('innerHeight'), f'form not scrolled to the top ({top})'
    await shot(pg, 'admin-team-event-next')
    # This one names no price: the team may leave it open, and it is neither "Gratis" nor "Infinity €".
    await expect_text(pg, 'Kein Preis bekannt? Lass das Feld leer. Gratis? Trag 0 ein.')
    await click_top(pg, 'div', 'Event eintragen')
    await expect_text(pg, '„Salsa-Nacht“ ist eingetragen.', 15000)
    data = await pg.evaluate("JSON.parse(localStorage.getItem('hyveup-mock-backend'))")
    salsa = next(e for e in data['events'] if e['title'] == 'Salsa-Nacht')
    assert salsa['prices'] == [], salsa['prices']
    await pg.goto(base + '/karte')
    await pg.get_by_label('Listenansicht').click()
    await expect_text(pg, 'Salsa-Nacht')
    await pg.locator('text=Salsa-Nacht >> visible=true').first.scroll_into_view_if_needed()
    await shot(pg, 'list-without-price')
    assert await pg.get_by_text('Infinity').count() == 0, 'an event without a price shows "Infinity €"'
    await pg.goto(base + '/event/' + salsa['id'])
    await expect_text(pg, 'Infos zum Preis auf der Website', 15000)
    data = await pg.evaluate("JSON.parse(localStorage.getItem('hyveup-mock-backend'))")
    event = next(e for e in data['events'] if e['title'] == 'Sing Circle Abend')
    await pg.goto(base + '/event/' + event['id'])
    await expect_text(pg, 'Sing Circle Abend')
    await expect_text(pg, 'Sing Circle')
    # The team member who entered it can change it.
    assert await pg.get_by_label('Event bearbeiten').count() > 0, 'no pencil on the team event'
    assert event['organizer']['name'] == 'Sing Circle' and event['organizer']['id'].startswith('team-'), event['organizer']
    await pg.goto(base + '/verwaltung')
    await pg.get_by_role('button', name='Veranstalter', exact=True).click()
    await expect_text(pg, '2 Events, 2 kommend', 15000)
    await expect_text(pg, 'hello@singcircle.de')
    await shot(pg, 'admin-team-organizers')
    # The team corrects its details; the event shows the new name.
    card = pg.locator('[data-testid^="team-organizer-"] >> visible=true').first
    await card.get_by_text('Angaben ändern', exact=True).click()
    await expect_text(pg, '„Sing Circle“ ändern')
    await card.locator('input[placeholder="z. B. Sing Circle"]').fill('Sing Circle München')
    await card.locator('input[placeholder="Straße, München"]').fill('LEGAL Club, München')
    await axe_check(pg, 'Verwaltung, Veranstalter ändern')
    await shot(pg, 'admin-team-organizer-edit')
    await card.get_by_text('Speichern', exact=True).click()
    await expect_text(pg, 'LEGAL Club, München', 15000)
    await expect_text(pg, 'Sing Circle München')
    data = await pg.evaluate("JSON.parse(localStorage.getItem('hyveup-mock-backend'))")
    event = next(e for e in data['events'] if e['title'] == 'Sing Circle Abend')
    assert event['organizer']['name'] == 'Sing Circle München', event['organizer']
    # The team sets its logo from the card; it is saved for the organizer and shows on its profile.
    async with pg.expect_file_chooser() as chooser:
        await card.locator('[aria-label="Logo hinzufügen"]').first.click()
    await (await chooser.value).set_files(os.path.join(REPO, 'assets/images/events/concert.jpg'))
    await pg.wait_for_function(JPEG_IMG, timeout=10000)
    await expect_text(pg, 'Logo ändern')
    await shot(pg, 'admin-team-organizer-logo')
    data = await pg.evaluate("JSON.parse(localStorage.getItem('hyveup-mock-backend'))")
    assert (data['logos'].get(event['organizer']['id']) or '').startswith('data:image/jpeg'), data['logos']
    # Its profile lists the event.
    await click_text(pg, 'Profil ansehen')
    await expect_path(pg, '/organizer/')
    await expect_text(pg, 'Sing Circle Abend', 15000)
    # A second team member changes the event too (not only whoever entered it).
    await pg.goto(base + '/profil')
    await click_text(pg, 'Logout')
    await expect_path(pg, '/login')
    await login(pg, base, 'team2@hyveup.de')
    await pg.goto(base + '/event/' + event['id'])
    await expect_text(pg, 'Sing Circle Abend', 15000)
    await pg.get_by_label('Event bearbeiten').click()
    await expect_path(pg, '/event-edit/')
    await expect_text(pg, 'Änderungen speichern', 15000)
    await fill(pg, 'Titel...', 'Sing Circle Weihnachtsabend')
    await click_top(pg, 'div', 'Änderungen speichern')
    await expect_path(pg, '/event/')
    await expect_text(pg, 'Sing Circle Weihnachtsabend', 15000)
    data = await pg.evaluate("JSON.parse(localStorage.getItem('hyveup-mock-backend'))")
    changed = next(e for e in data['events'] if e['id'] == event['id'])
    assert changed['title'] == 'Sing Circle Weihnachtsabend' and changed['createdBy'] == event['createdBy'], changed
    # Sing Circle signs up as a company with the same address; the team hands the organizer over.
    await pg.goto(base + '/profil')
    await click_text(pg, 'Logout')
    await expect_path(pg, '/login')
    await pg.goto(base + '/veranstalter')
    await expect_path(pg, '/register/contact', 15000)
    await fill(pg, 'Name der Veranstaltungsorganisation', 'Sing Circle e.V.')
    await fill(pg, 'Telefonnummer', '089 765432')
    await fill(pg, 'Adresse', 'Leopoldstraße 50, 80802 München')
    await click_text(pg, 'Weiter')
    await fill(pg, 'E-Mail', 'hello@singcircle.de')
    await fill(pg, 'Passwort', 'supersecret')
    await fill(pg, 'Passwort wiederholen', 'supersecret')
    await click_text(pg, 'Weiter')
    await pg.get_by_label('Bestätigungscode eingeben').click()
    await pg.keyboard.type('123456')
    await click_text(pg, 'Bestätigen')
    await expect_text(pg, 'Vielen Dank für Ihre Registrierung!')
    await click_text(pg, 'Alles klar!')
    await click_text(pg, 'Los geht’s!')
    await expect_path(pg, '/karte')
    await pg.goto(base + '/profil')
    await click_text(pg, 'Logout')
    await expect_path(pg, '/login')
    await login(pg, base, 'team2@hyveup.de')
    await pg.goto(base + '/verwaltung')
    await pg.get_by_role('button', name='Veranstalter', exact=True).click()
    await expect_text(pg, 'Hat jetzt ein eigenes Unternehmenskonto: Sing Circle e.V. (hello@singcircle.de)', 15000)
    card = pg.locator('[data-testid^="team-organizer-"] >> visible=true').first
    await card.get_by_text('An Konto übergeben', exact=True).click()
    await expect_text(pg, '„Sing Circle München“ wirklich übergeben?')
    await axe_check(pg, 'Verwaltung, Veranstalter übergeben')
    await shot(pg, 'admin-team-organizer-handover')
    await card.get_by_text('Übergeben', exact=True).click()
    await expect_text(pg, 'Noch keine Veranstalter ohne Konto.', 15000)
    data = await pg.evaluate("JSON.parse(localStorage.getItem('hyveup-mock-backend'))")
    handed = next(e for e in data['events'] if e['id'] == event['id'])
    company = data['accounts']['hello@singcircle.de']
    assert handed['createdBy'] == company['id'] and company['organizerId'] == event['organizer']['id'], (handed, company)
    assert handed['organizer']['name'] == 'Sing Circle e.V.', handed['organizer']
    # The team no longer gets the pencil; the company does, and finds the event on its Profil.
    await pg.goto(base + '/event/' + event['id'])
    await expect_text(pg, 'Sing Circle Weihnachtsabend', 15000)
    assert await pg.get_by_label('Event bearbeiten').count() == 0, 'team still has the pencil after the hand-over'
    await pg.goto(base + '/profil')
    await click_text(pg, 'Logout')
    await expect_path(pg, '/login')
    await login(pg, base, 'hello@singcircle.de')
    await pg.goto(base + '/profil')
    await expect_text(pg, 'Sing Circle Weihnachtsabend', 15000)
    await pg.goto(base + '/event/' + event['id'])
    await expect_text(pg, 'Sing Circle Weihnachtsabend', 15000)
    assert await pg.get_by_label('Event bearbeiten').count() > 0, 'no pencil for the company after the hand-over'


async def flow_password_reset(pg, base):
    await pg.goto(base + '/login')
    await expect_text(pg, 'Passwort vergessen?', 15000)
    await click_text(pg, 'Passwort vergessen?')
    await fill(pg, 'E-Mail', 'emma@hyve.de')
    await click_text(pg, 'Bestätigen')
    await fill(pg, 'Code', '123456')
    await click_text(pg, 'Bestätigen')
    await fill(pg, 'Passwort', 'supersecret')
    await fill(pg, 'Passwort wiederholen', 'supersecret')
    await click_text(pg, 'Bestätigen')
    await expect_path(pg, '/login')


async def flow_company_demo(pg, base):
    # A guest claims the voucher of a Club N! event first, so the club sees it in its numbers.
    await login(pg, base, 'emma@hyve.de')
    await pg.goto(base + '/event/the-party')
    await expect_text(pg, 'Tippe hier und sichere dir den Code', 15000)
    await click_text(pg, 'Tippe hier und sichere dir den Code')
    await click_text(pg, 'Voucher sichern')
    await expect_text(pg, 'Voucher gesichert ✓')
    await login(pg, base, 'info@club-n.de')
    await pg.get_by_role('tab', name='Profil').click()
    await expect_text(pg, 'Club N!')
    await expect_text(pg, 'Logout')
    # Numbers for organizers: saves and vouchers per event and in total.
    await expect_text(pg, 'Ihre Events wurden')
    await expect_text(pg, '1 Voucher geholt')
    # ... and what the last 7 days brought (Emma's claim just now).
    await expect_text(pg, 'Letzte 7 Tage:')
    await shot(pg, 'company-profile')


AXE_JS = os.path.join(REPO, 'node_modules', 'axe-core', 'axe.min.js')
AXE_RUN = """async () => {
  const r = await axe.run(document, {runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']});
  return r.violations.map(v => `${v.id} (${v.nodes.length}×): ${v.nodes[0].html.slice(0, 120)}`);
}"""


async def axe_check(pg, where):
    """Fails on any WCAG 2.1 A/AA problem axe-core finds on the current screen."""
    await pg.wait_for_timeout(1200)  # images and sheets settle
    if not await pg.evaluate('typeof axe !== "undefined"'):
        await pg.add_script_tag(path=AXE_JS)
    problems = await pg.evaluate(AXE_RUN)
    if problems:
        raise AssertionError(f'accessibility on {where}: ' + ' | '.join(problems))


async def flow_accessibility(pg, base):
    # Signed out: onboarding, login, sign-up and the legal pages.
    for path in ['/onboarding', '/login', '/register/role', '/info/datenschutz']:
        await pg.goto(base + path)
        await pg.wait_for_load_state('networkidle')
        await axe_check(pg, path)
    # A guest: the tabs that ask to log in.
    for path in ['/profil', '/erstelle']:
        await pg.goto(base + path)
        await expect_text(pg, 'Registrieren', 15000)
        await axe_check(pg, 'guest ' + path)
    # A person: the tabs, the list, the filter sheet, an event with its voucher sheet, Profil's screens.
    await login(pg, base, 'emma@hyve.de')
    await axe_check(pg, '/karte')
    await pg.get_by_label('Listenansicht').click()
    await axe_check(pg, 'Karte list')
    await click_top(pg, '[aria-label="Suche: München"]')
    await expect_text(pg, 'Categories')
    await axe_check(pg, 'filter sheet')
    for path in ['/entdecke', '/erstelle', '/profil', '/saved', '/hidden', '/profile-edit', '/account-delete', '/organizer/n-club']:
        await pg.goto(base + path)
        await axe_check(pg, path)
    await pg.goto(base + '/event/the-party')
    await expect_text(pg, 'Tippe hier und sichere dir den Code', 15000)
    await axe_check(pg, '/event/the-party')
    await click_text(pg, 'Tippe hier und sichere dir den Code')
    await expect_text(pg, 'Voucher sichern')
    await axe_check(pg, 'voucher sheet')
    # A company: its Profil with the numbers.
    await login(pg, base, 'info@club-n.de')
    await pg.goto(base + '/profil')
    await expect_text(pg, 'Ihre Events wurden', 15000)
    await axe_check(pg, 'company Profil')


# Is the keyboard focus visible? Every control shows the purple ring (public/index.html), text
# fields their purple border, the date and time fields (invisible inputs) a ring on their box.
FOCUS_JS = """() => {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const ring = e => { const s = getComputedStyle(e); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 && s.outlineColor === 'rgb(98, 12, 246)'; };
  const name = (el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.textContent || el.tagName).trim().slice(0, 40);
  if (ring(el)) return {ok: true, name};
  if (/^(INPUT|TEXTAREA)$/.test(el.tagName)) {
    for (let a = el.parentElement, i = 0; a && i < 3; a = a.parentElement, i++) {
      const s = getComputedStyle(a);
      if (s.borderTopColor === 'rgb(98, 12, 246)' && parseFloat(s.borderTopWidth) >= 1 || ring(a)) return {ok: true, name};
    }
  }
  return {ok: false, name};
}"""


async def tab_through(pg, where, presses=40):
    """Presses Tab and fails when a focused control shows no focus; returns the names reached."""
    names = []
    for _ in range(presses):
        await pg.keyboard.press('Tab')
        info = await pg.evaluate(FOCUS_JS)
        if info is None:
            continue
        if not info['ok']:
            raise AssertionError(f'no visible keyboard focus on {where}: "{info["name"]}"')
        names.append(info['name'])
    return names


async def tab_to(pg, label, presses=60):
    for _ in range(presses):
        await pg.keyboard.press('Tab')
        if await pg.evaluate('l => { const e = document.activeElement; return !!e && (e.getAttribute("aria-label") || e.textContent.trim()) === l; }', label):
            return
    raise AssertionError(f'Tab never reaches "{label}"')


async def flow_keyboard(pg, base):
    # Signed out: log in with the keyboard alone.
    await pg.goto(base + '/login')
    await expect_text(pg, 'Welcome Hyvers!', 15000)
    await tab_through(pg, '/login', 12)
    await pg.get_by_placeholder('E-Mail').first.focus()
    await pg.keyboard.type('emma@hyve.de')
    await pg.keyboard.press('Tab')
    await pg.keyboard.type('secret123')
    await tab_to(pg, 'Login')
    await pg.keyboard.press('Enter')
    await expect_path(pg, '/karte')
    await pg.wait_for_timeout(1500)
    await tab_through(pg, '/karte', 30)
    # The filter opens with Enter; the price slider moves with the arrow keys, Home/End and Page
    # Up/Down; Escape closes the sheet and the focus goes back to the search.
    await tab_to(pg, 'Suche: München')
    await pg.keyboard.press('Enter')
    await expect_text(pg, 'Categories')
    await pg.wait_for_timeout(500)
    await tab_through(pg, 'filter sheet', 25)
    await tab_to(pg, 'Höchstpreis')
    high = pg.locator('[aria-label="Höchstpreis"]')
    top = int(await high.get_attribute('aria-valuenow'))
    await pg.keyboard.press('ArrowLeft')
    assert int(await high.get_attribute('aria-valuenow')) == top - 1, 'ArrowLeft does not move the price slider'
    await pg.keyboard.press('Home')
    low = int(await pg.locator('[aria-label="Mindestpreis"]').get_attribute('aria-valuenow'))
    assert int(await high.get_attribute('aria-valuenow')) == low + 1, 'Home does not move the price slider'
    await pg.keyboard.press('End')
    assert int(await high.get_attribute('aria-valuenow')) == top, 'End does not move the price slider'
    await pg.keyboard.press('Escape')
    await pg.wait_for_function('() => ![...document.querySelectorAll("*")].some(e => e.textContent === "Categories" && e.offsetParent)', timeout=5000)
    assert await pg.evaluate('document.activeElement?.getAttribute("aria-label")') == 'Suche: München', 'focus lost after Escape'
    # A map dot opens its event card with Enter; the tab bar works with Enter as well.
    for _ in range(40):
        await pg.keyboard.press('Tab')
        if (await pg.evaluate('document.activeElement?.getAttribute("aria-label") || ""')).startswith('Event anzeigen: '):
            break
    else:
        raise AssertionError('Tab never reaches a map dot')
    await pg.keyboard.press('Enter')
    await pg.locator('[aria-label^="Event anzeigen: "][aria-pressed="true"]').first.wait_for(timeout=5000)
    assert await pg.evaluate('document.activeElement?.getAttribute("aria-pressed")') == 'true', 'focus lost after picking a map dot'
    await tab_to(pg, 'Profil')
    await pg.keyboard.press('Enter')
    await expect_path(pg, '/profil')
    await tab_through(pg, '/profil', 14)
    # Screens with a back button over a photo: it comes first.
    for path in ['/event/the-party', '/erstelle', '/organizer/n-club']:
        await pg.goto(base + path)
        await pg.wait_for_timeout(2000)
        names = await tab_through(pg, path, 25)
        assert names and names[0] == 'Zurück', f'{path}: first stop is "{names[0] if names else None}", not Zurück'
    await pg.goto(base + '/entdecke')
    await pg.wait_for_timeout(2000)
    await tab_through(pg, '/entdecke', 12)


NO_WEBGL_JS = """(() => {
  const real = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    return /webgl/i.test(type) ? null : real.call(this, type, ...rest);
  };
})()"""


async def flow_no_webgl(pg, base):
    # A browser without WebGL (some in-app browsers, old phones): the map can't start. Karte says so
    # instead of throwing, the cards and the list still work, and the event page's mini map stays calm.
    await pg.add_init_script(NO_WEBGL_JS)
    await login(pg, base, 'emma@hyve.de')
    await expect_text(pg, 'Die Karte lässt sich in diesem Browser nicht anzeigen', 15000)
    await expect_text(pg, 'The Party')
    await shot(pg, 'karte-no-webgl')
    await pg.get_by_label('Listenansicht').click()
    await expect_text(pg, 'Demnächst')
    await pg.goto(base + '/event/the-party')
    await expect_text(pg, 'The Party', 15000)
    await pg.wait_for_timeout(1500)
    if await pg.locator('text=Die Karte lässt sich in diesem Browser nicht anzeigen >> visible=true').count():
        raise AssertionError('the note shows on the mini map')


async def flow_offline(pg, base):
    # No connection: a pill says so on every screen, what is loaded stays; back online it goes.
    await login(pg, base, 'emma@hyve.de')
    await expect_text(pg, 'The Party')
    await pg.context.set_offline(True)
    await expect_text(pg, 'Keine Internetverbindung')
    await pg.get_by_role('tab', name='Entdecke').click()
    await expect_text(pg, 'Keine Internetverbindung')
    await shot(pg, 'offline')
    await pg.context.set_offline(False)
    await pg.locator('text=Keine Internetverbindung').wait_for(state='detached', timeout=8000)


# Finds text that is cut off, runs past its box or off the screen. Truncation with "…" is by design.
CLIPPED_JS = """() => {
  const out = [];
  const vw = window.innerWidth;
  const all = [...document.querySelectorAll('body *')];
  for (const el of all) {
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!own || /^(TEXTAREA|INPUT)$/.test(el.tagName)) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    // only what is on screen and on top (tab screens stay mounted)
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    let hiddenAnc = false;
    for (let a = el; a; a = a.parentElement) { const s = getComputedStyle(a); if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') { hiddenAnc = true; break; } }
    if (hiddenAnc) continue;
    const cx = Math.min(Math.max(r.x + 2, 0), vw - 1), cy = Math.min(Math.max(r.y + r.height / 2, 0), innerHeight - 1);
    if (r.top < 0 || r.bottom > innerHeight) continue;
    const hit = document.elementFromPoint(cx, cy);
    if (!hit || !(hit === el || el.contains(hit) || hit.contains(el))) continue;
    const text = el.textContent.trim().slice(0, 40);
    const clamp = cs.webkitLineClamp && cs.webkitLineClamp !== 'none' || cs.textOverflow === 'ellipsis';
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) {
      out.push(`${clamp ? 'truncated' : 'overflow'}: "${text}" (${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight})`);
      continue;
    }
    let hscroll = false;
    for (let a = el.parentElement; a; a = a.parentElement) { if (/(auto|scroll)/.test(getComputedStyle(a).overflowX)) { hscroll = true; break; } }
    if (!hscroll && (r.right > vw + 1 || r.x < -1)) { out.push(`off screen: "${text}"`); continue; }
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (/(auto|scroll)/.test(s.overflowY + s.overflowX)) break;
      if (s.overflowX === 'hidden' || s.overflowY === 'hidden' || s.overflow === 'clip') {
        const ar = a.getBoundingClientRect();
        if (r.bottom > ar.bottom + 1 || r.top < ar.top - 1 || r.right > ar.right + 1 || r.left < ar.left - 1) {
          out.push(`cut off: "${text}" (text ${Math.round(r.height)}px tall, box ${Math.round(ar.height)}px)`); break;
        }
      }
      if (/(auto|scroll)/.test(s.overflowY + s.overflowX)) break;
    }
  }
  return [...new Set(out)];
}"""


async def clipped_check(pg, where):
    await pg.wait_for_timeout(1000)
    problems = [p for p in await pg.evaluate(CLIPPED_JS) if not p.startswith('truncated')]
    if problems:
        raise AssertionError(f'large text on {where}: ' + ' | '.join(problems[:5]))


async def flow_large_text(pg, base):
    # The phones' text size at 200 %, simulated on the web by the Text wrapper (src/components/Text.tsx),
    # on a small phone; the tall window shows whole scrolling screens at once.
    await pg.add_init_script('window.__HYVE_FONT_SCALE__ = 2')
    for height in [812, 1800]:
        await pg.set_viewport_size({'width': 375, 'height': height})
        for path in ['/onboarding', '/login', '/register/role']:
            await pg.goto(base + path)
            await pg.wait_for_load_state('networkidle')
            await clipped_check(pg, f'{path} ({height})')
        await login(pg, base, 'emma@hyve.de')
        await clipped_check(pg, f'/karte ({height})')
        await pg.get_by_label('Listenansicht').click()
        await clipped_check(pg, f'Karte list ({height})')
        for path in ['/entdecke', '/erstelle', '/profil', '/saved', '/profile-edit', '/organizer/n-club', '/event/the-party']:
            await pg.goto(base + path)
            await pg.wait_for_load_state('networkidle')
            await clipped_check(pg, f'{path} ({height})')
        if height == 812:
            await shot(pg, 'large-text-event')
        await login(pg, base, 'info@club-n.de')
        await pg.goto(base + '/profil')
        await expect_text(pg, 'Ihre Events wurden', 15000)
        await clipped_check(pg, f'company Profil ({height})')
    await pg.set_viewport_size({'width': 375, 'height': 812})
    await pg.goto(base + '/karte')
    await expect_text(pg, 'Karte', 15000)
    await shot(pg, 'large-text-karte')


JPEG_IMG = "() => [...document.querySelectorAll('img')].some(i => i.src.startsWith('data:image/jpeg') && i.naturalWidth > 0)"


async def flow_profile_photo(pg, base):
    # A person: the demo picture shows, a new one replaces it, removing it shows the initials.
    await login(pg, base, 'emma@hyve.de')
    await pg.get_by_role('tab', name='Profil').click()
    await pg.locator('img[alt="Profilbild"] >> visible=true').first.wait_for(timeout=8000)
    await click_top(pg, '[aria-label="Profil bearbeiten"]')
    await expect_text(pg, 'Persönliche Daten')
    async with pg.expect_file_chooser() as chooser:
        await pg.locator('[aria-label="Profilbild ändern"] >> visible=true').first.click()
    await (await chooser.value).set_files(os.path.join(REPO, 'assets/images/events/dancing.jpg'))
    await pg.wait_for_function(JPEG_IMG, timeout=10000)
    await shot(pg, 'profile-photo')
    # Saved right away and kept after a reload.
    await pg.reload()
    await expect_text(pg, 'Persönliche Daten', 15000)
    await pg.wait_for_function(JPEG_IMG, timeout=10000)
    await pg.locator('[aria-label="Profilbild entfernen"] >> visible=true').first.click()
    await expect_text(pg, 'Profilbild hinzufügen')
    await pg.goto(base + '/profil')
    await pg.locator('div[aria-label="Profilbild"] >> visible=true').first.wait_for(timeout=8000)
    await expect_text(pg, 'ES')
    # A company: the logo shows on its profile and on its events' organizer line.
    await login(pg, base, 'info@club-n.de')
    await pg.goto(base + '/profile-edit')
    await expect_text(pg, 'Kontaktdaten', 15000)
    async with pg.expect_file_chooser() as chooser:
        await pg.locator('[aria-label="Logo ändern"] >> visible=true').first.click()
    await (await chooser.value).set_files(os.path.join(REPO, 'assets/images/events/concert.jpg'))
    await pg.wait_for_function(JPEG_IMG, timeout=10000)
    await shot(pg, 'company-logo')
    await pg.goto(base + '/organizer/n-club')
    await expect_text(pg, 'Club N!', 15000)
    await pg.wait_for_function(JPEG_IMG, timeout=10000)


async def flow_delete_account(pg, base):
    await login(pg, base, 'lea@hyve.de')
    await pg.get_by_role('tab', name='Erstelle').click()
    await fill(pg, 'Titel...', 'Lösch mich')
    await fill_schedule(pg, '19:30')
    # Without the address search, the sample venues are suggested.
    await pg.route(PHOTON + '**', lambda route: route.abort())
    await fill_address(pg, 'Creative Hub')
    await expect_text(pg, 'Die Adresssuche ist gerade nicht erreichbar. Vorschläge aus hyve up:')
    await click_top(pg, '[aria-label="Creative Hub, Türkenstraße 21, 80799 München"]')
    await click_top(pg, 'div', 'Event erstellen')
    await expect_path(pg, '/event/')
    event_path = await pg.evaluate('location.pathname')
    await pg.goto(base + '/karte')
    await pg.get_by_role('tab', name='Profil').click()
    await click_top(pg, 'div', 'Konto löschen')
    await expect_path(pg, '/account-delete')
    await expect_text(pg, 'Konto endgültig löschen')
    # The button only works once the word is typed.
    await click_top(pg, 'div', 'Konto endgültig löschen')
    await pg.wait_for_timeout(300)
    if not (await pg.evaluate('location.pathname')).startswith('/account-delete'):
        raise AssertionError('deleted without the confirmation word')
    await fill(pg, 'Gib LÖSCHEN ein', 'löschen')
    await shot(pg, 'account-delete')
    await click_text(pg, 'Konto endgültig löschen')
    await expect_path(pg, '/login')
    # Signed out for good, and the account's event is gone.
    await pg.goto(base + '/')
    await expect_path(pg, '/login', 10000)
    await pg.goto(base + event_path)
    await expect_text(pg, 'Event nicht gefunden.', 15000)



WAITLIST_FN = 'https://cgdslqefwhxfoqtcrktp.supabase.co/functions/v1/waitlist'


async def flow_landing(pg, base):
    """Landing page at /willkommen: waitlist form, confirm and unsubscribe links (function mocked)."""
    import json
    requests, outside = [], []
    pg.on('request', lambda r: outside.append(r.url) if not r.url.startswith(base) and not r.url.startswith('data:') else None)

    async def fake_function(route):
        body = json.loads(route.request.post_data or '{}')
        requests.append(body)
        answers = {
            'join': {'status': 'pending', 'message': 'Fast geschafft! Wir haben dir eine E-Mail geschickt.'},
            'confirm': {'status': 'confirmed', 'message': 'Danke, du bist auf der Warteliste!'},
            'unsubscribe': {'status': 'unsubscribed', 'message': 'Du bist abgemeldet.'},
        }
        await route.fulfill(status=200, content_type='application/json',
                            headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps(answers[body['action']]))
    await pg.route(WAITLIST_FN, fake_function)

    await pg.goto(base + '/willkommen')
    await expect_text(pg, 'Sei dabei, wenn’s losgeht', 15000)
    font_ok = await pg.evaluate("document.fonts.ready.then(() => document.fonts.check('800 20px Rubik'))")
    assert font_ok, 'Rubik did not load from /willkommen/fonts'
    wide = await pg.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    assert wide <= 0, f'page scrolls sideways by {wide}px'
    await shot(pg, 'landing')

    await pg.locator('#role-veranstalter').check(force=True)
    await pg.fill('#wl-email', 'kontakt@club-test.de')
    await pg.fill('#wl-org', 'Club Test')
    await pg.click('#wl-submit')
    await expect_text(pg, 'Bitte bestätige, dass wir dir schreiben dürfen.')
    assert not requests, 'sent without consent'
    await pg.locator('#wl-consent').check()
    await pg.click('#wl-submit')
    await expect_text(pg, 'Fast geschafft! Wir haben dir eine E-Mail geschickt.')
    assert requests[-1] == {'action': 'join', 'email': 'kontakt@club-test.de', 'role': 'veranstalter',
                            'organization': 'Club Test', 'consent': True, 'consentVersion': '2026-10',
                            'website': ''}, requests[-1]

    token = '3f2b8c1e-5d4a-4e6f-9a0b-1c2d3e4f5a6b'
    await pg.goto(base + '/willkommen?bestaetigen=' + token)
    await expect_text(pg, 'Danke, du bist auf der Warteliste!')
    assert requests[-1] == {'action': 'confirm', 'token': token}
    assert 'bestaetigen' not in pg.url, 'token stays in the address bar'

    await pg.goto(base + '/willkommen?abmelden=' + token)
    await expect_text(pg, 'Von der Warteliste abmelden?')
    assert requests[-1]['action'] == 'confirm', 'unsubscribed without a click'
    await pg.click('#wl-unsub')
    await expect_text(pg, 'Du bist abgemeldet.')
    assert requests[-1] == {'action': 'unsubscribe', 'token': token}

    others = [u for u in outside if not u.startswith(WAITLIST_FN)]
    assert not others, f'requests to other sites: {others[:3]}'

FLOWS_ALL = [
    ('onboarding → login', flow_onboarding),
    ('looking around without an account: map, prompts, login and back', flow_guest),
    ('user login, tabs and create event with address search', flow_user_tabs),
    ('edit, copy and delete an own event', flow_edit_delete_event),
    ('remembers the login after a restart, logout forgets it', flow_remembers_login),
    ('legal pages from the login screen and by direct link', flow_legal_without_account),
    ('event page and organizer profile', flow_event),
    ('filters without results: message and reset', flow_empty_filters),
    ('voucher code shows after claiming, needs a login, stays claimed', flow_voucher),
    ('report an event and an organizer, hide and block, saved with the account, undo in Profil', flow_report),
    ('user sign-up', flow_user_signup),
    ('sign-up goes on after a reload, a restart or a login before the code', flow_signup_resumes),
    ('company sign-up', flow_company_signup),
    ('Verwaltung: the team verifies a company, decides a report and takes an event down', flow_admin),
    ('Verwaltung: the team enters an event for an organizer without an account', flow_team_organizer),
    ('password reset', flow_password_reset),
    ('company demo login (info@club-n.de)', flow_company_demo),
    ('profile picture and company logo', flow_profile_photo),
    ('account deletion removes the account and its events', flow_delete_account),
    ('landing page: waitlist, confirm and unsubscribe links', flow_landing),
    ('accessibility (axe-core, WCAG 2.1 AA) on the main screens and sheets', flow_accessibility),
    ('large system text (200 %): nothing cut off or off screen', flow_large_text),
    ('keyboard on the web: visible focus, login, filter and price slider, Escape, tab bar', flow_keyboard),
    ('offline: banner while the connection is gone', flow_offline),
    ('map without WebGL: a note instead of an error, cards and list still work', flow_no_webgl),
]
FLOWS = [f for f in FLOWS_ALL if not os.environ.get('ONLY') or os.environ['ONLY'] in f[0]]


async def main():
    if not os.path.exists(os.path.join(ROOT, 'index.html')):
        sys.exit(f'No web build in {ROOT}. Run: npx expo export -p web --output-dir dist')
    server, base = serve()
    failures = []
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for name, flow in FLOWS:
            pg = await browser.new_page(viewport={'width': 414, 'height': 896})
            await pg.route(PHOTON + '**', fake_photon)
            errors = []
            pg.on('pageerror', lambda e, errors=errors: errors.append(str(e)[:300]))
            try:
                await flow(pg, base)
                if errors:
                    raise AssertionError('page error: ' + errors[0])
                print(f'ok    {name}')
            except Exception as e:  # noqa: BLE001 - report every failing flow
                failures.append(name)
                print(f'FAIL  {name}: {str(e).splitlines()[0][:300]}')
                if SHOTS:
                    await shot(pg, 'FAIL-' + re.sub(r'[^A-Za-z0-9_-]+', '', name.split()[0]))  # no ':' (artifact upload refuses it)
            finally:
                await pg.close()
        await browser.close()
    server.shutdown()
    print(f'\n{len(FLOWS) - len(failures)}/{len(FLOWS)} flows passed')
    sys.exit(1 if failures else 0)


if __name__ == '__main__':
    asyncio.run(main())
