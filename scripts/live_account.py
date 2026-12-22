"""Signed-in part of the live check: a throwaway account walks the main flows on the live project.

Used by scripts/live_check.py when SUPABASE_ACCESS_TOKEN is set (GitHub secret; the workflow
"Live check" passes it). With that token the check reads the project's secret API key from the
Supabase Management API (masked in the log, never written anywhere) and uses it to:

- answer the app's sign-up and password-reset requests itself: instead of letting Supabase e-mail
  a code, the browser's request is caught and the code comes from the Admin API's generate_link
  (the real user is created with the app's own sign-up data, nothing is sent to anyone);
- look into the database after each step (profile from the sign-up trigger, like, voucher claim,
  event and its photo in storage, profile picture, account gone after "Konto löschen");
- clean up: whatever happens, the throwaway account and its files are removed at the end, and
  leftovers of earlier runs (live-check-…@hyveup.de older than 30 minutes) too.

A second throwaway company account signs up (organizer "pending"), edits its contact data, uploads a
logo, publishes an event with a deal (numbers on its Profil) and deletes itself.

Left out on purpose: "Melden" (reports are kept after an account is deleted and every new report
is e-mailed to the owner).

Reports the owner was never told about: the app asks the Edge Function "report-notify" to e-mail
each new report, but if that call is lost (no connection, app closed) the report waits until the
next one. So once a day, right after signing up, the person's session asks the function to send
whatever is waiting; it e-mails the owner only if there is something (each report once), and the
check confirms that nothing is left unsent.

Numbers: before the throwaway accounts are made, the week's numbers are printed (and on GitHub
written as the notice "Live numbers"): people and companies, new people, companies waiting for
verification, real upcoming events, saves and vouchers of the last 7 days, confirmed waitlist
entries, app errors of the last 24 hours with the most frequent messages (`client_errors`), and
the beta scorecard of the running and the last week (`beta_weeks()`, notice "Beta weeks"). Counts
only, read-only; they never fail the check.
"""
import asyncio
import datetime
from collections import Counter
import json
import os
import secrets
import time
import urllib.error
import urllib.parse
import urllib.request

EMAIL_PREFIX = 'live-check-'
EMAIL_DOMAIN = 'hyveup.de'
BUCKETS = ('event-media', 'avatars', 'logos')
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
PHOTON = 'https://photon.komoot.io/api/'
# The public (publishable) key the web build uses; the live check's workflow sets it.
ANON_KEY = os.environ.get('EXPO_PUBLIC_SUPABASE_ANON_KEY', '')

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

CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*'}


# ---------- Admin access ----------

def secret_key(url, token):
    """The project's secret key (new sb_secret_ key, else the legacy service_role key)."""
    ref = urllib.parse.urlparse(url).hostname.split('.')[0]
    req = urllib.request.Request(f'https://api.supabase.com/v1/projects/{ref}/api-keys?reveal=true', headers={
        'Authorization': f'Bearer {token}', 'Accept': 'application/json', 'User-Agent': 'hyveup-live-check'})
    with urllib.request.urlopen(req, timeout=20) as res:
        keys = json.load(res)
    new = [k.get('api_key') or '' for k in keys if k.get('type') == 'secret']
    new = [k for k in new if k.startswith('sb_secret_') and '•' not in k and '*' not in k]
    legacy = [k.get('api_key') for k in keys if k.get('name') == 'service_role' and k.get('api_key')]
    key = (new or legacy or [None])[0]
    if not key:
        raise RuntimeError('no secret key in the Management API answer')
    return key


class Admin:
    def __init__(self, url, key):
        self.url, self.key = url, key

    def call(self, method, path, body=None):
        data = None if body is None else json.dumps(body).encode()
        req = urllib.request.Request(self.url + path, data=data, method=method, headers={
            'apikey': self.key, 'Authorization': f'Bearer {self.key}', 'Content-Type': 'application/json',
            'Accept': 'application/json'})
        try:
            with urllib.request.urlopen(req, timeout=20) as res:
                status, raw = res.status, res.read()
        except urllib.error.HTTPError as e:
            status, raw = e.code, e.read()
        try:
            return status, json.loads(raw or b'null')
        except ValueError:
            return status, raw.decode(errors='replace')[:300]

    def rows(self, table, query):
        s, b = self.call('GET', f'/rest/v1/{table}?{query}')
        if s != 200:
            raise AssertionError(f'{table}: HTTP {s} {str(b)[:200]}')
        return b

    def count(self, table, query=''):
        """Number of rows matching a PostgREST filter, or None when the table can't be read."""
        req = urllib.request.Request(
            f'{self.url}/rest/v1/{table}?select=*&limit=1' + (f'&{query}' if query else ''), method='HEAD',
            headers={'apikey': self.key, 'Authorization': f'Bearer {self.key}', 'Prefer': 'count=exact'})
        try:
            with urllib.request.urlopen(req, timeout=20) as res:
                return int((res.headers.get('Content-Range') or '*/0').split('/')[-1])
        except (urllib.error.HTTPError, urllib.error.URLError, ValueError):
            return None

    def generate_link(self, body):
        s, b = self.call('POST', '/auth/v1/admin/generate_link', body)
        if s != 200:
            raise AssertionError(f'generate_link {body.get("type")}: HTTP {s} {str(b)[:200]}')
        props = b.get('properties') or b
        user = b.get('user') or {k: v for k, v in b.items() if k not in (
            'action_link', 'email_otp', 'hashed_token', 'verification_type', 'redirect_to', 'properties')}
        return props['email_otp'], user

    def user_exists(self, uid):
        s, _ = self.call('GET', f'/auth/v1/admin/users/{uid}')
        return s == 200

    def files(self, bucket, prefix):
        s, b = self.call('POST', f'/storage/v1/object/list/{bucket}', {'prefix': prefix, 'limit': 1000})
        if s != 200 or not isinstance(b, list):
            return []
        out = []
        for entry in b:
            path = f"{prefix}/{entry['name']}"
            out += self.files(bucket, path) if entry.get('id') is None else [path]
        return out

    def remove_account(self, uid):
        """Files first (the database can't delete storage objects), then the auth user."""
        for bucket in BUCKETS:
            paths = self.files(bucket, uid)
            if paths:
                self.call('DELETE', f'/storage/v1/object/{bucket}', {'prefixes': paths})
        if self.user_exists(uid):
            self.call('DELETE', f'/auth/v1/admin/users/{uid}')

    def sweep(self, keep=None):
        """Removes throwaway accounts that earlier runs left behind (older than 30 minutes)."""
        s, b = self.call('GET', '/auth/v1/admin/users?page=1&per_page=1000')
        if s != 200:
            return 0
        cutoff = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(minutes=30)
        n = 0
        for user in b.get('users', []):
            email = user.get('email') or ''
            created = datetime.datetime.fromisoformat(user['created_at'].replace('Z', '+00:00'))
            if email.startswith(EMAIL_PREFIX) and email.endswith('@' + EMAIL_DOMAIN) and user['id'] != keep and created < cutoff:
                self.remove_account(user['id'])
                n += 1
        return n


# ---------- Browser helpers ----------

def visible(pg, text):
    return pg.locator(f'text={text} >> visible=true').first


async def click_top(pg, sel, text=None):
    pt = await pg.evaluate(TOP_JS, [sel, text])
    if not pt:
        raise AssertionError(f'nothing clickable for {sel} {text or ""}')
    await pg.wait_for_timeout(200)
    await pg.mouse.click(pt[0], pt[1])


async def fill(pg, placeholder, value):
    await pg.locator(f'input[placeholder="{placeholder}"] >> visible=true').fill(value)


async def expect_text(pg, text, timeout=15000):
    await visible(pg, text).wait_for(timeout=timeout)


async def expect_path(pg, prefix, timeout=15000):
    await pg.wait_for_function('p => location.pathname.startsWith(p)', arg=prefix, timeout=timeout)


async def until(fn, what, timeout=10):
    """Polls a database check (the app may still be writing)."""
    deadline = time.time() + timeout
    while True:
        value = await asyncio.to_thread(fn)
        if value:
            return value
        if time.time() > deadline:
            raise AssertionError(f'database: {what}')
        await asyncio.sleep(0.7)


# ---------- The flows ----------

def numbers(admin, now=None):
    """The week's numbers on the live project, as (label, value) pairs (None: couldn't be read)."""
    now = now or datetime.datetime.now(datetime.timezone.utc)
    week = (now - datetime.timedelta(days=7)).strftime('%Y-%m-%dT%H:%M:%SZ')
    day = (now - datetime.timedelta(days=1)).strftime('%Y-%m-%dT%H:%M:%SZ')
    today = now.strftime('%Y-%m-%d')
    c = admin.count
    return [
        ('people', c('profiles', 'account_type=eq.user')),
        ('new people (7 days)', c('profiles', f'account_type=eq.user&created_at=gte.{week}')),
        ('companies', c('profiles', 'account_type=eq.company')),
        ('companies waiting for verification', c('organizers', 'owner_id=not.is.null&verification_status=eq.pending')),
        ('real upcoming events', c('events', f'created_by=not.is.null&starts_on=gte.{today}')),
        ('saves (7 days)', c('likes', f'created_at=gte.{week}')),
        ('vouchers claimed (7 days)', c('voucher_claims', f'claimed_at=gte.{week}')),
        ('waitlist confirmed', c('waitlist', 'confirmed_at=not.is.null')),
        ('app errors (24 hours)', c('client_errors', f'created_at=gte.{day}')),
        ('visits (7 days)', c('app_steps', f'step=eq.app_open&created_at=gte.{week}')),
        ('visits on the web (7 days)', c('app_steps', f'step=eq.app_open&platform=eq.web&created_at=gte.{week}')),
        ('visits signed in (7 days)', c('app_steps', f'step=eq.app_open&signed_in=is.true&created_at=gte.{week}')),
        ('onboarding finished (7 days)', c('app_steps', f'step=eq.onboarding_done&created_at=gte.{week}')),
        ('visits that opened an event (7 days)', c('app_steps', f'step=eq.event_open&created_at=gte.{week}')),
        ('visits that saved an event (7 days)', c('app_steps', f'step=eq.event_save&created_at=gte.{week}')),
        ('sign-ups started (7 days)', c('app_steps', f'step=eq.signup_start&created_at=gte.{week}')),
        ('sign-up details filled in (7 days)', c('app_steps', f'step=eq.signup_details&created_at=gte.{week}')),
        ('sign-up codes sent (7 days)', c('app_steps', f'step=eq.signup_code_sent&created_at=gte.{week}')),
        ('sign-ups finished (7 days)', c('app_steps', f'step=eq.signup_done&created_at=gte.{week}')),
    ]


def top_errors(admin, now=None, limit=3):
    """The most frequent app error messages of the last 24 hours (client_errors), newest data first."""
    now = now or datetime.datetime.now(datetime.timezone.utc)
    day = (now - datetime.timedelta(days=1)).strftime('%Y-%m-%dT%H:%M:%SZ')
    try:
        rows = admin.rows('client_errors', f'created_at=gte.{day}&select=message,route&order=created_at.desc&limit=200')
    except AssertionError:
        return []
    counts = Counter(f"{r['message'][:120]} ({r.get('route') or '?'})" for r in rows)
    return counts.most_common(limit)


def beta_weeks_text(rows):
    """The beta scorecard rows (`beta_weeks()`, newest first) as one line per week."""
    def day(value):
        y, m, d = str(value)[:10].split('-')
        return f'{d}.{m}.'
    return ' | '.join(
        f"{day(r['week_from'])}–{day(r['week_to'])}: new people {r['people_new']} (total {r['people_total']}), "
        f"active {r['active']} (returning {r['returning_people']}), saves {r['saves']}, vouchers {r['vouchers']}, "
        f"views {r['views']}, real events {r['events']} by {r['organizers_active']} organizers, "
        f"verified companies {r['companies_verified']}, waitlist {r['waitlist']}"
        for r in rows)


def print_beta_weeks(admin, weeks=2):
    """The beta scorecard of the running and the last week, as the notice "Beta weeks"."""
    s, rows = admin.call('POST', '/rest/v1/rpc/beta_weeks', {'p_weeks': weeks})
    if s != 200 or not isinstance(rows, list):
        print(f'beta weeks skipped: HTTP {s} {str(rows)[:200]}', flush=True)
        return
    text = beta_weeks_text(rows)
    print(f'beta weeks: {text}', flush=True)
    if os.environ.get('GITHUB_ACTIONS') == 'true':
        print(f'::notice title=Beta weeks::{text}'[:4000], flush=True)


def print_numbers(admin):
    """Prints the numbers, on GitHub also as a notice the nightly runs read with the annotations."""
    pairs = numbers(admin)
    text = '; '.join(f"{label}: {'?' if value is None else value}" for label, value in pairs)
    errors = top_errors(admin)
    if errors:
        text += ' | top errors: ' + '; '.join(f'{n}× {msg}' for msg, n in errors)
    print(f'numbers: {text}', flush=True)
    if os.environ.get('GITHUB_ACTIONS') == 'true':
        print(f'::notice title=Live numbers::{text}'[:4000], flush=True)


async def run(browser, base, url, token, party_id, report, shots_dir='live-shots'):
    """Walks the signed-in flows with a throwaway account; `report(ok, name, detail)` gets each step."""
    try:
        admin = Admin(url, await asyncio.to_thread(secret_key, url, token))
    except Exception as e:  # noqa: BLE001
        report(False, 'signed in: secret key from the Management API', f'{type(e).__name__}: {e}'[:300])
        return
    if os.environ.get('GITHUB_ACTIONS') == 'true':
        print(f'::add-mask::{admin.key}', flush=True)
    swept = await asyncio.to_thread(admin.sweep)
    if swept:
        print(f'removed {swept} throwaway account(s) left by earlier runs', flush=True)

    # Before the throwaway accounts exist, so they don't count. Read-only; never fails the check.
    try:
        print_numbers(admin)
    except Exception as e:  # noqa: BLE001
        print(f'numbers skipped: {type(e).__name__}: {e}'[:300], flush=True)
    try:
        print_beta_weeks(admin)
    except Exception as e:  # noqa: BLE001
        print(f'beta weeks skipped: {type(e).__name__}: {e}'[:300], flush=True)

    tag = secrets.token_hex(4)
    email = f'{EMAIL_PREFIX}{tag}@{EMAIL_DOMAIN}'
    password, new_password = f'Lc-{secrets.token_hex(8)}', f'Lc-{secrets.token_hex(8)}'
    username = f'livecheck{tag}'
    company_email = f'{EMAIL_PREFIX}{tag}-firma@{EMAIL_DOMAIN}'
    company_name = f'Live-Check Firma {tag}'
    # uid/code: the person; c_uid/c_code: the company account.
    state = {'uid': None, 'code': None, 'reset_code': None, 'event': None, 'c_uid': None, 'c_code': None}

    async def answer_signup(route):
        """The app's sign-up request: the user is made by generate_link, so no e-mail goes out."""
        body = json.loads(route.request.post_data or '{}')
        try:
            code, user = await asyncio.to_thread(admin.generate_link, {
                'type': 'signup', 'email': body['email'], 'password': body['password'], 'data': body.get('data') or {}})
        except Exception as e:  # noqa: BLE001
            state['error'] = str(e)
            await route.fulfill(status=500, content_type='application/json', headers=CORS,
                                body=json.dumps({'code': 500, 'msg': str(e)}))
            return
        prefix = 'c_' if body['email'] == company_email else ''
        state[prefix + 'uid'], state[prefix + 'code'] = user['id'], code
        await route.fulfill(status=200, content_type='application/json', headers=CORS, body=json.dumps(user))

    async def answer_recover(route):
        try:
            state['reset_code'], _ = await asyncio.to_thread(admin.generate_link, {'type': 'recovery', 'email': email})
        except Exception as e:  # noqa: BLE001
            state['error'] = str(e)
        await route.fulfill(status=200, content_type='application/json', headers=CORS, body='{}')

    async def wait_for(key):
        for _ in range(60):
            if state.get(key):
                return state[key]
            if state.get('error'):
                raise AssertionError(state['error'][:300])
            await asyncio.sleep(0.5)
        raise AssertionError(f'no {key} from generate_link')

    async def sign_up(pg):
        await pg.goto(base + '/register/role')
        await expect_text(pg, 'Profil anlegen', 20000)
        await visible(pg, 'User').click()
        for placeholder, value in (('Vorname', 'Live'), ('Nachname (optional)', 'Check'), ('Nutzername (optional)', username),
                                   ('Geburtstag', '01021999')):
            await fill(pg, placeholder, value)
        await visible(pg, 'Weiter').click()
        await fill(pg, 'E-Mail', email)
        await fill(pg, 'Passwort', password)
        await fill(pg, 'Passwort wiederholen', password)
        await visible(pg, 'Weiter').click()
        code = await wait_for('code')
        await pg.get_by_label('Bestätigungscode eingeben').click()
        await pg.keyboard.type(code)
        await visible(pg, 'Bestätigen').click()
        await fill(pg, 'Suche nach einer Stadt', 'München')
        await visible(pg, 'Weiter').click()
        await expect_text(pg, 'Los geht’s!')
        await visible(pg, 'Los geht’s!').click()
        await expect_path(pg, '/karte')
        uid = state['uid']
        profile = await until(lambda: admin.rows('profiles', f'id=eq.{uid}&select=first_name,last_name,username,account_type'),
                              'no profile row after sign-up')
        p = profile[0]
        if (p['first_name'], p['last_name'], p['username'], p['account_type']) != ('Live', 'Check', username, 'user'):
            raise AssertionError(f'profile has {p}')
        return 'profile made by the sign-up trigger'

    def session_token():
        """An access token for the throwaway person (password grant with the public key)."""
        req = urllib.request.Request(
            url + '/auth/v1/token?grant_type=password',
            data=json.dumps({'email': email, 'password': password}).encode(), method='POST',
            headers={'apikey': ANON_KEY, 'Content-Type': 'application/json', 'Accept': 'application/json'})
        with urllib.request.urlopen(req, timeout=20) as res:
            return json.load(res)['access_token']

    def call_report_notify(access_token):
        req = urllib.request.Request(url + '/functions/v1/report-notify', data=b'{}', method='POST', headers={
            'apikey': ANON_KEY, 'Authorization': f'Bearer {access_token}', 'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(req, timeout=60) as res:
                return res.status, json.loads(res.read() or b'null')
        except urllib.error.HTTPError as e:
            return e.code, e.read().decode(errors='replace')[:200]

    def waiting_companies():
        """Pending companies the owner wasn't told about (None while the migration isn't live)."""
        try:
            told = {r['organizer_id'] for r in admin.rows('company_notifications', 'select=organizer_id')}
        except AssertionError:
            return None
        pending = admin.rows('organizers', 'owner_id=not.is.null&verification_status=eq.pending&select=id,name')
        return [o for o in pending if o['id'] not in told and not o['name'].startswith('Live-Check Firma')]

    async def unsent_companies():
        """Asks report-notify to mail waiting companies too; '' when there was nothing to do."""
        waiting = await asyncio.to_thread(waiting_companies)
        if not waiting:
            return ''
        token = await asyncio.to_thread(session_token)
        status, body = await asyncio.to_thread(call_report_notify, token)
        left = [o for o in (await asyncio.to_thread(waiting_companies) or []) if o['id'] in {w['id'] for w in waiting}]
        if status != 200 or left:
            raise AssertionError(f'{len(left)} of {len(waiting)} new company account(s) not e-mailed to the owner '
                                 f'(report-notify: HTTP {status} {body})')
        return f'; e-mailed {len(waiting)} new company account(s) that were waiting'

    async def unsent_reports(pg):
        query = 'notified_at=is.null&status=eq.open&select=id,created_at&order=created_at'
        waiting = await asyncio.to_thread(admin.rows, 'reports', query)
        if not waiting:
            return 'no report waiting for its e-mail' + await unsent_companies()
        if not ANON_KEY:
            raise AssertionError(f'{len(waiting)} report(s) not e-mailed yet, and no public key to ask report-notify')
        token = await asyncio.to_thread(session_token)
        status, body = await asyncio.to_thread(call_report_notify, token)
        if status != 200 or not isinstance(body, dict) or body.get('status') != 'ok':
            raise AssertionError(f'{len(waiting)} report(s) not e-mailed yet; report-notify answered HTTP {status} {body}')
        ids = {r['id'] for r in waiting}
        left = [r for r in await asyncio.to_thread(admin.rows, 'reports', query) if r['id'] in ids]
        if left or body.get('failed'):
            raise AssertionError(f'{len(left)} of {len(waiting)} waiting report(s) still not e-mailed '
                                 f'(report-notify: sent {body.get("sent")}, failed {body.get("failed")})')
        oldest = min(r['created_at'] for r in waiting)[:16].replace('T', ' ')
        return f'e-mailed {body.get("sent")} report(s) that were waiting (oldest from {oldest} UTC)' + await unsent_companies()

    async def like(pg):
        await pg.goto(base + '/entdecke')
        await pg.locator('[aria-label="Gefällt mir"] >> visible=true').first.wait_for(timeout=20000)
        await click_top(pg, '[aria-label="Gefällt mir"]')
        rows = await until(lambda: admin.rows('likes', f'user_id=eq.{state["uid"]}&select=event_id'), 'like not saved')
        return f'{len(rows)} like saved'

    async def voucher(pg):
        hint = 'Tippe hier und sichere dir den Code'
        await pg.goto(f'{base}/event/{party_id}')
        await expect_text(pg, hint, 20000)
        await visible(pg, hint).click()
        await visible(pg, 'Voucher sichern').click()
        await expect_text(pg, 'Voucher gesichert ✓')
        await expect_text(pg, 'drink up')
        await until(lambda: admin.rows('voucher_claims', f'user_id=eq.{state["uid"]}&event_id=eq.{party_id}&select=event_id'),
                    'voucher claim not saved')
        await pg.goto(base + '/saved')
        await expect_text(pg, 'Meine Voucher', 20000)
        await expect_text(pg, 'drink up')
        await expect_text(pg, 'Gespeicherte Events')
        return 'claimed, code shown, listed in "Gespeichert & Voucher"'

    async def create_event(pg):
        await pg.goto(base + '/erstelle')
        await fill(pg, 'Titel...', f'Live-Check {tag}')
        day = (datetime.date.today() + datetime.timedelta(days=3)).isoformat()
        await pg.locator('input[aria-label="Datum wählen"] >> visible=true').fill(day)
        await pg.locator('input[aria-label="Beginn wählen"] >> visible=true').fill('19:30')
        # Photon is someone else's service; the app's own fallback (sample venues) keeps this stable.
        await pg.route(PHOTON + '**', lambda route: route.abort())
        await pg.locator('input[aria-label="Adresse suchen"] >> visible=true').fill('Creative Hub')
        place = '[aria-label="Creative Hub, Türkenstraße 21, 80799 München"]'
        await pg.locator(f'{place} >> visible=true').first.wait_for(timeout=15000)
        await click_top(pg, place)
        async with pg.expect_file_chooser() as chooser:
            await pg.get_by_label('Titelbild hinzufügen').click()
        await (await chooser.value).set_files(os.path.join(REPO, 'assets/images/events/concert.jpg'))
        await pg.get_by_label('Titelbild ändern').wait_for()
        await click_top(pg, 'div', 'Event erstellen')
        await expect_path(pg, '/event/', 30000)
        event_id = (await pg.evaluate('location.pathname')).split('/')[-1]
        state['event'] = event_id
        await expect_text(pg, f'Live-Check {tag}')
        events = await until(lambda: admin.rows('events', f'id=eq.{event_id}&created_by=eq.{state["uid"]}&select=id'),
                             'event not in the database')
        media = admin.rows('event_media', f'event_id=eq.{event_id}&select=url')
        files = admin.files('event-media', state['uid'])
        if not events or not media or not files:
            raise AssertionError(f'cover photo missing: {len(media)} media rows, {len(files)} files')
        await pg.reload()
        await expect_text(pg, f'Live-Check {tag}', 20000)
        await pg.wait_for_function(
            "() => [...document.querySelectorAll('img')].some(i => i.src.includes('/storage/') && i.naturalWidth > 0)",
            timeout=20000)
        return 'event with cover photo saved, photo loads from storage'

    async def edit_delete_event(pg):
        event_id = state['event']
        await pg.get_by_label('Event bearbeiten').click()
        await expect_path(pg, '/event-edit/')
        title = pg.locator('input[placeholder="Titel..."] >> visible=true')
        await title.wait_for(timeout=20000)
        await title.fill(f'Live-Check {tag} (geändert)')
        await click_top(pg, 'div', 'Änderungen speichern')
        await pg.wait_for_function('p => location.pathname === p', arg=f'/event/{event_id}', timeout=20000)
        await expect_text(pg, f'Live-Check {tag} (geändert)')
        await until(lambda: admin.rows('events', f'id=eq.{event_id}&title=eq.{urllib.parse.quote(f"Live-Check {tag} (geändert)")}&select=id'),
                    'new title not saved')
        # "Als neues Event kopieren": the copy gets its own copy of the cover file in storage.
        await pg.get_by_label('Event bearbeiten').click()
        await expect_path(pg, '/event-edit/')
        await expect_text(pg, 'Als neues Event kopieren', 20000)
        await click_top(pg, 'div', 'Als neues Event kopieren')
        await expect_path(pg, '/event-copy/')
        await pg.locator('input[placeholder="Titel..."] >> visible=true').wait_for(timeout=20000)
        await click_top(pg, 'div', 'Event erstellen')
        await pg.wait_for_function("p => location.pathname.startsWith('/event/') && location.pathname !== p",
                                   arg=f'/event/{event_id}', timeout=30000)
        copy_id = (await pg.evaluate('location.pathname')).split('/')[-1]
        state['copy'] = copy_id
        await until(lambda: len(admin.files('event-media', state['uid'])) == 2, 'cover not copied in storage')
        copy_media = admin.rows('event_media', f'event_id=eq.{copy_id}&select=url')
        own_media = admin.rows('event_media', f'event_id=eq.{event_id}&select=url')
        if not copy_media or {m['url'] for m in copy_media} & {m['url'] for m in own_media}:
            raise AssertionError(f'copy does not have its own cover: {copy_media} vs {own_media}')

        async def delete(eid):
            await pg.goto(base + f'/event-edit/{eid}')
            await expect_text(pg, 'Event löschen', 20000)
            await click_top(pg, 'div', 'Event löschen')
            await expect_text(pg, 'Möchtest du dieses Event wirklich löschen?')
            await pg.wait_for_timeout(400)  # the dialog fades in
            await click_top(pg, 'div', 'Endgültig löschen')
            await expect_path(pg, '/karte')
            await until(lambda: admin.rows('events', f'id=eq.{eid}&select=id') == [], 'event still there after deleting')

        # Deleting the original leaves the copy and its photo.
        await delete(event_id)
        await until(lambda: len(admin.files('event-media', state['uid'])) == 1, "original's cover left in storage")
        await pg.goto(base + f'/event/{copy_id}')
        await expect_text(pg, f'Live-Check {tag} (geändert)', 20000)
        await pg.wait_for_function(
            "() => [...document.querySelectorAll('img')].some(i => i.src.includes('/storage/') && i.naturalWidth > 0)",
            timeout=20000)
        await delete(copy_id)
        await until(lambda: admin.files('event-media', state['uid']) == [], 'cover photo left in storage')
        return 'title changed, copied with its own photo, both deleted with their photos'

    async def profile_picture(pg):
        await pg.goto(base + '/profile-edit')
        await expect_text(pg, 'Persönliche Daten', 20000)
        await pg.locator('[placeholder="Profilbeschreibung"] >> visible=true').fill(f'Live-Check {tag}')
        await fill(pg, 'Stadt', 'Augsburg')
        await visible(pg, 'Speichern').click()
        await expect_path(pg, '/profil')
        await until(lambda: admin.rows('profiles', f'id=eq.{state["uid"]}&bio=eq.{urllib.parse.quote(f"Live-Check {tag}")}&city=eq.Augsburg&select=id'),
                    'bio and city not saved')
        await pg.goto(base + '/profile-edit')
        await expect_text(pg, 'Persönliche Daten', 20000)
        async with pg.expect_file_chooser() as chooser:
            await pg.locator('[aria-label="Profilbild hinzufügen"] >> visible=true').first.click()
        await (await chooser.value).set_files(os.path.join(REPO, 'assets/images/events/dancing.jpg'))
        await until(lambda: (admin.rows('profiles', f'id=eq.{state["uid"]}&select=avatar_url')[0] or {}).get('avatar_url'),
                    'avatar_url not set')
        if not admin.files('avatars', state['uid']):
            raise AssertionError('no file in the avatars bucket')
        return 'bio and city saved; picture saved in storage and on the profile'

    async def password_reset(pg):
        await pg.goto(base + '/profil')
        await expect_text(pg, 'Logout', 20000)
        await click_top(pg, 'div', 'Logout')
        await expect_path(pg, '/login')
        await pg.route('**/auth/v1/recover**', answer_recover)
        await expect_text(pg, 'Passwort vergessen?')
        await visible(pg, 'Passwort vergessen?').click()
        await fill(pg, 'E-Mail', email)
        await visible(pg, 'Bestätigen').click()
        code = await wait_for('reset_code')
        await fill(pg, 'Code', code)
        await visible(pg, 'Bestätigen').click()
        await fill(pg, 'Passwort', new_password)
        await fill(pg, 'Passwort wiederholen', new_password)
        await visible(pg, 'Bestätigen').click()
        await expect_path(pg, '/login')
        await expect_text(pg, 'Welcome Hyvers!')
        await fill(pg, 'E-Mail', email)
        await fill(pg, 'Passwort', new_password)
        await visible(pg, 'Login').click()
        await expect_path(pg, '/karte')
        return 'code, new password, login with it'

    async def delete_account(pg):
        await pg.goto(base + '/account-delete')
        await expect_text(pg, 'Konto endgültig löschen', 20000)
        await fill(pg, 'Gib LÖSCHEN ein', 'löschen')
        await visible(pg, 'Konto endgültig löschen').click()
        await expect_path(pg, '/login', 30000)
        uid = state['uid']
        await until(lambda: not admin.user_exists(uid), 'auth user still there')
        left = {b: len(admin.files(b, uid)) for b in BUCKETS}
        if any(left.values()):
            raise AssertionError(f'files left in storage: {left}')
        for table in ('profiles?id', 'likes?user_id', 'voucher_claims?user_id'):
            name, col = table.split('?')
            if admin.rows(name, f'{col}=eq.{uid}&select={col}'):
                raise AssertionError(f'{name} rows left')
        return 'account, profile, likes, voucher and files gone'


    # ----- Company account -----

    async def company_sign_up(pg):
        await pg.goto(base + '/register/role')
        await expect_text(pg, 'Profil anlegen', 20000)
        await visible(pg, 'Unternehmen').click()
        await fill(pg, 'Name der Veranstaltungsorganisation', company_name)
        await fill(pg, 'Telefonnummer', '089 123456')
        await fill(pg, 'Adresse', 'Türkenstraße 21, 80799 München')
        await visible(pg, 'Weiter').click()
        await fill(pg, 'E-Mail', company_email)
        await fill(pg, 'Passwort', password)
        await fill(pg, 'Passwort wiederholen', password)
        await expect_text(pg, 'Mit der Registrierung akzeptieren Sie')
        await visible(pg, 'Weiter').click()
        code = await wait_for('c_code')
        await pg.get_by_label('Bestätigungscode eingeben').click()
        await pg.keyboard.type(code)
        await visible(pg, 'Bestätigen').click()
        await expect_text(pg, 'Vielen Dank für Ihre Registrierung!', 20000)
        await visible(pg, 'Alles klar!').click()
        await visible(pg, 'Los geht’s!').click()
        await expect_path(pg, '/karte')
        uid = state['c_uid']
        org = await until(lambda: admin.rows('organizers', f'owner_id=eq.{uid}&select=id,name,phone,verification_status'),
                          'no organizer row after the company sign-up')
        o = org[0]
        if (o['name'], o['phone'], o['verification_status']) != (company_name, '089 123456', 'pending'):
            raise AssertionError(f'organizer has {o}')
        kind = admin.rows('profiles', f'id=eq.{uid}&select=account_type')[0]['account_type']
        if kind != 'company':
            raise AssertionError(f'profile account_type {kind}')
        state['org'] = o['id']
        await pg.goto(base + '/profil')
        await expect_text(pg, company_name, 20000)
        return 'organizer "pending" made by the sign-up trigger'

    async def company_edit(pg):
        await pg.goto(base + '/profile-edit')
        await expect_text(pg, 'Kontaktdaten', 20000)
        await fill(pg, 'Telefonnummer', '089 7654321')
        await visible(pg, 'Speichern').click()
        await expect_path(pg, '/profil')
        await until(lambda: admin.rows('organizers', f'id=eq.{state["org"]}&phone=eq.{urllib.parse.quote("089 7654321")}&select=id'),
                    'phone not saved')
        await pg.goto(base + '/profile-edit')
        await expect_text(pg, 'Kontaktdaten', 20000)
        async with pg.expect_file_chooser() as chooser:
            await pg.locator('[aria-label="Logo hinzufügen"] >> visible=true').first.click()
        await (await chooser.value).set_files(os.path.join(REPO, 'assets/images/events/concert.jpg'))
        await until(lambda: (admin.rows('organizers', f'id=eq.{state["org"]}&select=logo_url')[0] or {}).get('logo_url'),
                    'logo_url not set')
        if not admin.files('logos', state['c_uid']):
            raise AssertionError('no file in the logos bucket')
        return 'phone saved; logo saved in storage and on the organizer'

    async def company_event(pg):
        await pg.goto(base + '/erstelle')
        await fill(pg, 'Titel...', f'Live-Check Firma {tag} Event')
        day = (datetime.date.today() + datetime.timedelta(days=4)).isoformat()
        await pg.locator('input[aria-label="Datum wählen"] >> visible=true').fill(day)
        await pg.locator('input[aria-label="Beginn wählen"] >> visible=true').fill('20:00')
        await pg.route(PHOTON + '**', lambda route: route.abort())
        await pg.locator('input[aria-label="Adresse suchen"] >> visible=true').fill('Creative Hub')
        place = '[aria-label="Creative Hub, Türkenstraße 21, 80799 München"]'
        await pg.locator(f'{place} >> visible=true').first.wait_for(timeout=15000)
        await click_top(pg, place)
        await fill(pg, 'Titel', 'Freigetränk')
        await fill(pg, 'Code', f'LC{tag}'.upper())
        await click_top(pg, 'div', 'Event erstellen')
        await expect_path(pg, '/event/', 30000)
        event_id = (await pg.evaluate('location.pathname')).split('/')[-1]
        await until(lambda: admin.rows('events', f'id=eq.{event_id}&organizer_id=eq.{state["org"]}&select=id'),
                    'event not published under the organizer')
        if not admin.rows('deals', f'event_id=eq.{event_id}&select=event_id'):
            raise AssertionError('deal not saved')
        await pg.goto(base + '/profil')
        await expect_text(pg, f'Live-Check Firma {tag} Event', 20000)
        # "Ihre Events wurden [0× aufgerufen, ]0× gespeichert und 0 Voucher geholt." (views since 27 Nov)
        await expect_text(pg, 'Ihre Events wurden', 20000)
        await expect_text(pg, '0× gespeichert und 0 Voucher geholt', 20000)
        return 'event with a deal under the organizer, numbers on the company Profil'

    async def company_delete(pg):
        await pg.goto(base + '/account-delete')
        await expect_text(pg, 'Konto endgültig löschen', 20000)
        await fill(pg, 'Geben Sie LÖSCHEN ein', 'löschen')
        await visible(pg, 'Konto endgültig löschen').click()
        await expect_path(pg, '/login', 30000)
        uid = state['c_uid']
        await until(lambda: not admin.user_exists(uid), 'auth user still there')
        if admin.rows('organizers', f'owner_id=eq.{uid}&select=id') or admin.rows('events', f'created_by=eq.{uid}&select=id'):
            raise AssertionError('organizer or events left')
        left = {b: len(admin.files(b, uid)) for b in BUCKETS}
        if any(left.values()):
            raise AssertionError(f'files left in storage: {left}')
        return 'account, organizer, event, deal and logo gone'

    steps = [
        ('signed in: sign-up with the e-mail code', sign_up),
        # Soft: a failure here is reported but doesn't skip the steps after it.
        ('signed in: no report or new company left without its e-mail to the owner', unsent_reports, 'soft'),
        ('signed in: like an event', like),
        ('signed in: claim a voucher', voucher),
        ('signed in: Erstelle with a cover photo', create_event),
        ('signed in: edit, copy and delete the event', edit_delete_event),
        ('signed in: Profil bearbeiten (text and picture)', profile_picture),
        ('signed in: password reset with the e-mail code', password_reset),
        ('signed in: Konto löschen', delete_account),
    ]
    company_steps = [
        ('company: sign-up with the e-mail code', company_sign_up),
        ('company: Kontaktdaten and logo', company_edit),
        ('company: event with a deal, numbers on Profil', company_event),
        ('company: Konto löschen', company_delete),
    ]

    async def walk(label, steps):
        pg = await browser.new_page(viewport={'width': 414, 'height': 896})
        errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)[:200]))
        await pg.route('**/auth/v1/signup**', answer_signup)
        # "Melden" is not walked, but make sure nothing here can e-mail the owner a report.
        await pg.route('**/functions/v1/report-notify**', lambda route: route.abort())
        try:
            for i, (name, fn, *flags) in enumerate(steps):
                try:
                    detail = await fn(pg)
                    if errors:
                        raise AssertionError('page error: ' + errors[0])
                    report(True, name, detail)
                except Exception as e:  # noqa: BLE001
                    skipped = 0 if 'soft' in flags else len(steps) - i - 1
                    report(False, name, str(e).splitlines()[0][:300] + (f' ({skipped} later steps skipped)' if skipped else ''))
                    os.makedirs(shots_dir, exist_ok=True)
                    await pg.screenshot(path=os.path.join(shots_dir, f'{label}-{i + 1}.png'))
                    if 'soft' in flags:
                        continue
                    break
        finally:
            await pg.close()

    try:
        await walk('person', steps)
        await walk('company', company_steps)
    finally:
        for key in ('uid', 'c_uid'):
            if state[key]:
                await asyncio.to_thread(admin.remove_account, state[key])
                if await asyncio.to_thread(admin.user_exists, state[key]):
                    report(False, 'signed in: clean-up', f'throwaway account {state[key]} could not be removed')
