#!/usr/bin/env python3
"""Live check: the web build against the real Supabase project.

    EXPO_PUBLIC_SUPABASE_URL=… EXPO_PUBLIC_SUPABASE_ANON_KEY=… npx expo export -p web --output-dir dist
    EXPO_PUBLIC_SUPABASE_URL=… EXPO_PUBLIC_SUPABASE_ANON_KEY=… python3 scripts/live_check.py [dist-dir] [--db-only]

Run by the workflow "Live check" (.github/workflows/live-check.yml), because the cloud workspace of
the nightly runs can't reach *.supabase.co. Three parts:

1. The database as a visitor sees it (anon key, plain HTTP): events can be read, what must stay
   closed is closed (voucher codes, waitlist, reports, other people's data), and every database
   function of the migrations exists, so a missing migration shows up here.
2. The app in headless Chromium: map, feed, event page and organizer profile load from Supabase,
   and a login with a wrong password gets the German error message.

3. Only with SUPABASE_ACCESS_TOKEN set: a throwaway account signs up, likes, claims a voucher,
   creates, edits and deletes an event with a photo, sets a profile picture, resets its password
   and deletes itself (scripts/live_account.py). Nothing is left behind, and the only e-mail it can
   cause goes to the owner: reports ("Melden") whose e-mail was never sent are sent now.

Parts 1 and 2 write nothing. Each result is printed and, on GitHub, also written as an annotation
(readable with the check-runs API, unlike the job log).
"""
import asyncio
import functools
import http.server
import json
import os
import re
import sys
import threading
import urllib.error
import urllib.request
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

URL = os.environ.get('EXPO_PUBLIC_SUPABASE_URL', '').rstrip('/')
KEY = os.environ.get('EXPO_PUBLIC_SUPABASE_ANON_KEY', '')
HERE = os.path.dirname(os.path.abspath(__file__))
_paths = [a for a in sys.argv[1:] if not a.startswith('--')]
ROOT = os.path.abspath(_paths[0] if _paths else os.path.join(HERE, '..', 'dist'))
ON_GITHUB = os.environ.get('GITHUB_ACTIONS') == 'true'

# Sample data from supabase/seed.sql (generated from src/data/events.ts).
PARTY_ID = '860684ef-8681-b3b8-9e0f-07721fee2eab'
CLUB_N_ID = '5d513b3f-0ed9-2888-d5a5-71aff5d33f2e'

# Every function the migrations create, with arguments that make a call harmless. "exists" only
# needs PostgREST to know it (a permission error or an empty answer is fine, PGRST202 is not).
FUNCTIONS = {
    'events_in_view': {'p_south': 48.0, 'p_west': 11.4, 'p_north': 48.3, 'p_east': 11.8},
    'events_near': {'p_latitude': 48.137, 'p_longitude': 11.575},
    'my_vouchers': {},
    'my_event_stats': {},
    'event_ends_at': {'p_starts_on': '2026-11-14', 'p_start_time': '22:00', 'p_end_time': '04:00'},
    # The rest is closed to visitors (or refuses without a login), so a call changes nothing.
    'deal_code': {'p_event_id': PARTY_ID},
    'claim_voucher': {'p_event_id': PARTY_ID},
    'report_content': {'p_target_type': 'event', 'p_target_id': PARTY_ID, 'p_reason': 'live-check'},
    'delete_my_account': {},
    'prepare_account_deletion': {},
    # Internal helpers of the two above: not callable from the app at all.
    'team_successor': {'p_user': '00000000-0000-0000-0000-000000000000'},
    'has_team_organizer_events': {'p_user': '00000000-0000-0000-0000-000000000000'},
    'company_account_by_email': {'p_email': 'live-check@hyveup.de'},
    'waitlist_request': {'p_email': 'x', 'p_role': 'x', 'p_organization': 'x', 'p_consent_version': 'x'},
    'claim_report_notifications': {},
    'release_report_notifications': {'p_ids': []},
    'claim_company_notifications': {},
    'release_company_notifications': {'p_ids': []},
    'waitlist_confirm': {'p_token': '00000000-0000-0000-0000-000000000000'},
    'waitlist_unsubscribe': {'p_token': '00000000-0000-0000-0000-000000000000'},
    'move_sample_events': {},
    'add_partner_events': {'p_events': []},
    'beta_mail_recipients': {'p_limit': 0},
    'beta_mail_mark_sent': {'p_token': '00000000-0000-0000-0000-000000000000'},
    'beta_mail_status': {},
    # The team's "Verwaltung": refused without an admin login.
    'is_admin': {},
    'require_admin': {},
    'admin_numbers': {},
    'admin_companies': {},
    'admin_set_verification': {'p_organizer': '00000000-0000-0000-0000-000000000000', 'p_status': 'pending'},
    'admin_reports': {'p_open': True},
    'admin_set_report_status': {'p_report': '00000000-0000-0000-0000-000000000000', 'p_status': 'open'},
    'admin_remove_event': {'p_event': '00000000-0000-0000-0000-000000000000'},
    'admin_partner_numbers': {'p_weeks_back': 1},
    'admin_beta_weeks': {'p_weeks': 1},
    'admin_company_welcome': {'p_organizer': '00000000-0000-0000-0000-000000000000'},
    'admin_funnel': {'p_days': 7},
    'admin_team_organizers': {},
    'admin_create_organizer': {'p_name': 'live-check'},
    'admin_update_organizer': {'p_organizer': '00000000-0000-0000-0000-000000000000', 'p_name': 'live-check'},
    'admin_set_organizer_logo': {'p_organizer': '00000000-0000-0000-0000-000000000000', 'p_path': None},
    'admin_hand_over_organizer': {'p_organizer': '00000000-0000-0000-0000-000000000000', 'p_email': 'live-check@hyveup.de'},
    'beta_weeks': {'p_weeks': 1},
    # Open to visitors, but an empty message is dropped before anything is saved.
    'report_client_error': {'p_message': ''},
    # Open to visitors, but an unknown step is dropped, so nothing is counted.
    'track_app_step': {'p_step': 'live-check', 'p_visit': '00000000-0000-0000-0000-000000000000'},
    # Open to visitors, but an unknown event is ignored, so nothing is counted.
    'record_event_view': {'p_event': '00000000-0000-0000-0000-000000000000'},
}
# __tests__/live-check.test.ts fails when a migration adds a callable function that is missing here.

results = []


def report(ok, name, detail=''):
    results.append((ok, name, detail))
    print(f"{'ok  ' if ok else 'FAIL'}  {name}{': ' + detail if detail else ''}", flush=True)
    if ON_GITHUB and not ok:  # GitHub keeps 10 annotations per level and step: errors, then one summary
        text = f'{name}: {detail}' if detail else name
        print(f"::error title=Live check::{text.replace(chr(10), ' ')[:900]}", flush=True)


def call(method, path, body=None, headers=None):
    """Returns (status, parsed JSON or text). Never raises for HTTP errors."""
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(URL + path, data=data, method=method, headers={
        'apikey': KEY, 'Authorization': f'Bearer {KEY}', 'Content-Type': 'application/json',
        'Accept': 'application/json', **(headers or {})})
    try:
        with urllib.request.urlopen(req, timeout=20) as res:
            status, raw = res.status, res.read()
    except urllib.error.HTTPError as e:
        status, raw = e.code, e.read()
    except Exception as e:  # noqa: BLE001 - network errors are a result too
        return 0, str(e)
    try:
        return status, json.loads(raw or b'null')
    except ValueError:
        return status, raw.decode(errors='replace')[:300]


def check(name, fn):
    try:
        ok, detail = fn()
    except Exception as e:  # noqa: BLE001 - report every failing check
        ok, detail = False, f'{type(e).__name__}: {e}'
    report(ok, name, detail)


def rows_or_denied(status, body):
    """True when a visitor gets nothing: an error, or an empty list."""
    return status in (401, 403) or (status == 200 and body == []) or (
        isinstance(body, dict) and str(body.get('code', '')).startswith(('42501', 'PGRST')))


# ---------- 1. Database as a visitor ----------

def db_checks():
    def events():
        s, b = call('GET', '/rest/v1/event_cards?select=id,title&limit=100')
        ok = s == 200 and isinstance(b, list) and len(b) > 0
        return ok, f'{len(b)} events' if ok else f'HTTP {s} {str(b)[:200]}'
    check('events can be read (event_cards)', events)

    def party():
        s, b = call('GET', f'/rest/v1/event_cards?select=title&id=eq.{PARTY_ID}')
        return s == 200 and b and b[0]['title'] == 'The Party', f'HTTP {s} {str(b)[:200]}'
    check('sample event "The Party" is there', party)

    def link_preview():
        # The code behind shared event links (api/_event-preview.js, a Vercel function) against
        # the real database: same query, same row-level security, same columns.
        import subprocess
        script = ("require(process.argv[1]).buildEventPreview(process.argv[2])"
                  ".then(r => console.log(JSON.stringify({found: r.found, ...r.preview})))")
        out = subprocess.run(['node', '-e', script, os.path.join(HERE, '..', 'api', '_event-preview.js'), PARTY_ID],
                             capture_output=True, text=True, timeout=30)
        if out.returncode != 0:
            return False, out.stderr.strip()[:200]
        p = json.loads(out.stdout)
        ok = p['found'] and p['title'] == 'The Party · hyve up' and p['description'].startswith('Beispiel-Event · ')
        return ok, f"{p['title']} | {p['description'][:80]} | {p['image']}"
    check('link preview of a shared event shows its title (api/_event-preview.js)', link_preview)

    def organizer_preview():
        # The same for shared organizer profiles: the sample organizer with its next events.
        import subprocess
        script = ("require(process.argv[1]).buildOrganizerPreview(process.argv[2])"
                  ".then(r => console.log(JSON.stringify({found: r.found, ...r.preview})))")
        out = subprocess.run(['node', '-e', script, os.path.join(HERE, '..', 'api', '_event-preview.js'), CLUB_N_ID],
                             capture_output=True, text=True, timeout=30)
        if out.returncode != 0:
            return False, out.stderr.strip()[:200]
        p = json.loads(out.stdout)
        ok = p['found'] and p['title'] == 'Club N! · hyve up'
        return ok, f"{p['title']} | {p['description'][:80]} | {p['image']}"
    check('link preview of a shared organizer shows its name (api/_event-preview.js)', organizer_preview)

    def event_import_team_only():
        # "Von Website übernehmen" (api/_event-import.js): a visitor's token is refused by the real
        # admin_team_organizers() before any page is fetched.
        import subprocess
        script = ("require(process.argv[1]).importEvent({token: process.argv[2], url: 'https://example.com/'})"
                  ".then(r => console.log(JSON.stringify(r)))")
        key = KEY
        out = subprocess.run(['node', '-e', script, os.path.join(HERE, '..', 'api', '_event-import.js'), key],
                             capture_output=True, text=True, timeout=30)
        if out.returncode != 0:
            return False, out.stderr.strip()[:200]
        r = json.loads(out.stdout)
        return r['status'] == 403, f"{r['status']} {r['body']}"
    check('event import from a website is for the team only (api/_event-import.js)', event_import_team_only)

    def samples_current():
        # move_sample_events() (pg_cron, hourly at :07) keeps the earliest sample event on today
        # in München. Shortly after midnight the job may not have run yet: yesterday is fine then.
        s, b = call('GET', '/rest/v1/event_cards?select=starts_on&created_by=is.null&order=starts_on&limit=1')
        if s != 200 or not b:
            return False, f'HTTP {s} {str(b)[:200]}'
        now = datetime.now(ZoneInfo('Europe/Berlin'))
        today = now.date().isoformat()
        allowed = {today} | ({(now.date() - timedelta(days=1)).isoformat()} if now.hour < 2 else set())
        first = b[0]['starts_on']
        return first in allowed, f'earliest sample event on {first}, today is {today}'
    check('sample events start today (move_sample_events)', samples_current)

    def ended_off_map():
        s, b = call('POST', '/rest/v1/rpc/events_in_view', {'p_south': 47.0, 'p_west': 10.0, 'p_north': 49.5, 'p_east': 13.0})
        if s != 200 or not isinstance(b, list):
            return False, f'HTTP {s} {str(b)[:200]}'
        now = datetime.now(ZoneInfo('Europe/Berlin'))
        old = [r['id'] for r in b if r['starts_on'] < (now.date() - timedelta(days=1)).isoformat()]
        return not old, f'{len(old)} past events on the map' if old else f'{len(b)} events on the map, none over'
    check('the map leaves events that are over out (events_in_view)', ended_off_map)

    def codes_closed():
        s, b = call('GET', '/rest/v1/deals?select=code&limit=1')
        return s in (401, 403) or (isinstance(b, dict) and b.get('code') == '42501'), f'HTTP {s} {str(b)[:200]}'
    check('voucher codes are closed to visitors (deals.code)', codes_closed)

    def card_codes_hidden():
        s, b = call('GET', '/rest/v1/event_cards?select=*&limit=100')
        if s != 200:
            return False, f'HTTP {s} {str(b)[:200]}'
        leaked = [r['id'] for r in b if any(r.get(k) for k in ('deal_code', 'code'))]
        return not leaked, f'codes visible on {len(leaked)} events' if leaked else 'no codes in event_cards'
    check('event_cards shows no voucher codes to visitors', card_codes_hidden)

    for table in ('waitlist', 'reports', 'voucher_claims', 'hidden_content', 'likes'):
        def closed(table=table):
            s, b = call('GET', f'/rest/v1/{table}?select=*&limit=1')
            return rows_or_denied(s, b), f'HTTP {s} {str(b)[:120]}'
        check(f'{table} gives visitors nothing', closed)

    def profiles():
        s, b = call('GET', '/rest/v1/profiles?select=*&limit=5')
        ok = rows_or_denied(s, b) or (s == 200 and all('email' not in r for r in b))
        return ok, f'HTTP {s}, {len(b) if isinstance(b, list) else 0} rows'
    check('profiles show no e-mail addresses to visitors', profiles)

    def organizer_contacts():
        s, b = call('GET', f'/rest/v1/organizers?select=id,name&id=eq.{CLUB_N_ID}')
        return s == 200 and b and b[0]['name'] == 'Club N!', f'HTTP {s} {str(b)[:120]}'
    check('organizer "Club N!" can be read', organizer_contacts)

    missing = []
    for fn, args in FUNCTIONS.items():
        s, b = call('POST', f'/rest/v1/rpc/{fn}', args)
        if s == 0 or (isinstance(b, dict) and b.get('code') == 'PGRST202'):
            missing.append(fn)
    # Migrations reach the live database only with the merge into main, so on another branch
    # (a push to nightly) a function of a new migration is expected to be missing: a warning there,
    # a failure on main and in the daily run.
    branch = os.environ.get('GITHUB_REF_NAME', 'main')
    if missing and branch != 'main':
        text = f'missing: {", ".join(missing)} (expected on {branch} until its migrations are merged into main)'
        print(f'note  every database function of the migrations exists: {text}', flush=True)
        if ON_GITHUB:
            print(f'::warning title=Live check::{text[:900]}', flush=True)
        results.append((True, 'every database function of the migrations exists (new ones wait for the merge)', text))
    else:
        report(not missing, 'every database function of the migrations exists',
               f'missing: {", ".join(missing)} (a migration did not reach the live database)' if missing
               else f'{len(FUNCTIONS)} functions')

    def waitlist_fn():
        s, b = call('POST', '/functions/v1/waitlist', {'action': 'live-check'})
        # Deployed: answers the unknown action with a 4xx and a German message. 404 = not deployed.
        return 400 <= s < 500 and s != 404, f'HTTP {s} {str(b)[:160]}'
    check('Edge Function "waitlist" is deployed and answers', waitlist_fn)

    def report_fn():
        s, b = call('OPTIONS', '/functions/v1/report-notify', headers={'Origin': 'https://hyveup.de',
                    'Access-Control-Request-Method': 'POST'})
        return s in (200, 204), f'HTTP {s}'
    check('Edge Function "report-notify" is deployed (CORS preflight)', report_fn)


# ---------- 2. The app in a browser ----------

class SpaHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send_head(self):
        if not os.path.exists(self.translate_path(self.path)):
            self.path = '/index.html'
        return super().send_head()


def shot_name(name):
    """A file name GitHub's artifact upload accepts (no ':' and the like): 'app-karte-shows-the-events.png'."""
    return '-'.join(re.findall(r'[a-z0-9]+', name.lower()))[:60] + '.png'


def visible(pg, text):
    return pg.locator(f'text={text} >> visible=true').first


async def app_checks():
    from playwright.async_api import async_playwright
    if not os.path.exists(os.path.join(ROOT, 'index.html')):
        report(False, 'web build', f'no index.html in {ROOT}')
        return
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(SpaHandler, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_address[1]}'

    async def flow(name, pg, steps):
        errors, live = [], []
        pg.on('pageerror', lambda e: errors.append(str(e)[:200]))
        pg.on('request', lambda r: live.append(r.url) if r.url.startswith(URL) else None)
        try:
            await steps(pg)
            if not live:
                raise AssertionError('the app made no request to Supabase (built without the env vars?)')
            if errors:
                raise AssertionError('page error: ' + errors[0])
            report(True, name)
        except Exception as e:  # noqa: BLE001
            report(False, name, str(e).splitlines()[0][:300])
            os.makedirs('live-shots', exist_ok=True)
            await pg.screenshot(path=os.path.join('live-shots', shot_name(name)))

    async def event_page(pg):
        await pg.goto(f'{base}/event/{PARTY_ID}')
        await visible(pg, 'Informationen').wait_for(timeout=20000)
        await visible(pg, 'The Party').wait_for(timeout=5000)
        await visible(pg, 'Freigetränk').wait_for(timeout=5000)
        # Sample events (no creator) say they are examples (src/lib/sample.ts).
        await visible(pg, 'Beispiel-Event').wait_for(timeout=5000)
        await pg.get_by_label('Veranstalter Club N!').click()
        await pg.wait_for_function('p => location.pathname.startsWith(p)', arg='/organizer/', timeout=10000)
        await visible(pg, 'Events').wait_for(timeout=10000)

    async def map_tab(pg):
        # Since 23 Dec the cards start with the real events (mapCards in src/lib/sample.ts), and the
        # card row renders only its first few, so look for any title the database has, not samples.
        s, b = call('GET', '/rest/v1/event_cards?select=title&limit=500')
        titles = [r['title'] for r in b if r.get('title')] if s == 200 and isinstance(b, list) else []
        if not titles:
            raise AssertionError(f'no event titles to look for (HTTP {s})')
        await pg.goto(base + '/karte')
        await pg.wait_for_function(
            "ts => ts.some(t => document.body.innerText.includes(t))", arg=titles, timeout=20000)
        text = await pg.evaluate('document.body.innerText')
        if 'konnten nicht geladen werden' in text:
            raise AssertionError('Karte shows the loading error')

    async def feed_tab(pg):
        await pg.goto(base + '/entdecke')
        await pg.get_by_label('Gefällt mir').first.wait_for(timeout=20000)

    async def wrong_password(pg):
        await pg.goto(base + '/login')
        await visible(pg, 'Welcome Hyvers!').wait_for(timeout=20000)
        await pg.locator('input[placeholder="E-Mail"] >> visible=true').fill('live-check@hyveup.de')
        await pg.locator('input[placeholder="Passwort"] >> visible=true').fill('kein-echtes-passwort-1')
        await visible(pg, 'Login').click()
        await visible(pg, 'E-Mail oder Passwort ist falsch.').wait_for(timeout=20000)
        # Google/Apple stay hidden until EXPO_PUBLIC_AUTH_PROVIDERS switches them on (src/lib/socialLogin.ts).
        if not os.environ.get('EXPO_PUBLIC_AUTH_PROVIDERS', '').strip():
            text = await pg.evaluate('document.body.innerText')
            if 'Mit Google fortfahren' in text or 'Mit Apple fortfahren' in text:
                raise AssertionError('login shows Google/Apple buttons that are not switched on')

    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for name, steps in [
            ('app: event page and organizer profile load from Supabase', event_page),
            ('app: Karte shows the events', map_tab),
            ('app: Entdecke shows the feed', feed_tab),
            ('app: wrong password gets the German error message, no unfinished Google/Apple buttons', wrong_password),
        ]:
            pg = await browser.new_page(viewport={'width': 414, 'height': 896})
            await flow(name, pg, steps)
            await pg.close()
        token = os.environ.get('SUPABASE_ACCESS_TOKEN', '')
        if token and '--read-only' not in sys.argv:
            import live_account
            await live_account.run(browser, base, URL, token, PARTY_ID, report)
        else:
            print('signed-in flows skipped (no SUPABASE_ACCESS_TOKEN or --read-only)', flush=True)
        await browser.close()
    server.shutdown()


def main():
    if not URL or not KEY:
        sys.exit('Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.')
    db_checks()
    if '--db-only' not in sys.argv:
        asyncio.run(app_checks())
    failed = [r for r in results if not r[0]]
    summary = f'{len(results) - len(failed)}/{len(results)} live checks passed'
    print('\n' + summary)
    if ON_GITHUB:
        passed = '; '.join(name for ok, name, _ in results if ok)
        print(f'::notice title={summary}::Passed: {passed}'[:4000], flush=True)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as f:
            f.write(f'### {summary}\n\n' + ''.join(
                f"- {'✅' if ok else '❌'} {name}{' — ' + detail if detail else ''}\n" for ok, name, detail in results))
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
