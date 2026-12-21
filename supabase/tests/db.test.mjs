// Database tests: runs the migrations and the seed on PGlite (Postgres compiled to WebAssembly) with
// PostGIS and a small Supabase stand-in, then checks sign-up, row-level security, triggers and the
// map queries the app relies on. Run with `npm run test:db` (takes about 15 seconds, no Docker).

import { PGlite } from '@electric-sql/pglite';
import { postgis } from '@electric-sql/pglite-postgis';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const TESTS = dirname(fileURLToPath(import.meta.url));
const SUPABASE = join(TESTS, '..');
const read = (...parts) => readFileSync(join(...parts), 'utf8');

// Seeded sample data (supabase/seed.sql, generated from src/data/events.ts).
const SEED = {
  events: 9,
  organizers: 3,
  deals: 6,
  clubN: '5d513b3f-0ed9-2888-d5a5-71aff5d33f2e',
  theParty: '860684ef-8681-b3b8-9e0f-07721fee2eab',
  runAndBrunch: 'a04af123-03b5-4cf6-2fe5-c325c4cd55a7',
};
const MUNICH = { south: 48.06, west: 11.36, north: 48.25, east: 11.72 };
const MARIENPLATZ = { latitude: 48.1374, longitude: 11.5755 };

const PERMISSION_DENIED = '42501'; // also what a row-level security violation reports
const UNIQUE_VIOLATION = '23505';
const INVALID_PARAMETER = '22023';
const NO_DATA_FOUND = 'P0002';

/** @type {PGlite} */
let db;

/** Runs one statement as a signed-in person (or anonymously with `null`) and keeps its changes. */
function as(userId, sql, params = []) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId ?? '']);
    await tx.exec(`set local role ${userId ? 'authenticated' : 'anon'}`);
    return tx.query(sql, params);
  });
}

const rows = async (userId, sql, params) => (await as(userId, sql, params)).rows;
const affected = async (userId, sql, params) => (await as(userId, sql, params)).affectedRows ?? 0;

/** Asserts that a statement fails with the given SQLSTATE code. */
async function fails(promise, code) {
  await assert.rejects(promise, (error) => {
    assert.equal(error.code, code, `expected ${code}, got ${error.code}: ${error.message}`);
    return true;
  });
}

/** Signs up like Supabase Auth does: a row in auth.users with the app's metadata. */
async function signUp(email, meta) {
  const result = await db.query(
    `insert into auth.users (email, raw_user_meta_data) values ($1, $2::text::jsonb) returning id`,
    [email, JSON.stringify(meta)],
  );
  return result.rows[0].id;
}

/** "YYYY-MM-DD" some days from now (UTC; far enough ahead that the time zone doesn't matter). */
const daysAhead = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

const newEvent = (overrides = {}) => ({
  title: 'Spieleabend',
  category: 'kultur',
  starts_on: daysAhead(14),
  start_time: '19:00',
  end_time: '23:00',
  venue: 'Café Kosmos',
  city: 'München',
  address: 'Dachauer Str. 7, 80335 München',
  latitude: 48.1445,
  longitude: 11.5568,
  prices: JSON.stringify([
    { label: 'Normal', amount: 6 },
    { label: 'Studierende', amount: 4 },
  ]),
  ...overrides,
});

/** Inserts an event as the given person through the columns the app may write. */
async function createEvent(userId, overrides) {
  const event = newEvent(overrides);
  const columns = Object.keys(event);
  const placeholders = columns.map((c, i) => (c === 'prices' ? `$${i + 1}::text::jsonb` : `$${i + 1}`));
  const [row] = await rows(
    userId,
    `insert into public.events (${columns.join(', ')}) values (${placeholders.join(', ')}) returning id`,
    Object.values(event),
  );
  return row.id;
}

const cardOf = async (userId, eventId) =>
  (await rows(userId, 'select * from public.event_cards where id = $1', [eventId]))[0];

let emma; // a person
let jonas; // another person
let club; // a company account
let clubOrganizer;

before(async () => {
  db = await PGlite.create({ extensions: { postgis } });
  await db.exec(read(TESTS, 'supabase-shim.sql'));
  for (const file of readdirSync(join(SUPABASE, 'migrations')).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(read(SUPABASE, 'migrations', file));
  }
  await db.exec(read(SUPABASE, 'seed.sql'));
  // The seed has the design's January 2025 dates; start the sample events tomorrow (München), so
  // none of them is over while the tests run, whatever the time of day.
  await db.query(`select public.move_sample_events((now() at time zone 'Europe/Berlin')::date + 1)`);

  emma = await signUp('emma@example.com', {
    first_name: 'Emma',
    last_name: 'Schmidt',
    username: 'Emma_S',
    birthday: '05.03.2001',
    city: 'München',
  });
  jonas = await signUp('jonas@example.com', { first_name: 'Jonas', last_name: 'Weber', username: 'jonas' });
  club = await signUp('kontakt@club-test.de', {
    account_type: 'company',
    org_name: 'Club Test',
    phone: '089 123456',
    address: 'Teststraße 1, 80331 München',
  });
  [{ id: clubOrganizer }] = (await db.query('select id from public.organizers where owner_id = $1', [club])).rows;
});

after(async () => {
  await db?.close();
});

describe('schema and seed', () => {
  it('loads the sample data', async () => {
    const [counts] = (
      await db.query(`select
        (select count(*)::int from public.events) as events,
        (select count(*)::int from public.organizers where owner_id is null) as organizers,
        (select count(*)::int from public.deals) as deals`)
    ).rows;
    assert.deepEqual(counts, { events: SEED.events, organizers: SEED.organizers, deals: SEED.deals });
  });

  it('can run the seed twice', async () => {
    await db.exec(read(SUPABASE, 'seed.sql'));
    const [{ events, media }] = (
      await db.query(`select (select count(*)::int from public.events) as events,
        (select count(*)::int from public.event_media) as media`)
    ).rows;
    assert.equal(events, SEED.events);
    assert.equal(media, 14);
  });

  it('turns on row-level security for every table', async () => {
    const { rows: open } = await db.query(`
      select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`);
    assert.deepEqual(open, []);
  });

  it('never lets visitors write, and nobody truncate', async () => {
    const { rows: grants } = await db.query(`
      select grantee, table_name, privilege_type from information_schema.role_table_grants
      where table_schema = 'public' and grantee in ('anon', 'authenticated')
        and (privilege_type in ('TRUNCATE', 'REFERENCES', 'TRIGGER')
          or (grantee = 'anon' and privilege_type <> 'SELECT'))`);
    assert.deepEqual(grants, []);
  });

  it('only exposes the intended functions', async () => {
    const can = async (role, fn) =>
      (await db.query(`select has_function_privilege($1, $2, 'execute') as ok`, [role, fn])).rows[0].ok;
    assert.equal(await can('anon', 'public.events_in_view(float8, float8, float8, float8, public.event_category[], date, numeric, numeric)'), true);
    assert.equal(await can('anon', 'public.claim_voucher(uuid)'), false);
    assert.equal(await can('authenticated', 'public.claim_voucher(uuid)'), true);
    assert.equal(await can('anon', 'public.my_vouchers()'), false);
    assert.equal(await can('authenticated', 'public.my_vouchers()'), true);
    assert.equal(await can('anon', 'public.my_event_stats()'), false);
    assert.equal(await can('authenticated', 'public.my_event_stats()'), true);
    assert.equal(await can('anon', 'public.event_ends_at(date, time, time)'), true);
    for (const fn of ['handle_new_user()', 'prepare_event()', 'count_likes()', 'set_updated_at()', 'move_sample_events(date)']) {
      assert.equal(await can('authenticated', `public.${fn}`), false, fn);
      assert.equal(await can('anon', `public.${fn}`), false, fn);
    }
  });
});

describe('sign-up', () => {
  it('creates a profile from the metadata', async () => {
    const [profile] = await rows(emma, 'select * from public.profiles');
    assert.equal(profile.account_type, 'user');
    assert.equal(profile.first_name, 'Emma');
    assert.equal(profile.last_name, 'Schmidt');
    assert.equal(profile.username, 'emma_s');
    assert.equal(profile.city, 'München');
    assert.equal(profile.birthday.toISOString().slice(0, 10), '2001-03-05');
  });

  it('creates the organizer for companies, pending verification', async () => {
    const [profile] = await rows(club, 'select account_type, first_name from public.profiles');
    assert.deepEqual(profile, { account_type: 'company', first_name: 'Club Test' });
    const [organizer] = await rows(null, 'select * from public.organizers where id = $1', [clubOrganizer]);
    assert.equal(organizer.name, 'Club Test');
    assert.equal(organizer.phone, '089 123456');
    assert.equal(organizer.email, 'kontakt@club-test.de');
    assert.equal(organizer.address, 'Teststraße 1, 80331 München');
    assert.equal(organizer.verification_status, 'pending');
  });

  it('never fails on a bad birthday or a taken username', async () => {
    const id = await signUp('mia@example.com', { first_name: 'Mia', username: 'EMMA_s', birthday: '31.02.2001' });
    const [profile] = await rows(id, 'select username, birthday from public.profiles');
    assert.deepEqual(profile, { username: null, birthday: null });
    const future = await signUp('tim@example.com', { first_name: 'Tim', birthday: '01.01.2999' });
    assert.equal((await rows(future, 'select birthday from public.profiles'))[0].birthday, null);
  });

  it('refuses people under 16, also when they skip the app', async () => {
    const birthdayYearsAgo = (years, days = 0) => {
      const d = new Date();
      d.setUTCFullYear(d.getUTCFullYear() - years);
      d.setUTCDate(d.getUTCDate() + days);
      return d.toISOString().slice(0, 10);
    };
    // One day short of 16: no account (Supabase Auth rolls the user back).
    await fails(signUp('jung@example.com', { first_name: 'Lea', birthday: birthdayYearsAgo(16, 2) }), '23514');
    const [{ users }] = (await db.query(`select count(*)::int as users from auth.users where email = 'jung@example.com'`)).rows;
    assert.equal(users, 0);
    // 16 (a few days past the birthday): fine.
    const ok = await signUp('sechzehn@example.com', { first_name: 'Ben', birthday: birthdayYearsAgo(16, -2) });
    assert.ok((await rows(ok, 'select birthday from public.profiles'))[0].birthday);
    // Changing the birthday later is checked too; other changes are not.
    await fails(as(ok, 'update public.profiles set birthday = $1 where id = $2', [birthdayYearsAgo(12), ok]), '23514');
    assert.equal(await affected(ok, `update public.profiles set city = 'Augsburg' where id = $1`, [ok]), 1);
  });

  it('copes with missing metadata', async () => {
    const id = await signUp('leer@example.com', {});
    const [profile] = await rows(id, 'select account_type, first_name, username from public.profiles');
    assert.deepEqual(profile, { account_type: 'user', first_name: '', username: null });
  });
});

describe('profiles', () => {
  it('shows people only their own profile', async () => {
    const visible = await rows(emma, 'select id from public.profiles');
    assert.deepEqual(visible, [{ id: emma }]);
    await fails(rows(null, 'select id from public.profiles'), PERMISSION_DENIED);
  });

  it('lets people edit their own profile', async () => {
    assert.equal(await affected(emma, `update public.profiles set bio = 'Tanzt gern.' where id = $1`, [emma]), 1);
    assert.equal(await affected(jonas, `update public.profiles set bio = 'gehackt' where id = $1`, [emma]), 0);
    const [{ bio }] = await rows(emma, 'select bio from public.profiles');
    assert.equal(bio, 'Tanzt gern.');
  });

  it('lets people set their own profile picture, as the app does', async () => {
    const path = `${emma}/avatar-1-abcdef.jpg`;
    assert.equal(await affected(emma, `update public.profiles set avatar_url = $2 where id = $1`, [emma, path]), 1);
    assert.equal(await affected(jonas, `update public.profiles set avatar_url = 'x' where id = $1`, [emma]), 0);
    const [{ avatar_url }] = await rows(emma, 'select avatar_url from public.profiles');
    assert.equal(avatar_url, path);
    assert.equal(await affected(emma, `update public.profiles set avatar_url = null where id = $1`, [emma]), 1);
  });

  it('keeps the account type fixed', async () => {
    await fails(as(emma, `update public.profiles set account_type = 'company' where id = $1`, [emma]), PERMISSION_DENIED);
  });

  it('keeps usernames unique', async () => {
    await fails(as(jonas, `update public.profiles set username = 'Emma_S' where id = $1`, [jonas]), UNIQUE_VIOLATION);
  });

  it('has no way to create profiles from the app', async () => {
    await fails(as(emma, `insert into public.profiles (id) values (gen_random_uuid())`), PERMISSION_DENIED);
  });
});

describe('organizers', () => {
  it('are public', async () => {
    const all = await rows(null, 'select id from public.organizers');
    assert.equal(all.length, SEED.organizers + 1);
  });

  it('can be edited by their company, except the verification', async () => {
    assert.equal(await affected(club, `update public.organizers set phone = '089 999' where id = $1`, [clubOrganizer]), 1);
    await fails(
      as(club, `update public.organizers set verification_status = 'verified' where id = $1`, [clubOrganizer]),
      PERMISSION_DENIED,
    );
    assert.equal(await affected(club, `update public.organizers set name = 'Fake' where id = $1`, [SEED.clubN]), 0);
    assert.equal(await affected(emma, `update public.organizers set name = 'Fake' where id = $1`, [clubOrganizer]), 0);
  });

  it('get their logo from their company only', async () => {
    const path = `${club}/logo-1-abcdef.jpg`;
    assert.equal(await affected(club, `update public.organizers set logo_url = $2 where id = $1`, [clubOrganizer, path]), 1);
    assert.equal(await affected(emma, `update public.organizers set logo_url = 'x' where id = $1`, [clubOrganizer]), 0);
    assert.equal(await affected(club, `update public.organizers set logo_url = 'x' where id = $1`, [SEED.clubN]), 0);
    const [{ logo_url }] = await rows(null, 'select logo_url from public.organizers where id = $1', [clubOrganizer]);
    assert.equal(logo_url, path);
  });

  it('cannot be created from the app', async () => {
    await fails(as(emma, `insert into public.organizers (name) values ('Mein Club')`), PERMISSION_DENIED);
  });
});

describe('events', () => {
  let emmasEvent;
  let clubEvent;

  it('are public', async () => {
    const cards = await rows(null, 'select * from public.event_cards');
    assert.equal(cards.length, SEED.events);
    const party = cards.find((c) => c.id === SEED.theParty);
    assert.equal(party.organizer_name, 'Club N!');
    assert.equal(party.organizer_verified, true);
    assert.equal(party.organizer_logo_url, 'bundled:club-n');
    assert.equal(Number(party.min_price), 5);
    assert.equal(party.is_event_of_the_day, true);
    assert.deepEqual(party.deal, {
      type: 'drink',
      title: 'Freigetränk',
      description: 'Bestelle ein Getränk und erhalte ein weiteres gratis!',
      terms: 'Gib den Code beim Kauf deines ersten Drinks an und sichere dir deinen Gratis-Voucher!',
    });
    assert.deepEqual(
      party.media.map((m) => m.url),
      ['bundled:party', 'bundled:dancing', 'bundled:concert'],
    );
  });

  it('cannot be created by visitors', async () => {
    await fails(createEvent(null), PERMISSION_DENIED);
  });

  it('can be created by people, hosted under their first name', async () => {
    emmasEvent = await createEvent(emma);
    const card = await cardOf(null, emmasEvent);
    assert.equal(card.created_by, emma);
    assert.equal(card.organizer_id, `user:${emma}`);
    assert.equal(card.organizer_name, 'Emma');
    assert.equal(card.organizer_verified, false);
    assert.equal(Number(card.min_price), 4);
    assert.deepEqual(card.media, []);
    assert.equal(card.deal, null);
  });

  it('can be created by companies under their organizer', async () => {
    clubEvent = await createEvent(club, { organizer_id: clubOrganizer, title: 'Club Test Opening' });
    const card = await cardOf(null, clubEvent);
    assert.equal(card.organizer_id, clubOrganizer);
    assert.equal(card.organizer_name, 'Club Test');
    assert.equal(card.organizer_phone, '089 999');
    assert.equal(card.organizer_verified, false);
  });

  it("can't be published under someone else's organizer", async () => {
    await fails(createEvent(emma, { organizer_id: SEED.clubN }), PERMISSION_DENIED);
    await fails(createEvent(club, { organizer_id: SEED.clubN }), PERMISSION_DENIED);
  });

  it("can't set the creator, editorial flags or counters", async () => {
    await fails(createEvent(emma, { created_by: jonas }), PERMISSION_DENIED);
    await fails(createEvent(emma, { is_popular: true }), PERMISSION_DENIED);
    await fails(createEvent(emma, { likes_count: 1000 }), PERMISSION_DENIED);
    await fails(createEvent(emma, { min_price: 0 }), PERMISSION_DENIED);
    await fails(as(emma, `update public.events set is_event_of_the_day = true where id = $1`, [emmasEvent]), PERMISSION_DENIED);
  });

  it('checks the price list', async () => {
    for (const prices of [
      { amount: 5 },
      [{ label: 'Normal' }],
      [{ label: 'Normal', amount: '5' }],
      [{ label: 'Normal', amount: -1 }],
      [{ label: '', amount: 5 }],
      Array.from({ length: 11 }, (_, i) => ({ label: `Preis ${i}`, amount: i })),
    ]) {
      await fails(createEvent(emma, { prices: JSON.stringify(prices) }), INVALID_PARAMETER);
    }
    const free = await createEvent(emma, { prices: '[]', title: 'Ohne Preis' });
    assert.equal(Number((await cardOf(null, free)).min_price), 0);
    await as(emma, 'delete from public.events where id = $1', [free]);
  });

  it('can be changed and deleted only by their creator', async () => {
    assert.equal(await affected(emma, `update public.events set title = 'Spieleabend XL' where id = $1`, [emmasEvent]), 1);
    assert.equal(await affected(jonas, `update public.events set title = 'Gehackt' where id = $1`, [emmasEvent]), 0);
    assert.equal(await affected(jonas, 'delete from public.events where id = $1', [emmasEvent]), 0);
    assert.equal(await affected(club, `update public.events set title = 'Gehackt' where id = $1`, [SEED.theParty]), 0);
    assert.equal((await cardOf(null, emmasEvent)).title, 'Spieleabend XL');
  });

  it("can't be moved to someone else's organizer", async () => {
    await fails(
      as(club, 'update public.events set organizer_id = $2 where id = $1', [clubEvent, SEED.clubN]),
      PERMISSION_DENIED,
    );
  });

  it('keep the cheapest price up to date', async () => {
    await as(emma, `update public.events set prices = '[{"label":"Normal","amount":3.5}]' where id = $1`, [emmasEvent]);
    assert.equal(Number((await cardOf(null, emmasEvent)).min_price), 3.5);
  });

  it('get photos and deals from their creator only', async () => {
    await as(emma, `insert into public.event_media (event_id, url, position) values ($1, 'b.jpg', 1), ($1, 'a.jpg', 0)`, [emmasEvent]);
    await fails(as(jonas, `insert into public.event_media (event_id, url) values ($1, 'x.jpg')`, [emmasEvent]), PERMISSION_DENIED);
    await fails(as(club, `insert into public.event_media (event_id, url) values ($1, 'x.jpg')`, [SEED.theParty]), PERMISSION_DENIED);
    assert.equal(await affected(jonas, 'delete from public.event_media where event_id = $1', [emmasEvent]), 0);

    await as(emma, `insert into public.deals (event_id, title, code) values ($1, 'Freigetränk', 'SPIEL')`, [emmasEvent]);
    await fails(as(jonas, `insert into public.deals (event_id, title, code) values ($1, 'Gratis', 'X')`, [SEED.runAndBrunch]), PERMISSION_DENIED);
    assert.equal(await affected(jonas, `update public.deals set code = 'X' where event_id = $1`, [emmasEvent]), 0);

    const card = await cardOf(null, emmasEvent);
    assert.deepEqual(card.media.map((m) => m.url), ['a.jpg', 'b.jpg']);
    assert.equal(card.deal.title, 'Freigetränk');
    // The code is for the creator (and, after "Voucher sichern", for guests), not for visitors.
    assert.equal(card.deal.code, undefined);
    assert.equal((await cardOf(jonas, emmasEvent)).deal.code, undefined);
    assert.equal((await cardOf(emma, emmasEvent)).deal.code, 'SPIEL');
  });

  it('can get a feed picture or video, which visitors see with its position', async () => {
    // The app stores the "Feed" item at position 100 (FEED_POSITION in src/lib/upload.ts).
    await as(emma, `insert into public.event_media (event_id, url, kind, position) values ($1, 'feed.mp4', 'video', 100)`, [emmasEvent]);
    await fails(as(jonas, `insert into public.event_media (event_id, url, kind, position) values ($1, 'x.mp4', 'video', 100)`, [emmasEvent]), PERMISSION_DENIED);
    const media = (await cardOf(null, emmasEvent)).media;
    assert.deepEqual(media.at(-1), { kind: 'video', url: 'feed.mp4', position: 100 });
    assert.deepEqual(media.map((m) => m.position), [0, 1, 100]);
    // The functions that return event_cards carry it too.
    const [inView] = (await rows(null, 'select media from public.events_in_view(48.0, 11.4, 48.3, 11.8)')).filter((r) =>
      r.media.some((m) => m.url === 'feed.mp4'),
    );
    assert.equal(inView.media.at(-1).position, 100);
    assert.equal(await affected(jonas, `delete from public.event_media where event_id = $1 and position = 100`, [emmasEvent]), 0);
    assert.equal(await affected(emma, `delete from public.event_media where event_id = $1 and position = 100`, [emmasEvent]), 1);
  });

  it('can have their deal and cover changed by the creator, as the app does when editing', async () => {
    // The app updates the deal in place (an upsert would need SELECT on the hidden code column),
    // so vouchers guests already claimed stay valid and show the new code.
    const change = `update public.deals set type = 'discount', title = $2, code = $3 where event_id = $1`;
    await as(jonas, 'select * from public.claim_voucher($1)', [emmasEvent]);
    assert.equal(await affected(emma, change, [emmasEvent, '2 für 1', 'SPIEL2']), 1);
    const card = await cardOf(emma, emmasEvent);
    assert.equal(card.deal.title, '2 für 1');
    assert.equal(card.deal.code, 'SPIEL2');
    assert.deepEqual((await rows(jonas, 'select * from public.my_vouchers()')).map((v) => [v.event_id, v.code]), [[emmasEvent, 'SPIEL2']]);
    assert.equal(await affected(jonas, change, [emmasEvent, 'Gehackt', 'X']), 0);

    const [cover] = await rows(emma, 'select id from public.event_media where event_id = $1 and position = 0', [emmasEvent]);
    assert.equal(await affected(jonas, 'delete from public.event_media where id = $1', [cover.id]), 0);
    assert.equal(await affected(emma, 'delete from public.event_media where id = $1', [cover.id]), 1);
    await as(emma, `insert into public.event_media (event_id, url, position) values ($1, 'neu.jpg', 0)`, [emmasEvent]);
    assert.deepEqual((await cardOf(null, emmasEvent)).media.map((m) => m.url), ['neu.jpg', 'b.jpg']);

    // Clearing the deal takes the claimed vouchers with it.
    assert.equal(await affected(jonas, 'delete from public.deals where event_id = $1', [emmasEvent]), 0);
    assert.equal(await affected(emma, 'delete from public.deals where event_id = $1', [emmasEvent]), 1);
    assert.deepEqual(await rows(jonas, 'select * from public.my_vouchers()'), []);
  });

  it('take their photos, deal, likes and vouchers along when deleted', async () => {
    const gone = await createEvent(emma, { title: 'Wird gelöscht' });
    await as(emma, `insert into public.event_media (event_id, url) values ($1, 'x.jpg')`, [gone]);
    await as(emma, `insert into public.deals (event_id, title, code) values ($1, 'Gratis', 'WEG')`, [gone]);
    await as(jonas, 'insert into public.likes (event_id) values ($1)', [gone]);
    await as(jonas, 'select * from public.claim_voucher($1)', [gone]);
    assert.equal(await affected(emma, 'delete from public.events where id = $1', [gone]), 1);
    const left = await db.query(
      `select (select count(*) from public.event_media where event_id = $1) + (select count(*) from public.deals where event_id = $1)
        + (select count(*) from public.likes where event_id = $1) + (select count(*) from public.voucher_claims where event_id = $1) as n`,
      [gone],
    );
    assert.equal(Number(left.rows[0].n), 0);
  });
});

describe('likes', () => {
  const likes = async () => (await cardOf(null, SEED.theParty)).likes_count;

  it('count up and down and stay private', async () => {
    const start = await likes();
    await as(emma, 'insert into public.likes (event_id) values ($1)', [SEED.theParty]);
    await as(jonas, 'insert into public.likes (event_id) values ($1)', [SEED.theParty]);
    assert.equal(await likes(), start + 2);

    assert.deepEqual(await rows(emma, 'select user_id from public.likes'), [{ user_id: emma }]);
    assert.equal(await affected(emma, 'delete from public.likes where user_id = $1', [jonas]), 0);
    assert.equal(await affected(jonas, 'delete from public.likes where event_id = $1', [SEED.theParty]), 1);
    assert.equal(await likes(), start + 1);
  });

  it('only for yourself and only when signed in', async () => {
    await fails(as(emma, 'insert into public.likes (user_id, event_id) values ($1, $2)', [jonas, SEED.theParty]), PERMISSION_DENIED);
    await fails(as(null, 'insert into public.likes (event_id) values ($1)', [SEED.theParty]), PERMISSION_DENIED);
    await fails(as(emma, 'insert into public.likes (event_id) values ($1)', [SEED.theParty]), UNIQUE_VIOLATION);
  });
});

describe('vouchers', () => {
  it('keep their code hidden until claimed', async () => {
    assert.equal((await cardOf(emma, SEED.theParty)).deal.code, undefined);
    await fails(as(null, 'select code from public.deals'), PERMISSION_DENIED);
    await fails(as(emma, 'select code from public.deals'), PERMISSION_DENIED);
    const [deal] = await rows(null, 'select title, terms from public.deals where event_id = $1', [SEED.theParty]);
    assert.equal(deal.title, 'Freigetränk');
    assert.equal((await rows(emma, 'select public.deal_code($1) as code', [SEED.theParty]))[0].code, null);
    assert.equal((await rows(null, 'select public.deal_code($1) as code', [SEED.theParty]))[0].code, null);
  });

  it('are claimed once and return the code', async () => {
    const [first] = await rows(emma, 'select * from public.claim_voucher($1)', [SEED.theParty]);
    assert.equal(first.code, 'drink up');
    const [again] = await rows(emma, 'select * from public.claim_voucher($1)', [SEED.theParty]);
    assert.equal(again.claimed_at.getTime(), first.claimed_at.getTime());
    assert.deepEqual(
      (await rows(emma, 'select event_id from public.voucher_claims')).map((r) => r.event_id),
      [SEED.theParty],
    );
    assert.equal((await cardOf(emma, SEED.theParty)).deal.code, 'drink up');
    const mine = await rows(emma, 'select * from public.my_vouchers()');
    assert.deepEqual(mine.map((v) => [v.event_id, v.code]), [[SEED.theParty, 'drink up']]);
  });

  it('stay private', async () => {
    assert.deepEqual(await rows(jonas, 'select * from public.voucher_claims'), []);
    assert.deepEqual(await rows(jonas, 'select * from public.my_vouchers()'), []);
    assert.equal((await cardOf(jonas, SEED.theParty)).deal.code, undefined);
    await fails(as(jonas, 'insert into public.voucher_claims (user_id, event_id) values ($1, $2)', [emma, SEED.theParty]), PERMISSION_DENIED);
  });

  it('need a deal and a signed-in person', async () => {
    await fails(as(emma, 'select * from public.claim_voucher($1)', [SEED.runAndBrunch]), NO_DATA_FOUND);
    await fails(as(null, 'select * from public.claim_voucher($1)', [SEED.theParty]), PERMISSION_DENIED);
  });
});

describe('event stats', () => {
  const stats = async (userId) =>
    Object.fromEntries((await rows(userId, 'select * from public.my_event_stats()')).map((r) => [r.event_id, [r.saves, r.vouchers]]));

  it('count saves and vouchers of own events, without saying who', async () => {
    const quiz = await createEvent(club, { organizer_id: clubOrganizer, title: 'Quiz-Abend' });
    await as(club, `insert into public.deals (event_id, title, code) values ($1, 'Freigetränk', 'QUIZ')`, [quiz]);
    await as(emma, 'insert into public.likes (event_id) values ($1)', [quiz]);
    await as(jonas, 'insert into public.likes (event_id) values ($1)', [quiz]);
    await as(emma, 'select * from public.claim_voucher($1)', [quiz]);

    const mine = await stats(club);
    assert.deepEqual(mine[quiz], [2, 1]);
    // Only the club's own events, never the sample events or other people's.
    assert.equal(mine[SEED.theParty], undefined);
    const own = await rows(club, `select count(*)::int as n from public.events where organizer_id = $1 or created_by = $2`, [clubOrganizer, club]);
    assert.equal(Object.keys(mine).length, own[0].n);
    assert.equal((await rows(club, 'select * from public.my_event_stats()'))[0].user_id, undefined);

    assert.equal((await stats(jonas))[quiz], undefined);
    await as(emma, 'delete from public.likes where event_id = $1', [quiz]);
    assert.deepEqual((await stats(club))[quiz], [1, 1]);
    // The last 7 days: Jonas saved it just now, Emma's claim is from 8 days ago.
    const week = async () => (await rows(club, 'select * from public.my_event_stats() where event_id = $1', [quiz]))[0];
    assert.deepEqual([(await week()).saves_week, (await week()).vouchers_week], [1, 1]);
    await db.query(`update public.voucher_claims set claimed_at = now() - interval '8 days' where event_id = $1`, [quiz]);
    await db.query(`update public.likes set created_at = now() - interval '6 days' where event_id = $1`, [quiz]);
    assert.deepEqual([(await week()).saves_week, (await week()).vouchers_week], [1, 0]);
    assert.deepEqual((await stats(club))[quiz], [1, 1]);
    // Keep the map query counts below as they were.
    assert.equal(await affected(club, 'delete from public.events where id = $1', [quiz]), 1);
  });

  it('are empty for people without events and closed to visitors', async () => {
    const newcomer = await signUp('neu@example.com', { first_name: 'Neu' });
    assert.deepEqual(await stats(newcomer), {});
    await fails(as(null, 'select * from public.my_event_stats()'), PERMISSION_DENIED);
  });
});

describe('map queries', () => {
  const inView = (box, extra = '', params = []) =>
    rows(
      null,
      `select id, title, category, min_price from public.events_in_view($1, $2, $3, $4${extra})`,
      [box.south, box.west, box.north, box.east, ...params],
    );

  it('find the events inside the visible area', async () => {
    const all = await inView(MUNICH);
    assert.equal(all.length, SEED.events + 1 + 1); // seed + Emma's + Club Test's
    const schwabing = await inView({ south: 48.152, west: 11.575, north: 48.17, east: 11.6 });
    assert.deepEqual(
      schwabing.map((e) => e.title).sort(),
      ['Schwabing Night', 'The Party', 'Winter Picknick'],
    );
    assert.deepEqual(await inView({ south: 52.4, west: 13.2, north: 52.6, east: 13.5 }), []);
  });

  it('apply the filters', async () => {
    // PGlite can't send a JS array as an enum array, so it goes through text[] (supabase-js sends JSON).
    const parties = await inView(MUNICH, ', p_categories => $5::text[]::public.event_category[]', [['party']]);
    assert.deepEqual(parties.map((e) => e.title).sort(), ['Pulse Loft', 'Schwabing Night', 'The Party']);
    const several = await inView(MUNICH, ', p_categories => $5::text[]::public.event_category[]', [['sport', 'outdoor']]);
    assert.deepEqual(several.map((e) => e.title).sort(), ['Run & Brunch', 'Winter Picknick']);
    const any = await inView(MUNICH, ', p_categories => $5::text[]::public.event_category[]', [[]]);
    assert.equal(any.length, SEED.events + 2);
    const free = await inView(MUNICH, ', p_price_max => $5', [0]);
    assert.deepEqual(free.map((e) => e.title).sort(), ['Schwabing Night', 'Street Food Markt', 'Winter Picknick']);
    const [{ day }] = (await db.query('select starts_on::text as day from public.events where id = $1', [SEED.runAndBrunch])).rows;
    const onDay = await inView(MUNICH, ', p_on => $5', [day]);
    assert.deepEqual(onDay.map((e) => e.title).sort(), ['Run & Brunch', 'The Concert']);
    const pricey = await inView(MUNICH, ', p_price_min => $5', [20]);
    assert.deepEqual(pricey.map((e) => e.title), ['The Concert']);
  });

  it('never count an event without a stated price as free', async () => {
    const open = await createEvent(club, { organizer_id: clubOrganizer, title: 'Preis offen', prices: '[]' });
    const titles = async (sql, params = []) => (await rows(null, sql, params)).map((r) => r.title);
    const near = 'select title from public.events_near($1, $2, 30000';
    const at = [MARIENPLATZ.latitude, MARIENPLATZ.longitude];
    assert.ok((await inView(MUNICH)).some((e) => e.title === 'Preis offen'));
    assert.ok((await titles(`${near})`, at)).includes('Preis offen'));
    for (const range of ['p_price_max => 0', 'p_price_max => 20', 'p_price_min => 1']) {
      const seen = await inView(MUNICH, `, ${range}`);
      assert.ok(seen.length > 0 && !seen.some((e) => e.title === 'Preis offen'), range);
      const around = await titles(`${near}, ${range})`, at);
      assert.ok(around.length > 0 && !around.includes('Preis offen'), range);
    }
    assert.equal(await affected(club, 'delete from public.events where id = $1', [open]), 1);
  });

  it('find events nearby, nearest first', async () => {
    const near = await rows(null, 'select title, latitude, longitude from public.events_near($1, $2, $3)', [
      MARIENPLATZ.latitude,
      MARIENPLATZ.longitude,
      2500,
    ]);
    assert.ok(near.length > 0);
    const distance = (e) => Math.hypot(e.latitude - MARIENPLATZ.latitude, (e.longitude - MARIENPLATZ.longitude) * 0.67);
    const distances = near.map(distance);
    assert.deepEqual(distances, [...distances].sort((a, b) => a - b));
    assert.ok(near.every((e) => distance(e) < 0.03));
    const all = await rows(null, 'select id from public.events_near($1, $2, $3)', [MARIENPLATZ.latitude, MARIENPLATZ.longitude, 30000]);
    assert.equal(all.length, SEED.events + 2);
  });
});

describe('events that are over', () => {
  const endsAt = async (day, start, end) =>
    (await db.query(`select public.event_ends_at($1::date, $2::time, $3::time) as t`, [day, start, end])).rows[0].t.toISOString();

  it('end at their end time in München, the next day after midnight, or at midnight without an end', async () => {
    assert.equal(await endsAt('2026-11-20', '19:00', '23:00'), '2026-11-20T22:00:00.000Z');
    assert.equal(await endsAt('2026-11-20', '22:00', '04:00'), '2026-11-21T03:00:00.000Z');
    assert.equal(await endsAt('2026-11-20', '19:00', null), '2026-11-20T23:00:00.000Z');
    assert.equal(await endsAt('2026-07-10', '19:00', '23:00'), '2026-07-10T21:00:00.000Z'); // summer time
  });

  it('leave the map and "near me", but keep their page and the organizer list', async () => {
    const before = (await rows(null, 'select id from public.events_in_view(48.0, 11.4, 48.3, 11.8)')).length;
    const over = await createEvent(club, { organizer_id: clubOrganizer, title: 'Schon vorbei', starts_on: daysAhead(-3) });
    const overnight = await createEvent(emma, { title: 'Lange Nacht', starts_on: daysAhead(-3), start_time: '22:00', end_time: '05:00' });
    const ids = async (sql, params) => (await rows(null, sql, params)).map((r) => r.id);
    const inView = await ids('select id from public.events_in_view(48.0, 11.4, 48.3, 11.8)');
    assert.equal(inView.length, before);
    assert.ok(!inView.includes(over) && !inView.includes(overnight));
    const near = await ids('select id from public.events_near($1, $2, 30000)', [MARIENPLATZ.latitude, MARIENPLATZ.longitude]);
    assert.ok(!near.includes(over) && !near.includes(overnight));
    assert.equal((await cardOf(null, over)).title, 'Schon vorbei');
    assert.ok((await ids('select id from public.event_cards where organizer_id = $1', [clubOrganizer])).includes(over));
    await db.query('delete from public.events where id = any ($1)', [[over, overnight]]);
  });

  it('move the sample events forward together, and only them', async () => {
    const days = async () =>
      (await db.query(`select id, starts_on::text as day, created_by from public.events order by id`)).rows;
    const start = await days();
    const first = start.filter((e) => !e.created_by).map((e) => e.day).sort()[0];
    const later = new Date(Date.parse(first) + 10 * 86_400_000).toISOString().slice(0, 10);
    const [{ moved }] = (await db.query('select public.move_sample_events($1::date) as moved', [later])).rows;
    assert.equal(moved, 10);
    const after = await days();
    for (const [i, e] of start.entries()) {
      const shift = (Date.parse(after[i].day) - Date.parse(e.day)) / 86_400_000;
      assert.equal(shift, e.created_by ? 0 : 10, e.id);
    }
    // Already current: nothing moves, and never backwards.
    assert.equal((await db.query('select public.move_sample_events($1::date) as moved', [later])).rows[0].moved, 0);
    assert.equal((await db.query('select public.move_sample_events($1::date) as moved', [first])).rows[0].moved, 0);
    await fails(as(emma, 'select public.move_sample_events()'), PERMISSION_DENIED);
    await fails(as(null, 'select public.move_sample_events()'), PERMISSION_DENIED);
  });
});

describe('storage', () => {
  const upload = (userId, bucket, name) =>
    as(userId, 'insert into storage.objects (bucket_id, name) values ($1, $2)', [bucket, name]);

  it('lets people upload only into their own folder', async () => {
    await upload(emma, 'event-media', `${emma}/spieleabend.jpg`);
    await upload(club, 'logos', `${club}/logo.png`);
    await fails(upload(emma, 'event-media', `${jonas}/fake.jpg`), PERMISSION_DENIED);
    await fails(upload(emma, 'event-media', 'fake.jpg'), PERMISSION_DENIED);
    await fails(upload(emma, 'private', `${emma}/x.jpg`), PERMISSION_DENIED);
    await fails(upload(null, 'avatars', 'anon/x.jpg'), PERMISSION_DENIED);
  });

  it('lets people list, replace and delete only their own uploads', async () => {
    assert.deepEqual(await rows(jonas, 'select name from storage.objects'), []);
    assert.deepEqual(await rows(emma, 'select name from storage.objects'), [{ name: `${emma}/spieleabend.jpg` }]);
    assert.equal(await affected(jonas, `update storage.objects set name = $2 where name = $1`, [`${emma}/spieleabend.jpg`, `${jonas}/x.jpg`]), 0);
    await fails(
      as(emma, `update storage.objects set name = $2 where name = $1`, [`${emma}/spieleabend.jpg`, `${jonas}/x.jpg`]),
      PERMISSION_DENIED,
    );
    assert.equal(await affected(jonas, `delete from storage.objects where name = $1`, [`${emma}/spieleabend.jpg`]), 0);
    assert.equal(await affected(emma, `delete from storage.objects where name = $1`, [`${emma}/spieleabend.jpg`]), 1);
  });

  it('limits the size and type of uploads per bucket', async () => {
    const buckets = (await db.query('select id, public, file_size_limit, allowed_mime_types from storage.buckets order by id')).rows;
    assert.deepEqual(
      buckets.map((b) => [b.id, b.public, Number(b.file_size_limit)]),
      [
        ['avatars', true, 5 * 1024 * 1024],
        ['event-media', true, 10 * 1024 * 1024],
        ['logos', true, 5 * 1024 * 1024],
      ],
    );
    for (const bucket of buckets) {
      assert.ok(bucket.allowed_mime_types.includes('image/jpeg'), bucket.id);
      assert.ok(bucket.allowed_mime_types.every((type) => /^(image|video)\//.test(type)), bucket.id);
      assert.equal(bucket.allowed_mime_types.some((type) => type.startsWith('video/')), bucket.id === 'event-media', bucket.id);
    }
  });

  it('stores an uploaded cover as its path, shown on the event card', async () => {
    const eventId = await createEvent(emma, { title: 'Fotoabend' });
    const path = `${emma}/cover-abc123-xyz789.jpg`;
    await upload(emma, 'event-media', path);
    await as(emma, 'insert into public.event_media (event_id, url, position) values ($1, $2, 0)', [eventId, path]);
    const card = await cardOf(null, eventId);
    assert.deepEqual(card.media.map((m) => m.url), [path]);
    await fails(as(jonas, 'insert into public.event_media (event_id, url, position) values ($1, $2, 1)', [eventId, `${jonas}/x.jpg`]), PERMISSION_DENIED);
  });
});

describe('deleting an account', () => {
  it('removes the profile, organizer, events, likes and vouchers', async () => {
    const likesBefore = (await cardOf(null, SEED.theParty)).likes_count;
    await rows(emma, 'select public.delete_my_account()');
    await rows(club, 'select public.delete_my_account()');

    const [left] = (
      await db.query(
        `select
          (select count(*)::int from public.profiles where id in ($1, $2)) as profiles,
          (select count(*)::int from public.organizers where owner_id = $2) as organizers,
          (select count(*)::int from public.events where created_by in ($1, $2)) as events,
          (select count(*)::int from public.likes where user_id = $1) as likes,
          (select count(*)::int from public.voucher_claims where user_id = $1) as vouchers`,
        [emma, club],
      )
    ).rows;
    assert.deepEqual(left, { profiles: 0, organizers: 0, events: 0, likes: 0, vouchers: 0 });
    assert.equal((await cardOf(null, SEED.theParty)).likes_count, likesBefore - 1);
    assert.equal((await rows(null, 'select count(*)::int as n from public.events'))[0].n, SEED.events);
    assert.equal((await db.query('select count(*)::int as n from auth.users where id in ($1, $2)', [emma, club])).rows[0].n, 0);
    // Other accounts are untouched.
    assert.equal((await rows(jonas, 'select count(*)::int as n from public.profiles'))[0].n, 1);
  });

  it('only deletes your own account, and only when signed in', async () => {
    await fails(as(null, 'select public.delete_my_account()'), PERMISSION_DENIED);
    const can = async (role) =>
      (await db.query(`select has_function_privilege($1, 'public.delete_my_account()', 'execute') as ok`, [role])).rows[0].ok;
    assert.equal(await can('anon'), false);
    assert.equal(await can('authenticated'), true);
    // Signed in as "authenticated" but without a user id in the token: deletes nothing.
    const before = (await db.query('select count(*)::int as n from auth.users')).rows[0].n;
    await fails(
      db.transaction(async (tx) => {
        await tx.exec('set local role authenticated');
        return tx.query('select public.delete_my_account()');
      }),
      PERMISSION_DENIED,
    );
    assert.equal((await db.query('select count(*)::int as n from auth.users')).rows[0].n, before);
  });
});

describe('waitlist', () => {
  /** Runs one statement like the Edge Function does: with the service-role key. */
  const asService = (sql, params = []) =>
    db.transaction(async (tx) => {
      await tx.exec('set local role service_role');
      return (await tx.query(sql, params)).rows;
    });
  const request = async (email, role = 'gast', organization = null) =>
    (
      await asService('select public.waitlist_request($1, $2, $3, $4) as r', [email, role, organization, '2026-10'])
    )[0].r;
  const entry = async (email) => (await db.query('select * from public.waitlist where email = $1', [email])).rows[0];
  const CHECK_VIOLATION = '23514';

  it('is closed to visitors and signed-in people', async () => {
    for (const user of [null, jonas]) {
      await fails(as(user, 'select * from public.waitlist'), PERMISSION_DENIED);
      await fails(
        as(user, `insert into public.waitlist (email, role, consent_version) values ('x@example.com', 'gast', '2026-10')`),
        PERMISSION_DENIED,
      );
    }
    const can = async (role, fn) =>
      (await db.query(`select has_function_privilege($1, $2, 'execute') as ok`, [role, fn])).rows[0].ok;
    for (const fn of ['waitlist_request(text, text, text, text)', 'waitlist_confirm(uuid)', 'waitlist_unsubscribe(uuid)']) {
      assert.equal(await can('anon', `public.${fn}`), false, fn);
      assert.equal(await can('authenticated', `public.${fn}`), false, fn);
      assert.equal(await can('service_role', `public.${fn}`), true, fn);
    }
  });

  it('adds an address once and asks for a confirmation e-mail', async () => {
    const first = await request('  Lena@Example.com ');
    assert.equal(first.action, 'send');
    assert.match(first.token, /^[0-9a-f-]{36}$/);
    const row = await entry('lena@example.com');
    assert.equal(row.role, 'gast');
    assert.equal(row.organization, null);
    assert.equal(row.consent_version, '2026-10');
    assert.equal(row.confirmed_at, null);
    assert.equal(row.send_count, 1);
    // Asking again right away sends nothing (one e-mail per 10 minutes) and adds no second row.
    assert.deepEqual(await request('lena@example.com'), { action: 'wait' });
    assert.equal((await db.query(`select count(*)::int as n from public.waitlist where email = 'lena@example.com'`)).rows[0].n, 1);
  });

  it('keeps the organization only for organizers and takes the latest answers', async () => {
    await request('gast@example.com', 'gast', 'Sollte weg');
    assert.equal((await entry('gast@example.com')).organization, null);
    await db.query(`update public.waitlist set last_sent_at = now() - interval '1 hour' where email = 'gast@example.com'`);
    assert.equal((await request('gast@example.com', 'veranstalter', '  Club Test  ')).action, 'send');
    const row = await entry('gast@example.com');
    assert.equal(row.role, 'veranstalter');
    assert.equal(row.organization, 'Club Test');
    assert.equal(row.send_count, 2);
  });

  it('sends at most three confirmation e-mails per address', async () => {
    await request('oft@example.com');
    for (let i = 0; i < 2; i++) {
      await db.query(`update public.waitlist set last_sent_at = now() - interval '1 hour' where email = 'oft@example.com'`);
      assert.equal((await request('oft@example.com')).action, 'send');
    }
    await db.query(`update public.waitlist set last_sent_at = now() - interval '1 hour' where email = 'oft@example.com'`);
    assert.deepEqual(await request('oft@example.com'), { action: 'wait' });
  });

  it('confirms with the link, once', async () => {
    const { token } = await request('mia@example.com');
    assert.equal((await asService('select public.waitlist_confirm($1) as r', [token]))[0].r, 'confirmed');
    assert.notEqual((await entry('mia@example.com')).confirmed_at, null);
    assert.equal((await asService('select public.waitlist_confirm($1) as r', [token]))[0].r, 'already');
    assert.equal(
      (await asService('select public.waitlist_confirm($1) as r', ['00000000-0000-4000-8000-000000000000']))[0].r,
      'unknown',
    );
    // A confirmed address sends nothing new and keeps its answers.
    assert.deepEqual(await request('mia@example.com', 'veranstalter', 'Neu'), { action: 'confirmed' });
    assert.equal((await entry('mia@example.com')).role, 'gast');
  });

  it('removes the entry on unsubscribe', async () => {
    const { token } = await request('weg@example.com');
    assert.equal((await asService('select public.waitlist_unsubscribe($1) as r', [token]))[0].r, true);
    assert.equal(await entry('weg@example.com'), undefined);
    assert.equal((await asService('select public.waitlist_unsubscribe($1) as r', [token]))[0].r, false);
  });

  it('forgets unconfirmed addresses after 30 days', async () => {
    await request('alt@example.com');
    await request('alt-bestaetigt@example.com');
    await db.query(`update public.waitlist set confirmed_at = now() where email = 'alt-bestaetigt@example.com'`);
    await db.query(
      `update public.waitlist set created_at = now() - interval '31 days' where email in ('alt@example.com', 'alt-bestaetigt@example.com')`,
    );
    await request('neu@example.com');
    assert.equal(await entry('alt@example.com'), undefined);
    assert.notEqual(await entry('alt-bestaetigt@example.com'), undefined);
  });

  it('rejects broken input', async () => {
    await fails(asService('select public.waitlist_request($1, $2, $3, $4)', ['kein-at', 'gast', null, '2026-10']), CHECK_VIOLATION);
    await fails(asService('select public.waitlist_request($1, $2, $3, $4)', ['a@b.de', 'admin', null, '2026-10']), CHECK_VIOLATION);
    await fails(asService('select public.waitlist_request($1, $2, $3, $4)', ['a@b.de', 'gast', null, '']), CHECK_VIOLATION);
  });

  it('hands out the beta e-mail once per confirmed address, at most 100 a day', async () => {
    const can = async (role, fn) =>
      (await db.query(`select has_function_privilege($1, $2, 'execute') as ok`, [role, fn])).rows[0].ok;
    for (const fn of ['beta_mail_recipients(integer)', 'beta_mail_mark_sent(uuid)', 'beta_mail_status()']) {
      assert.equal(await can('anon', `public.${fn}`), false, fn);
      assert.equal(await can('authenticated', `public.${fn}`), false, fn);
      assert.equal(await can('service_role', `public.${fn}`), true, fn);
    }
    await db.query(`delete from public.waitlist`);
    await db.query(`insert into public.waitlist (email, role, organization, consent_version, confirmed_at)
      select 'beta' || i || '@example.com', case when i % 10 = 0 then 'veranstalter' else 'gast' end,
             case when i % 10 = 0 then 'Club ' || i end, '2026-10', now() - (200 - i) * interval '1 minute'
      from generate_series(1, 150) i`);
    await db.query(`insert into public.waitlist (email, role, consent_version) values ('offen@example.com', 'gast', '2026-10')`);
    const recipients = (limit) => asService('select * from public.beta_mail_recipients($1)', [limit]);
    const status = async () => (await asService('select public.beta_mail_status() as s'))[0].s;
    assert.deepEqual(await status(), { waiting_guests: 135, waiting_organizers: 15, sent: 0, sent_last_24h: 0 });

    // Oldest confirmation first, unconfirmed never, and never more than 100.
    const first = await recipients(5);
    assert.deepEqual(first.map((r) => r.email), ['beta1@example.com', 'beta2@example.com', 'beta3@example.com', 'beta4@example.com', 'beta5@example.com']);
    assert.equal((await recipients(500)).length, 100);
    assert.equal((await recipients(500)).some((r) => r.email === 'offen@example.com'), false);

    // Marked once; a second mark (a retried run) says false.
    assert.equal((await asService('select public.beta_mail_mark_sent($1) as r', [first[0].token]))[0].r, true);
    assert.equal((await asService('select public.beta_mail_mark_sent($1) as r', [first[0].token]))[0].r, false);
    const offen = await entry('offen@example.com');
    assert.equal((await asService('select public.beta_mail_mark_sent($1) as r', [offen.token]))[0].r, false);
    assert.equal((await recipients(5))[0].email, 'beta2@example.com');

    // After 100 sent in 24 hours nothing more until the next day.
    await db.query(`update public.waitlist set beta_mail_sent_at = now() - interval '1 hour'
      where email in (select email from public.waitlist where confirmed_at is not null order by confirmed_at limit 100)`);
    assert.equal((await recipients(100)).length, 0);
    await db.query(`update public.waitlist set beta_mail_sent_at = now() - interval '25 hours' where beta_mail_sent_at is not null`);
    const tomorrow = await recipients(100);
    assert.equal(tomorrow.length, 50);
    assert.equal(tomorrow[0].email, 'beta101@example.com');
    assert.deepEqual(await status(), { waiting_guests: 45, waiting_organizers: 5, sent: 100, sent_last_24h: 0 });
    assert.equal(tomorrow.find((r) => r.role === 'veranstalter').organization, 'Club 110');
    await db.query(`delete from public.waitlist`);
  });

  it('stops after 100 e-mails a day', async () => {
    await db.query(`insert into public.waitlist (email, role, consent_version, last_sent_at, send_count)
      select 'massen' || i || '@example.com', 'gast', '2026-10', now() - interval '1 hour', 1 from generate_series(1, 100) i`);
    assert.deepEqual(await request('spaet@example.com'), { action: 'limit' });
    // The entry stays, so the person can ask again tomorrow.
    assert.notEqual(await entry('spaet@example.com'), undefined);
    await db.query(`delete from public.waitlist where email like 'massen%'`);
  });
});

describe('reports', () => {
  const report = (user, type, id, reason = 'misleading', details = null) =>
    as(user, 'select public.report_content($1, $2, $3, $4)', [type, id, reason, details]);
  const reportsOf = async (user) =>
    (await db.query('select * from public.reports where reporter_id = $1 order by created_at', [user])).rows;
  const LIMIT_EXCEEDED = '54000';

  it('is closed to visitors and signed-in people, except through report_content()', async () => {
    for (const user of [null, jonas]) {
      await fails(as(user, 'select * from public.reports'), PERMISSION_DENIED);
      await fails(
        as(user, `insert into public.reports (target_type, target_id, reason) values ('event', 'x', 'other')`),
        PERMISSION_DENIED,
      );
    }
    const can = async (role) =>
      (await db.query(`select has_function_privilege($1, 'public.report_content(text, text, text, text)', 'execute') as ok`, [role]))
        .rows[0].ok;
    assert.equal(await can('anon'), false);
    assert.equal(await can('authenticated'), true);
    await fails(report(null, 'event', SEED.theParty), PERMISSION_DENIED);
  });

  it('records a report of an event or an organizer', async () => {
    await report(jonas, 'event', SEED.theParty, 'scam', '  Ticketlink führt auf eine fremde Seite.  ');
    await report(jonas, 'organizer', SEED.clubN.toUpperCase(), 'offensive');
    const [first, second] = await reportsOf(jonas);
    assert.equal(first.target_type, 'event');
    assert.equal(first.target_id, SEED.theParty);
    assert.equal(first.reason, 'scam');
    assert.equal(first.details, 'Ticketlink führt auf eine fremde Seite.');
    assert.equal(first.status, 'open');
    assert.equal(second.target_type, 'organizer');
    assert.equal(second.target_id, SEED.clubN);
    assert.equal(second.details, null);
  });

  it('updates an open report instead of adding a second one', async () => {
    await report(jonas, 'event', SEED.theParty, 'illegal');
    const list = (await reportsOf(jonas)).filter((r) => r.target_id === SEED.theParty);
    assert.equal(list.length, 1);
    assert.equal(list[0].reason, 'illegal');
    // Details stay when the new report has none.
    assert.equal(list[0].details, 'Ticketlink führt auf eine fremde Seite.');
  });

  it('accepts organizers without an organizer profile ("user:<id>")', async () => {
    const lea = await signUp('lea@example.com', { first_name: 'Lea', last_name: 'Kurz', username: 'lea' });
    await report(jonas, 'organizer', `user:${lea}`, 'other', 'Fake-Profil');
    assert.ok((await reportsOf(jonas)).some((r) => r.target_id === `user:${lea}`));
  });

  it('rejects unknown targets and reasons', async () => {
    await fails(report(jonas, 'event', '00000000-0000-0000-0000-000000000000'), NO_DATA_FOUND);
    await fails(report(jonas, 'event', 'the-party'), NO_DATA_FOUND);
    await fails(report(jonas, 'organizer', 'user:00000000-0000-0000-0000-000000000000'), NO_DATA_FOUND);
    await fails(report(jonas, 'event', SEED.runAndBrunch, 'langweilig'), INVALID_PARAMETER);
    await fails(report(jonas, 'profile', SEED.runAndBrunch), INVALID_PARAMETER);
  });

  it('allows 20 new reports a day per person', async () => {
    const mia = await signUp('mia-reports@example.com', { first_name: 'Mia', last_name: 'Lang', username: 'mia_r' });
    const ids = [];
    for (let i = 0; i < 20; i++) ids.push(await createEvent(jonas, { title: `Testevent ${i}` }));
    for (const id of ids) await report(mia, 'event', id);
    await fails(report(mia, 'event', SEED.theParty), LIMIT_EXCEEDED);
    // Updating an open report still works.
    await report(mia, 'event', ids[0], 'other');
  });

  it('keeps the report when the reporter deletes their account', async () => {
    const tim = await signUp('tim-reports@example.com', { first_name: 'Tim', last_name: 'Berg', username: 'tim_r' });
    await report(tim, 'event', SEED.runAndBrunch, 'minors');
    await rows(tim, 'select public.delete_my_account()');
    const left = (await db.query(`select reporter_id from public.reports where target_id = $1 and reason = 'minors'`, [SEED.runAndBrunch]))
      .rows;
    assert.deepEqual(left, [{ reporter_id: null }]);
  });
});

describe('report notifications', () => {
  const asService = (sql, params = []) =>
    db.transaction(async (tx) => {
      await tx.exec('set local role service_role');
      return (await tx.query(sql, params)).rows;
    });
  const claim = (limit = 100) => asService('select * from public.claim_report_notifications($1)', [limit]);

  it('is only for the Edge Function (service role)', async () => {
    const can = async (role, fn) =>
      (await db.query(`select has_function_privilege($1, $2, 'execute') as ok`, [role, fn])).rows[0].ok;
    for (const fn of ['claim_report_notifications(integer)', 'release_report_notifications(uuid[])']) {
      assert.equal(await can('anon', `public.${fn}`), false, fn);
      assert.equal(await can('authenticated', `public.${fn}`), false, fn);
      assert.equal(await can('service_role', `public.${fn}`), true, fn);
    }
    await fails(as(jonas, 'select * from public.claim_report_notifications(5)'), PERMISSION_DENIED);
  });

  it('hands out each open report once, with names and the reporter\'s e-mail', async () => {
    // Reports from the tests above are still waiting.
    const waiting = await claim();
    assert.ok(waiting.length > 0);
    assert.deepEqual(await claim(), []);

    const ben = await signUp('ben-notify@example.com', { first_name: 'Ben', last_name: 'Kraus', username: 'ben_n' });
    await as(ben, 'select public.report_content($1, $2, $3, $4)', ['event', SEED.theParty, 'scam', 'Fake-Tickets']);
    await as(ben, 'select public.report_content($1, $2, $3, $4)', ['organizer', SEED.clubN, 'offensive', null]);
    const [event, organizer] = await claim();
    assert.equal(event.target_type, 'event');
    assert.equal(event.target_name, 'The Party');
    assert.equal(event.reason, 'scam');
    assert.equal(event.details, 'Fake-Tickets');
    assert.equal(event.reporter_name, 'Ben Kraus');
    assert.equal(event.reporter_email, 'ben-notify@example.com');
    assert.equal(organizer.target_name, 'Club N!');

    // Reporting the same thing again while it is open is not a new e-mail.
    await as(ben, 'select public.report_content($1, $2, $3, $4)', ['event', SEED.theParty, 'illegal', null]);
    assert.deepEqual(await claim(), []);

    // A failed e-mail gives the report back; the limit is respected.
    await asService('select public.release_report_notifications($1)', [[event.id, organizer.id]]);
    assert.equal((await claim(1)).length, 1);
    assert.equal((await claim(1)).length, 1);
    assert.deepEqual(await claim(), []);

    // Closed reports are never mailed.
    await as(ben, 'select public.report_content($1, $2, $3, $4)', ['organizer', `user:${jonas}`, 'other', null]);
    await db.query(`update public.reports set status = 'resolved' where target_id = $1`, [`user:${jonas}`]);
    assert.deepEqual(await claim(), []);
  });
});

describe('hidden content', () => {
  const hide = (user, type, id) => as(user, 'insert into public.hidden_content (target_type, target_id) values ($1, $2)', [type, id]);
  const LIMIT_EXCEEDED = '54000';
  const CHECK_VIOLATION = '23514';
  // Fresh people: earlier tests delete some of the shared accounts.
  let emma;
  let jonas;
  before(async () => {
    emma = await signUp('emma-hidden@example.com', { first_name: 'Emma', last_name: 'H', username: 'emma_h' });
    jonas = await signUp('jonas-hidden@example.com', { first_name: 'Jonas', last_name: 'H', username: 'jonas_h' });
  });

  it('is private to each person', async () => {
    await hide(emma, 'event', SEED.theParty);
    await hide(emma, 'organizer', SEED.clubN);
    await hide(jonas, 'event', SEED.runAndBrunch);
    assert.deepEqual(
      await rows(emma, 'select target_type, target_id from public.hidden_content order by target_type'),
      [
        { target_type: 'event', target_id: SEED.theParty },
        { target_type: 'organizer', target_id: SEED.clubN },
      ],
    );
    assert.equal(await affected(emma, 'delete from public.hidden_content where user_id = $1', [jonas]), 0);
    assert.equal((await rows(jonas, 'select * from public.hidden_content')).length, 1);
    await fails(as(null, 'select * from public.hidden_content'), PERMISSION_DENIED);
    await fails(hide(null, 'event', SEED.theParty), PERMISSION_DENIED);
    await fails(as(emma, 'insert into public.hidden_content (user_id, target_type, target_id) values ($1, $2, $3)', [jonas, 'event', SEED.theParty]), PERMISSION_DENIED);
  });

  it('can be undone, once per target', async () => {
    await fails(hide(emma, 'event', SEED.theParty), UNIQUE_VIOLATION);
    assert.equal(await affected(emma, `delete from public.hidden_content where target_type = 'event' and target_id = $1`, [SEED.theParty]), 1);
    assert.equal((await rows(emma, `select * from public.hidden_content where target_type = 'event'`)).length, 0);
  });

  it('accepts event and organizer ids only', async () => {
    const lea = await signUp('lea-hidden@example.com', { first_name: 'Lea', last_name: 'H', username: 'lea_h' });
    await hide(emma, 'organizer', `user:${lea}`);
    await fails(hide(emma, 'event', `user:${lea}`), CHECK_VIOLATION);
    await fails(hide(emma, 'event', 'the-party'), CHECK_VIOLATION);
    await fails(hide(emma, 'profile', SEED.theParty), CHECK_VIOLATION);
  });

  it('allows 1000 items per person and goes with the account', async () => {
    const ben = await signUp('ben-hidden@example.com', { first_name: 'Ben', last_name: 'H', username: 'ben_h' });
    await db.query(
      `insert into public.hidden_content (user_id, target_type, target_id)
       select $1, 'event', gen_random_uuid()::text from generate_series(1, 999)`,
      [ben],
    );
    await hide(ben, 'event', SEED.theParty);
    await fails(hide(ben, 'event', SEED.runAndBrunch), LIMIT_EXCEEDED);
    await rows(ben, 'select public.delete_my_account()');
    assert.equal((await db.query('select count(*)::int as n from public.hidden_content where user_id = $1', [ben])).rows[0].n, 0);
  });
});

describe('company notifications', () => {
  const asService = (sql, params = []) =>
    db.transaction(async (tx) => {
      await tx.exec('set local role service_role');
      return (await tx.query(sql, params)).rows;
    });
  const claim = (limit = 100) => asService('select * from public.claim_company_notifications($1)', [limit]);
  const company = (email, org) =>
    signUp(email, { account_type: 'company', org_name: org, first_name: 'Kim', last_name: 'Bar', phone: '089 1', address: 'Weg 1, München' });

  it('is only for the Edge Function (service role), and the table is closed', async () => {
    const can = async (role, fn) =>
      (await db.query(`select has_function_privilege($1, $2, 'execute') as ok`, [role, fn])).rows[0].ok;
    for (const fn of ['claim_company_notifications(integer)', 'release_company_notifications(uuid[])']) {
      assert.equal(await can('anon', `public.${fn}`), false, fn);
      assert.equal(await can('authenticated', `public.${fn}`), false, fn);
      assert.equal(await can('service_role', `public.${fn}`), true, fn);
    }
    await fails(as(null, 'select * from public.company_notifications'), PERMISSION_DENIED);
    await fails(as(jonas, 'select * from public.company_notifications'), PERMISSION_DENIED);
  });

  it('hands out each pending company once, never the live check\'s throwaway ones', async () => {
    await claim(); // companies from the tests above
    await company('live-check-abc123-firma@hyveup.de', 'Live-Check Firma abc123');
    const kim = await company('kim@bar-test.de', 'Bar Test');
    const [mail, ...rest] = await claim();
    assert.equal(rest.length, 0);
    assert.equal(mail.name, 'Bar Test');
    assert.equal(mail.phone, '089 1');
    assert.equal(mail.email, 'kim@bar-test.de');
    assert.deepEqual(await claim(), []);

    // A failed e-mail gives the company back; verified companies are not mailed.
    await asService('select public.release_company_notifications($1)', [[mail.organizer_id]]);
    assert.equal((await claim(1)).length, 1);
    await asService('select public.release_company_notifications($1)', [[mail.organizer_id]]);
    await db.query(`update public.organizers set verification_status = 'verified' where owner_id = $1`, [kim]);
    assert.deepEqual(await claim(), []);
    // People's accounts have no organizer and are never mailed.
    await signUp('lou-notify@example.com', { first_name: 'Lou', last_name: 'N', username: 'lou_n' });
    assert.deepEqual(await claim(), []);
  });
});

describe('event website', () => {
  const CHECK_VIOLATION = '23514';
  let mia;
  before(async () => {
    mia = await signUp('mia-website@example.com', { first_name: 'Mia', last_name: 'W', username: 'mia_w' });
  });

  it('stores http(s) links and shows them on the card', async () => {
    const id = await createEvent(mia, { website: 'https://tickets.example.de/spieleabend' });
    assert.equal((await cardOf(null, id)).website, 'https://tickets.example.de/spieleabend');
    assert.equal(await affected(mia, 'update public.events set website = null where id = $1', [id]), 1);
    assert.equal((await cardOf(null, id)).website, null);
  });

  it('refuses links that are not http(s)', async () => {
    for (const website of ['javascript:alert(1)', 'data:text/html,x', 'tickets.de', 'https://x.de/a b']) {
      await fails(createEvent(mia, { website }), CHECK_VIOLATION);
    }
  });
});

describe('client error reports', () => {
  const FN = 'public.report_client_error(text, text, text, text, text, boolean)';
  const send = (user, message, extra = {}) =>
    as(user, 'select public.report_client_error($1, $2, $3, $4, $5, $6)', [
      message,
      extra.stack ?? null,
      extra.route ?? null,
      extra.platform ?? 'web',
      extra.version ?? null,
      extra.fatal ?? false,
    ]);
  const all = async () => (await db.query('select * from public.client_errors order by id')).rows;
  let lea;
  before(async () => {
    lea = await signUp('lea-errors@example.com', { first_name: 'Lea', last_name: 'E', username: 'lea_e' });
  });

  it('takes reports from visitors and signed-in people, without saying who', async () => {
    await send(null, 'TypeError: x is undefined', { stack: 'at Karte', route: '/karte', version: '1.0.0+abc1234' });
    await send(lea, 'Render failed', { route: '/event/1', platform: 'ios', fatal: true });
    const saved = await all();
    assert.equal(saved.length, 2);
    assert.deepEqual(
      saved.map(({ message, route, platform, app_version, fatal, signed_in }) => ({ message, route, platform, app_version, fatal, signed_in })),
      [
        { message: 'TypeError: x is undefined', route: '/karte', platform: 'web', app_version: '1.0.0+abc1234', fatal: false, signed_in: false },
        { message: 'Render failed', route: '/event/1', platform: 'ios', app_version: null, fatal: true, signed_in: true },
      ],
    );
    const { rows: columns } = await db.query(
      `select column_name from information_schema.columns where table_schema = 'public' and table_name = 'client_errors'`,
    );
    assert.equal(columns.some((c) => /user|email|ip/.test(c.column_name)), false);
  });

  it('is closed to everyone but the service role', async () => {
    await fails(as(null, 'select * from public.client_errors'), PERMISSION_DENIED);
    await fails(as(lea, 'select * from public.client_errors'), PERMISSION_DENIED);
    await fails(as(lea, `insert into public.client_errors (message, platform) values ('x', 'web')`), PERMISSION_DENIED);
    await fails(as(lea, 'delete from public.client_errors'), PERMISSION_DENIED);
    const can = async (role) => (await db.query(`select has_function_privilege($1, $2, 'execute') as ok`, [role, FN])).rows[0].ok;
    assert.equal(await can('anon'), true);
    assert.equal(await can('authenticated'), true);
  });

  it('cuts long texts, ignores empty messages and unknown platforms', async () => {
    await db.query('delete from public.client_errors');
    await send(null, '   ');
    await send(null, 'x'.repeat(900), { stack: 's'.repeat(9000), route: '/'.repeat(300), platform: 'windows', version: 'v'.repeat(80) });
    const [row, ...rest] = await all();
    assert.equal(rest.length, 0);
    assert.equal(row.message.length, 500);
    assert.equal(row.stack.length, 4000);
    assert.equal(row.route.length, 200);
    assert.equal(row.app_version.length, 40);
    assert.equal(row.platform, 'web');
  });

  it('drops floods silently and forgets reports after 14 days', async () => {
    await db.query('delete from public.client_errors');
    for (let i = 0; i < 25; i++) await send(null, 'Same error');
    assert.equal((await all()).length, 20);
    await db.query(
      `insert into public.client_errors (message, platform) select 'filler ' || i, 'web' from generate_series(1, 180) i`,
    );
    await send(null, 'One more');
    await send(null, 'And another');
    assert.equal((await all()).length, 200);
    await db.query(`update public.client_errors set created_at = now() - interval '15 days'`);
    await send(lea, 'Fresh');
    assert.deepEqual((await all()).map((r) => r.message), ['Fresh']);
  });
});

describe('event views', () => {
  const view = (user, id) => as(user, 'select public.record_event_view($1)', [id]);
  const counts = async (user, id) => {
    const [r] = await rows(user, 'select views, views_week from public.my_event_stats() where event_id = $1', [id]);
    return r && [r.views, r.views_week];
  };
  let mia;
  before(async () => {
    mia = await signUp('mia-views@example.com', { first_name: 'Mia', last_name: 'V', username: 'mia_v' });
  });

  it('counts views from visitors and other people, never the organizer\'s own, without saying who', async () => {
    const lesung = await createEvent(mia, { title: 'Lesung' });
    await view(null, lesung);
    await view(null, lesung);
    await view(emma, lesung);
    await view(mia, lesung); // the organizer looking at the own event
    assert.deepEqual(await counts(mia, lesung), [3, 3]);
    // Unknown events and null are ignored without an error.
    await view(null, '00000000-0000-0000-0000-000000000000');
    await view(null, null);
    // Older than 7 days counts only in the total.
    await db.query(`update public.event_views set day = day - 8 where event_id = $1`, [lesung]);
    await view(club, lesung);
    assert.deepEqual(await counts(mia, lesung), [4, 1]);
    const { rows: columns } = await db.query(
      `select column_name from information_schema.columns where table_schema = 'public' and table_name = 'event_views'`,
    );
    assert.deepEqual(columns.map((c) => c.column_name).sort(), ['day', 'event_id', 'views']);
    // Caps a flood at 5000 a day.
    await db.query(`update public.event_views set views = 5000 where event_id = $1 and day = (now() at time zone 'Europe/Berlin')::date`, [lesung]);
    await view(null, lesung);
    assert.deepEqual(await counts(mia, lesung), [5003, 5000]);
    // The rows go with the event.
    assert.equal(await affected(mia, 'delete from public.events where id = $1', [lesung]), 1);
    assert.equal((await db.query('select count(*)::int as n from public.event_views where event_id = $1', [lesung])).rows[0].n, 0);
  });

  it('are written only through record_event_view()', async () => {
    await fails(as(null, 'select * from public.event_views'), PERMISSION_DENIED);
    await fails(as(emma, 'select * from public.event_views'), PERMISSION_DENIED);
    await fails(as(emma, `insert into public.event_views (event_id, views) values ($1, 100)`, [SEED.theParty]), PERMISSION_DENIED);
    const can = async (role) =>
      (await db.query(`select has_function_privilege($1, 'public.record_event_view(uuid)', 'execute') as ok`, [role])).rows[0].ok;
    assert.equal(await can('anon'), true);
    assert.equal(await can('authenticated'), true);
  });
});

describe('Verwaltung (admins)', () => {
  const call = (user, sql, params) => rows(user, sql, params);
  let admin;
  let unconfirmed;
  let mia;
  let bar;
  let barOrganizer;
  before(async () => {
    admin = await signUp('Nisa.Cekmeci@gmail.com', { first_name: 'Nisa', last_name: 'C', username: 'nisa_admin' });
    await db.query('update auth.users set email_confirmed_at = now() where id = $1', [admin]);
    // The same kind of address, but never confirmed: not an admin.
    await db.query(`insert into public.admins (email) values ('unbestaetigt@example.com')`);
    unconfirmed = await signUp('unbestaetigt@example.com', { first_name: 'U', last_name: 'B', username: 'unbest' });
    mia = await signUp('mia-admin@example.com', { first_name: 'Mia', last_name: 'A', username: 'mia_admin' });
    await db.query('update auth.users set email_confirmed_at = now() where id = $1', [mia]);
    bar = await signUp('kontakt@bar-admin.de', {
      account_type: 'company',
      org_name: 'Bar Admin',
      first_name: 'Kai',
      last_name: 'Wirt',
      phone: '089 2',
      address: 'Platz 2, München',
    });
    [{ id: barOrganizer }] = (await db.query('select id from public.organizers where owner_id = $1', [bar])).rows;
  });

  it('knows the team by its confirmed e-mail address', async () => {
    const isAdmin = async (user) => (await call(user, 'select public.is_admin() as ok'))[0].ok;
    assert.equal(await isAdmin(admin), true);
    assert.equal(await isAdmin(unconfirmed), false);
    assert.equal(await isAdmin(mia), false);
    await fails(as(null, 'select public.is_admin()'), PERMISSION_DENIED);
    // The list itself is closed.
    await fails(as(admin, 'select * from public.admins'), PERMISSION_DENIED);
    await fails(as(mia, `insert into public.admins (email) values ('mia-admin@example.com')`), PERMISSION_DENIED);
  });

  it('refuses everyone else', async () => {
    const calls = [
      ['select public.admin_numbers()', []],
      ['select * from public.admin_companies()', []],
      ['select public.admin_set_verification($1, $2)', [barOrganizer, 'verified']],
      ['select * from public.admin_reports(true)', []],
      ['select public.admin_set_report_status($1, $2)', ['00000000-0000-0000-0000-000000000000', 'resolved']],
    ];
    for (const user of [null, mia, unconfirmed, bar]) {
      for (const [sql, params] of calls) await fails(as(user, sql, params), PERMISSION_DENIED);
    }
    await fails(as(mia, 'select public.require_admin()'), PERMISSION_DENIED);
    const [row] = (await db.query('select verification_status from public.organizers where id = $1', [barOrganizer])).rows;
    assert.equal(row.verification_status, 'pending');
  });

  it('lists companies, waiting ones first, and verifies them', async () => {
    const list = await call(admin, 'select * from public.admin_companies()');
    assert.ok(list.every((c) => c.organizer_id));
    const first = list.findIndex((c) => c.verification_status !== 'pending');
    const lastPending = list.map((c) => c.verification_status).lastIndexOf('pending');
    assert.ok(first === -1 || lastPending < first, 'pending companies come first');
    const entry = list.find((c) => c.organizer_id === barOrganizer);
    assert.equal(entry.name, 'Bar Admin');
    assert.equal(entry.email, 'kontakt@bar-admin.de');
    // Company sign-ups keep the organization's name as the profile name: no separate contact.
    assert.equal(entry.contact_name, null);
    assert.equal(entry.phone, '089 2');
    assert.equal(entry.events, 0);
    // Seeded editorial organizers have no account and are not listed.
    assert.ok(!list.some((c) => c.organizer_id === SEED.clubN));

    const quiz = await createEvent(bar, { title: 'Quiz-Abend', organizer_id: barOrganizer });
    assert.equal((await cardOf(null, quiz)).organizer_verified, false);
    await call(admin, 'select public.admin_set_verification($1, $2)', [barOrganizer, 'verified']);
    // The purple check shows on the company's events right away.
    assert.equal((await cardOf(null, quiz)).organizer_verified, true);
    const [after] = (await db.query('select verification_status from public.organizers where id = $1', [barOrganizer])).rows;
    assert.equal(after.verification_status, 'verified');
    await call(admin, 'select public.admin_set_verification($1, $2)', [barOrganizer, 'rejected']);
    await fails(as(admin, 'select public.admin_set_verification($1, $2)', ['00000000-0000-0000-0000-000000000000', 'verified']), NO_DATA_FOUND);
    await fails(as(admin, 'select public.admin_set_verification($1, $2)', [barOrganizer, 'egal']), '22P02');
  });

  it('lists reports with names and decides them', async () => {
    await as(mia, 'select public.report_content($1, $2, $3, $4)', ['event', SEED.runAndBrunch, 'scam', 'Link führt woanders hin']);
    await as(mia, 'select public.report_content($1, $2, $3, $4)', ['organizer', barOrganizer, 'other', null]);
    const open = await call(admin, 'select * from public.admin_reports(true)');
    const event = open.find((r) => r.target_id === SEED.runAndBrunch && r.reporter_email === 'mia-admin@example.com');
    assert.ok(event, 'the event report is listed');
    assert.equal(event.reason, 'scam');
    assert.equal(event.details, 'Link führt woanders hin');
    assert.equal(event.reporter_name, 'Mia A');
    assert.ok(event.target_name.length > 0);
    const org = open.find((r) => r.target_id === barOrganizer);
    assert.equal(org.target_name, 'Bar Admin');
    assert.ok(open.every((r) => r.status === 'open'));

    await call(admin, 'select public.admin_set_report_status($1, $2)', [event.id, 'resolved']);
    await call(admin, 'select public.admin_set_report_status($1, $2)', [org.id, 'rejected']);
    const stillOpen = await call(admin, 'select id from public.admin_reports(true)');
    assert.ok(!stillOpen.some((r) => r.id === event.id || r.id === org.id));
    const decided = await call(admin, 'select id, status from public.admin_reports(false)');
    assert.equal(decided[0].id, org.id, 'last decided first');
    assert.equal(decided.find((r) => r.id === event.id).status, 'resolved');
    await fails(as(admin, 'select public.admin_set_report_status($1, $2)', [event.id, 'gelöscht']), INVALID_PARAMETER);
    await fails(as(admin, 'select public.admin_set_report_status($1, $2)', ['00000000-0000-0000-0000-000000000000', 'open']), NO_DATA_FOUND);
    // Reopening works, unless the same person reported the same thing again meanwhile.
    await as(mia, 'select public.report_content($1, $2, $3, $4)', ['organizer', barOrganizer, 'misleading', null]);
    await fails(as(admin, 'select public.admin_set_report_status($1, $2)', [org.id, 'open']), UNIQUE_VIOLATION);
    await call(admin, 'select public.admin_set_report_status($1, $2)', [event.id, 'open']);
  });

  it('takes a reported event down with its files', async () => {
    const eventId = await createEvent(mia, { title: 'Fake-Party' });
    const file = `${mia}/fake-party.jpg`;
    await as(mia, 'insert into storage.objects (bucket_id, name) values ($1, $2)', ['event-media', file]);
    await as(mia, 'insert into public.event_media (event_id, url, position) values ($1, $2, 0)', [eventId, file]);
    await as(admin, 'select public.report_content($1, $2, $3, $4)', ['event', eventId, 'scam', null]);
    await as(bar, 'select public.report_content($1, $2, $3, $4)', ['event', eventId, 'misleading', null]);

    // Nobody but the team, and an unknown event is an error.
    for (const user of [null, mia, bar, unconfirmed]) {
      await fails(as(user, 'select * from public.admin_remove_event($1)', [eventId]), PERMISSION_DENIED);
    }
    await fails(as(admin, 'select * from public.admin_remove_event($1)', ['00000000-0000-0000-0000-000000000000']), NO_DATA_FOUND);
    // Other people can't delete Mia's file.
    assert.equal(await affected(bar, 'delete from storage.objects where name = $1', [file]), 0);

    const urls = await call(admin, 'select * from public.admin_remove_event($1) as url', [eventId]);
    assert.deepEqual(urls.map((r) => r.url), [file]);
    assert.equal((await db.query('select count(*)::int as n from public.events where id = $1', [eventId])).rows[0].n, 0);
    assert.equal((await db.query('select count(*)::int as n from public.event_media where event_id = $1', [eventId])).rows[0].n, 0);
    // Both reports are decided and still name the event.
    const decided = (await call(admin, 'select * from public.admin_reports(false)')).filter((r) => r.target_id === eventId);
    assert.equal(decided.length, 2);
    assert.ok(decided.every((r) => r.status === 'resolved' && r.target_name === 'Fake-Party' && r.target_gone === true));
    assert.ok(!(await call(admin, 'select target_id from public.admin_reports(true)')).some((r) => r.target_id === eventId));
    // A live target is not gone.
    const open = await call(admin, 'select target_id, target_gone from public.admin_reports(true)');
    assert.ok(open.length && open.every((r) => r.target_gone === false));

    // Then the app removes the file through the Storage API; the team may, the owner's folder or not.
    assert.equal(await affected(admin, 'delete from storage.objects where name = $1', [file]), 1);
    await as(mia, 'insert into storage.objects (bucket_id, name) values ($1, $2)', ['avatars', `${mia}/me.jpg`]);
    assert.equal(await affected(admin, 'delete from storage.objects where name = $1', [`${mia}/me.jpg`]), 0, 'only event media');
  });

  it('counts the numbers', async () => {
    const [{ admin_numbers: n }] = await call(admin, 'select public.admin_numbers()');
    for (const key of ['people', 'people_week', 'companies', 'companies_pending', 'events_upcoming', 'saves_week', 'vouchers_week', 'views_week', 'waitlist', 'reports_open', 'errors_day']) {
      assert.equal(typeof n[key], 'number', key);
    }
    assert.ok(n.people >= 3);
    assert.ok(n.companies >= 2);
    assert.ok(n.reports_open >= 2);
  });

  it('counts each partner\'s week for the Monday mail', async () => {
    for (const user of [null, mia, unconfirmed, bar]) {
      await fails(as(user, 'select * from public.admin_partner_numbers(1)'), PERMISSION_DENIED);
    }
    await fails(as(admin, 'select * from public.admin_partner_numbers(53)'), INVALID_PARAMETER);
    await fails(as(admin, 'select * from public.admin_partner_numbers(-1)'), INVALID_PARAMETER);

    // Rejected companies are left out.
    assert.ok(!(await call(admin, 'select organizer_id from public.admin_partner_numbers(0)')).some((r) => r.organizer_id === barOrganizer));
    await call(admin, 'select public.admin_set_verification($1, $2)', [barOrganizer, 'verified']);

    const today = (await db.query(`select (now() at time zone 'Europe/Berlin')::date::text as d`)).rows[0].d;
    const lastWeek = (await db.query(`select ((now() at time zone 'Europe/Berlin')::date - 7)::text as d`)).rows[0].d;
    const tonight = await createEvent(bar, { title: 'Partner-Abend', organizer_id: barOrganizer, starts_on: today });
    const earlier = await createEvent(bar, { title: 'Partner-Vorwoche', organizer_id: barOrganizer, starts_on: lastWeek });
    await as(bar, `insert into public.deals (event_id, title, code) values ($1, 'Freigetränk', 'PARTNER')`, [tonight]);
    await as(mia, 'insert into public.likes (event_id) values ($1)', [tonight]);
    await as(admin, 'insert into public.likes (event_id) values ($1)', [tonight]);
    await as(mia, 'select * from public.claim_voucher($1)', [tonight]);
    await as(mia, 'insert into public.likes (event_id) values ($1)', [earlier]);
    // Mia's save of the earlier event was made last week.
    await db.query(`update public.likes set created_at = now() - interval '7 days' where event_id = $1`, [earlier]);
    await db.query('insert into public.event_views (event_id, day, views) values ($1, $2, 4)', [tonight, today]);

    const row = async (weeksBack) =>
      (await call(admin, 'select * from public.admin_partner_numbers($1)', [weeksBack])).find((r) => r.organizer_id === barOrganizer);
    const now = await row(0);
    assert.equal(now.name, 'Bar Admin');
    assert.equal(now.email, 'kontakt@bar-admin.de');
    assert.equal(now.verification_status, 'verified');
    assert.equal(now.events_week, 1);
    assert.equal(now.views_week, 4);
    assert.equal(now.saves_week, 2);
    assert.equal(now.vouchers_week, 1);
    assert.equal(now.saves_prev_week, 1);
    assert.equal(now.vouchers_prev_week, 0);
    assert.equal(now.saves_total, 3);
    assert.equal(now.vouchers_total, 1);
    // The week runs Monday to Sunday.
    const [week] = await call(
      admin,
      'select extract(isodow from week_from)::int as dow, (week_to - week_from)::int as days, week_from <= $2::date and $2::date <= week_to as has_today from public.admin_partner_numbers(0) where organizer_id = $1',
      [barOrganizer, today],
    );
    assert.deepEqual(week, { dow: 1, days: 6, has_today: true });

    const before = await row(1);
    assert.equal(before.events_week, 1);
    assert.equal(before.saves_week, 1);
    assert.equal(before.vouchers_week, 0);
    assert.equal(before.views_week, 0);
    assert.equal(before.saves_total, 3, 'totals are all-time');
    // Seeded editorial organizers have no account and are not listed.
    assert.ok(!(await call(admin, 'select organizer_id from public.admin_partner_numbers(1)')).some((r) => r.organizer_id === SEED.clubN));
  });

  it('finds the event and deal code for the welcome mail', async () => {
    for (const user of [null, mia, unconfirmed, bar]) {
      await fails(as(user, 'select * from public.admin_company_welcome($1)', [barOrganizer]), PERMISSION_DENIED);
    }
    await fails(as(admin, 'select * from public.admin_company_welcome($1)', ['00000000-0000-0000-0000-000000000000']), NO_DATA_FOUND);
    // The next event (not last week's), with the code the door needs.
    const [first] = await call(admin, 'select *, starts_on::text as day from public.admin_company_welcome($1)', [barOrganizer]);
    assert.equal(first.title, 'Partner-Abend');
    assert.equal(first.deal_code, 'PARTNER');
    assert.equal(first.deal_title, 'Freigetränk');
    assert.match(first.start_time, /^\d\d:\d\d$/);
    // A company without events: nothing.
    const fresh = await signUp('kontakt@neu-admin.de', { account_type: 'company', org_name: 'Neu Admin', first_name: 'N', last_name: 'A', phone: '1', address: 'x' });
    const [{ id: freshOrganizer }] = (await db.query('select id from public.organizers where owner_id = $1', [fresh])).rows;
    assert.deepEqual(await call(admin, 'select * from public.admin_company_welcome($1)', [freshOrganizer]), []);
    // Only past events: the latest of them.
    await db.query(`update public.events set starts_on = starts_on - 30 where organizer_id = $1`, [barOrganizer]);
    const [past] = await call(admin, 'select event_id from public.admin_company_welcome($1)', [barOrganizer]);
    const [latest] = (await db.query('select id from public.events where organizer_id = $1 order by starts_on desc limit 1', [barOrganizer])).rows;
    assert.equal(past.event_id, latest.id);
    await db.query(`update public.events set starts_on = starts_on + 30 where organizer_id = $1`, [barOrganizer]);
  });

  it('keeps the beta scorecard, week by week, without the team', async () => {
    const can = async (role, fn) =>
      (await db.query(`select has_function_privilege($1, $2, 'execute') as ok`, [role, fn])).rows[0].ok;
    assert.equal(await can('anon', 'public.beta_weeks(integer)'), false);
    assert.equal(await can('authenticated', 'public.beta_weeks(integer)'), false);
    assert.equal(await can('service_role', 'public.beta_weeks(integer)'), true);
    for (const user of [null, mia, unconfirmed, bar]) {
      await fails(as(user, 'select * from public.admin_beta_weeks(2)'), PERMISSION_DENIED);
    }
    await fails(as(admin, 'select * from public.admin_beta_weeks(0)'), INVALID_PARAMETER);
    await fails(as(admin, 'select * from public.admin_beta_weeks(27)'), INVALID_PARAMETER);

    const weeks = await call(
      admin,
      `select *, extract(isodow from week_from)::int as dow, (week_to - week_from)::int as days,
              week_from <= (now() at time zone 'Europe/Berlin')::date and (now() at time zone 'Europe/Berlin')::date <= week_to as running
         from public.admin_beta_weeks(2)`,
    );
    assert.equal(weeks.length, 2);
    assert.ok(weeks.every((w) => w.dow === 1 && w.days === 6));
    assert.deepEqual(weeks.map((w) => w.running), [true, false], 'newest first');

    // The running week: saves of everyone but the team (the admin's save of "Partner-Abend" doesn't count).
    const [{ n: saves }] = (
      await db.query(
        `select count(*)::int as n from public.likes l
          where l.created_at >= date_trunc('week', now() at time zone 'Europe/Berlin') at time zone 'Europe/Berlin'
            and l.user_id not in (select u.id from auth.users u join public.admins a on a.email = lower(u.email))`,
      )
    ).rows;
    assert.equal(weeks[0].saves, saves);
    assert.ok(weeks[0].vouchers >= 1);
    assert.ok(weeks[0].views >= 4);
    // Mia saved something last week and again this week: she is returning.
    assert.ok(weeks[0].returning_people >= 1);
    assert.ok(weeks[1].active >= 1);
    assert.ok(weeks[0].people_total >= weeks[1].people_total);
    assert.ok(weeks[0].companies_verified >= 1);

    // The live check reads the same rows with the service role.
    const service = await db.transaction(async (tx) => {
      await tx.exec('set local role service_role');
      return (await tx.query('select saves from public.beta_weeks(1)')).rows;
    });
    assert.deepEqual(service, [{ saves }]);
  });

  it('lets the team publish events for organizers without an account', async () => {
    for (const user of [null, mia, unconfirmed, bar]) {
      await fails(as(user, 'select public.admin_create_organizer($1)', ['Sing Circle']), PERMISSION_DENIED);
      await fails(as(user, 'select * from public.admin_team_organizers()'), PERMISSION_DENIED);
    }
    await fails(as(admin, 'select public.admin_create_organizer($1)', ['  ']), INVALID_PARAMETER);
    const [{ id: sing }] = await call(admin, 'select public.admin_create_organizer($1, $2, $3, $4) as id', [
      ' Sing Circle ',
      ' Hello@SingCircle.de ',
      '',
      'LEGAL Club, München',
    ]);
    await fails(as(admin, 'select public.admin_create_organizer($1)', ['sing circle']), UNIQUE_VIOLATION);
    const [org] = (await db.query('select * from public.organizers where id = $1', [sing])).rows;
    assert.equal(org.name, 'Sing Circle');
    assert.equal(org.email, 'hello@singcircle.de');
    assert.equal(org.phone, null);
    assert.equal(org.owner_id, null);
    assert.equal(org.team_managed, true);
    assert.equal(org.verification_status, 'verified');
    // Not a company account: not in Unternehmen or Partner.
    assert.ok(!(await call(admin, 'select organizer_id from public.admin_companies()')).some((c) => c.organizer_id === sing));
    assert.ok(!(await call(admin, 'select organizer_id from public.admin_partner_numbers(0)')).some((r) => r.organizer_id === sing));

    // Only the team publishes under it, and the team only under its own organizers.
    await fails(createEvent(mia, { title: 'Fremd', organizer_id: sing }), PERMISSION_DENIED);
    await fails(createEvent(bar, { title: 'Fremd', organizer_id: sing }), PERMISSION_DENIED);
    await fails(createEvent(unconfirmed, { title: 'Fremd', organizer_id: sing }), PERMISSION_DENIED);
    await fails(createEvent(admin, { title: 'Sample', organizer_id: SEED.clubN }), PERMISSION_DENIED);
    await fails(createEvent(admin, { title: 'Bar', organizer_id: barOrganizer }), PERMISSION_DENIED);
    const evening = await createEvent(admin, { title: 'Sing Circle Abend', organizer_id: sing, starts_on: '2099-12-10' });
    const card = await cardOf(null, evening);
    assert.equal(card.organizer_id, sing);
    assert.equal(card.organizer_name, 'Sing Circle');
    assert.equal(card.organizer_verified, true);

    // The creator changes it; nobody else does, and it can't move to a sample organizer.
    await as(admin, 'update public.events set title = $2 where id = $1', [evening, 'Sing Circle Weihnachtsabend']);
    assert.equal((await cardOf(null, evening)).title, 'Sing Circle Weihnachtsabend');
    await as(mia, 'update public.events set title = $2 where id = $1', [evening, 'Weg']);
    assert.equal((await cardOf(null, evening)).title, 'Sing Circle Weihnachtsabend');
    await fails(as(admin, 'update public.events set organizer_id = $2 where id = $1', [evening, SEED.clubN]), PERMISSION_DENIED);
    // Nobody may flip the flag from the app.
    await fails(as(admin, 'update public.organizers set team_managed = true where id = $1', [barOrganizer]), PERMISSION_DENIED);

    const [listed] = (await call(admin, 'select * from public.admin_team_organizers()')).filter((o) => o.organizer_id === sing);
    assert.equal(listed.name, 'Sing Circle');
    assert.equal(listed.address, 'LEGAL Club, München');
    assert.equal(listed.events, 1);
    assert.equal(listed.upcoming_events, 1);

    // The team's events for these organizers count in the scorecard (other team events don't).
    await db.query(`update public.events set starts_on = (now() at time zone 'Europe/Berlin')::date where id = $1`, [evening]);
    const before = await call(admin, 'select events, organizers_active from public.admin_beta_weeks(1)');
    await createEvent(admin, { title: 'Privat', starts_on: (await db.query(`select (now() at time zone 'Europe/Berlin')::date::text as d`)).rows[0].d });
    const after = await call(admin, 'select events, organizers_active from public.admin_beta_weeks(1)');
    assert.deepEqual(after, before);
    const [{ n }] = (
      await db.query(
        `select count(*)::int as n from public.events e join public.organizers o on o.id = e.organizer_id
          where o.team_managed and e.starts_on = (now() at time zone 'Europe/Berlin')::date`,
      )
    ).rows;
    assert.ok(n >= 1 && before[0].events >= n);

    // The team corrects the organizer's details; the event shows the new name.
    const update = 'select public.admin_update_organizer($1, $2, $3, $4, $5)';
    for (const user of [null, mia, unconfirmed, bar]) {
      await fails(as(user, update, [sing, 'Weg', null, null, null]), PERMISSION_DENIED);
    }
    await fails(as(admin, update, [sing, ' ', null, null, null]), INVALID_PARAMETER);
    await fails(as(admin, update, [SEED.clubN, 'Club N', null, null, null]), PERMISSION_DENIED);
    await fails(as(admin, update, [barOrganizer, 'Bar', null, null, null]), PERMISSION_DENIED);
    const [{ id: other }] = await call(admin, 'select public.admin_create_organizer($1) as id', ['Chorwerk']);
    await fails(as(admin, update, [other, 'SING CIRCLE', null, null, null]), UNIQUE_VIOLATION);
    await call(admin, update, [sing, ' Sing Circle München ', ' Team@SingCircle.de ', ' 089 123 ', '']);
    const [changed] = (await db.query('select * from public.organizers where id = $1', [sing])).rows;
    assert.equal(changed.name, 'Sing Circle München');
    assert.equal(changed.email, 'team@singcircle.de');
    assert.equal(changed.phone, '089 123');
    assert.equal(changed.address, null);
    assert.equal(changed.team_managed, true);
    assert.equal(changed.verification_status, 'verified');
    assert.equal((await cardOf(null, evening)).organizer_name, 'Sing Circle München');
    // Its own name again (other letters' case) is fine.
    await call(admin, update, [sing, 'sing circle münchen', null, null, null]);
    const sample = (await db.query('select name from public.organizers where id = $1', [SEED.clubN])).rows[0].name;
    assert.notEqual(sample, 'Club N');

    // The team sets its logo: uploaded into team/<organizer>/ in `logos`, then linked.
    const logo = `team/${sing}/logo-1.jpg`;
    const setLogo = 'select public.admin_set_organizer_logo($1, $2) as old';
    for (const user of [mia, unconfirmed, bar]) {
      await fails(as(user, 'insert into storage.objects (bucket_id, name) values ($1, $2)', ['logos', `team/${sing}/x.jpg`]), PERMISSION_DENIED);
      await fails(as(user, setLogo, [sing, null]), PERMISSION_DENIED);
    }
    await as(admin, 'insert into storage.objects (bucket_id, name) values ($1, $2)', ['logos', logo]);
    // Only an uploaded file in this organizer's team folder, only for team organizers.
    await fails(as(admin, setLogo, [sing, `team/${sing}/fehlt.jpg`]), INVALID_PARAMETER);
    await fails(as(admin, setLogo, [other, logo]), INVALID_PARAMETER);
    await fails(as(admin, setLogo, [sing, `team/${sing}/../${other}/logo-1.jpg`]), INVALID_PARAMETER);
    await fails(as(admin, setLogo, [SEED.clubN, null]), PERMISSION_DENIED);
    await fails(as(admin, setLogo, [barOrganizer, null]), PERMISSION_DENIED);
    assert.deepEqual(await call(admin, setLogo, [sing, logo]), [{ old: null }]);
    assert.equal((await cardOf(null, evening)).organizer_logo_url, logo);
    assert.equal((await call(admin, 'select logo_url from public.admin_team_organizers() where organizer_id = $1', [sing]))[0].logo_url, logo);
    // A second team member replaces it and deletes the old file; others can't touch the folder.
    await db.query(`insert into public.admins (email) values ('logo-team@example.com')`);
    const second = await signUp('logo-team@example.com', { first_name: 'L', last_name: 'T', username: 'logo_team' });
    await db.query('update auth.users set email_confirmed_at = now() where id = $1', [second]);
    await as(second, 'insert into storage.objects (bucket_id, name) values ($1, $2)', ['logos', `team/${sing}/logo-2.jpg`]);
    assert.deepEqual(await call(second, setLogo, [sing, `team/${sing}/logo-2.jpg`]), [{ old: logo }]);
    assert.equal(await affected(mia, 'delete from storage.objects where name = $1', [logo]), 0);
    assert.equal(await affected(second, 'delete from storage.objects where name = $1', [logo]), 1);
    assert.equal(await affected(second, 'delete from storage.objects where name = $1', [`${mia}/me.jpg`]), 0);
    assert.deepEqual(await call(admin, setLogo, [sing, null]), [{ old: `team/${sing}/logo-2.jpg` }]);
    assert.equal((await cardOf(null, evening)).organizer_logo_url, null);

    // The creator deletes it like any own event.
    await as(admin, 'delete from public.events where id = $1', [evening]);
    assert.equal(await cardOf(null, evening), undefined);
  });

  it('adds partner events from the list once, only for the service role', async () => {
    const list = JSON.stringify([
      {
        id: '11111111-2222-3333-4444-555555555555', organizer: 'Testwerkstatt', organizer_email: 'Info@Testwerkstatt.de',
        organizer_address: 'Teststraße 7, 80331 München', title: 'Testsession', tagline: '', description: 'Offene Session.',
        category: 'musik', starts_on: '2099-01-11', start_time: '20:30', end_time: null, venue: 'Testwerkstatt',
        district: 'Altstadt', city: 'München', address: 'Teststraße 7, 80331 München', latitude: 48.13, longitude: 11.57,
        prices: [{ label: 'Eintritt', amount: 0 }], website: 'https://example.org/session', cover: 'bundled:concert',
      },
      {
        id: '11111111-2222-3333-4444-666666666666', organizer: 'Bar Admin', organizer_email: 'kontakt@bar-admin.de',
        organizer_address: null, title: 'Hat ein Konto', tagline: '', description: 'x', category: 'party',
        starts_on: '2099-01-12', start_time: '20:30', end_time: null, venue: 'Bar', district: '', city: 'München',
        address: 'Platz 2, München', latitude: 48.13, longitude: 11.57, prices: [], website: null, cover: 'bundled:party',
      },
    ]);
    const add = 'select public.add_partner_events($1::text::jsonb) as added';
    for (const user of [null, mia, admin]) await fails(as(user, add, [list]), PERMISSION_DENIED);

    assert.equal((await db.query(add, [list])).rows[0].added, 1); // the company with an account is left alone
    const card = await cardOf(null, '11111111-2222-3333-4444-555555555555');
    assert.equal(card.organizer_name, 'Testwerkstatt');
    assert.equal(card.organizer_verified, true);
    assert.equal(card.organizer_team_managed, true);
    assert.ok(card.created_by); // not a "Beispiel" event
    assert.equal(card.media[0].url, 'bundled:concert');

    // Again, after the team changed it and with another id: nothing is added or overwritten.
    await as(admin, `update public.events set title = 'Neuer Titel' where id = $1`, [card.id]);
    assert.equal((await db.query(add, [list])).rows[0].added, 0);
    assert.equal((await db.query(add, [list.replace('555555555555', '777777777777')])).rows[0].added, 0);
    assert.equal((await cardOf(null, card.id)).title, 'Neuer Titel');
    await as(admin, 'delete from public.events where id = $1', [card.id]);
    await db.query(`delete from public.organizers where name = 'Testwerkstatt'`);
  });

  it('adds the events of the partner migrations', async () => {
    const files = readdirSync(join(SUPABASE, 'migrations')).filter((f) => f.endsWith('_partner_events.sql') && !f.endsWith('_add_partner_events.sql'));
    assert.ok(files.length > 0);
    await db.exec('begin');
    try {
      for (const file of files) {
        const sql = read(SUPABASE, 'migrations', file);
        const expected = [...sql.matchAll(/"id":"/g)].length;
        const [result] = (await db.exec(sql)).slice(-1);
        assert.equal(result.rows[0].add_partner_events, expected, file);
      }
    } finally {
      await db.exec('rollback');
    }
  });

  it('lets every team member change and delete the events of the team organizers', async () => {
    await db.query(`insert into public.admins (email) values ('zweites-team@example.com')`);
    const second = await signUp('zweites-team@example.com', { first_name: 'Zwei', last_name: 'T', username: 'zweites_team' });
    await db.query('update auth.users set email_confirmed_at = now() where id = $1', [second]);
    const [{ id: org }] = await call(admin, 'select public.admin_create_organizer($1) as id', ['Geteilter Abend']);
    const shared = await createEvent(admin, { title: 'Geteilt', organizer_id: org, starts_on: '2099-12-11' });
    await as(admin, `insert into public.deals (event_id, title, code) values ($1, 'Freigetränk', 'TEAM')`, [shared]);
    const privat = await createEvent(admin, { title: 'Nur meins', starts_on: '2099-12-11' });

    // The app sees which events are the team's (and the team sees the voucher code).
    const card = await cardOf(second, shared);
    assert.equal(card.organizer_team_managed, true);
    assert.equal(card.deal.code, 'TEAM');
    assert.equal((await cardOf(null, shared)).deal.code, undefined);
    assert.equal((await cardOf(mia, shared)).deal.code, undefined);
    assert.equal((await cardOf(null, privat)).organizer_team_managed, false);
    assert.equal((await cardOf(null, SEED.theParty)).organizer_team_managed, false);

    // The second team member changes it, its deal and media; it stays the first member's event.
    await as(second, 'update public.events set title = $2 where id = $1', [shared, 'Geteilt, geändert']);
    assert.equal((await cardOf(null, shared)).title, 'Geteilt, geändert');
    assert.equal((await cardOf(null, shared)).created_by, admin);
    await as(second, `update public.deals set code = 'TEAM2' where event_id = $1`, [shared]);
    assert.equal((await cardOf(admin, shared)).deal.code, 'TEAM2');
    await as(second, `insert into public.event_media (event_id, url, position) values ($1, $2, 0)`, [shared, `${second}/cover.jpg`]);
    assert.equal((await cardOf(null, shared)).media.length, 1);
    await as(second, 'delete from public.event_media where event_id = $1', [shared]);
    assert.equal((await cardOf(null, shared)).media.length, 0);
    await fails(as(second, 'update public.events set organizer_id = $2 where id = $1', [shared, SEED.clubN]), PERMISSION_DENIED);
    await fails(as(second, 'update public.events set organizer_id = $2 where id = $1', [shared, barOrganizer]), PERMISSION_DENIED);

    // Nobody else does: other people, companies, and the team on private, sample or company events.
    for (const user of [mia, unconfirmed, bar, null]) {
      await as(user, 'update public.events set title = $2 where id = $1', [shared, 'Weg']).catch(() => undefined);
      await as(user, 'delete from public.events where id = $1', [shared]).catch(() => undefined);
      await as(user, `update public.deals set code = 'WEG' where event_id = $1`, [shared]).catch(() => undefined);
      await fails(as(user, `insert into public.event_media (event_id, url) values ($1, 'x.jpg')`, [shared]), PERMISSION_DENIED);
    }
    assert.equal((await cardOf(null, shared)).title, 'Geteilt, geändert');
    assert.equal((await cardOf(admin, shared)).deal.code, 'TEAM2');
    await as(second, 'update public.events set title = $2 where id = $1', [privat, 'Weg']);
    await as(second, 'delete from public.events where id = $1', [privat]);
    assert.equal((await cardOf(null, privat)).title, 'Nur meins');
    assert.equal((await cardOf(second, privat)).organizer_team_managed, false);
    await fails(as(second, `insert into public.event_media (event_id, url) values ($1, 'x.jpg')`, [privat]), PERMISSION_DENIED);
    await fails(as(second, `insert into public.deals (event_id, title, code) values ($1, 'X', 'X')`, [privat]), PERMISSION_DENIED);
    await as(second, 'delete from public.events where id = $1', [SEED.theParty]);
    assert.ok(await cardOf(null, SEED.theParty));

    // The second member deletes it; the deal goes with it.
    await as(second, 'delete from public.events where id = $1', [shared]);
    assert.equal(await cardOf(null, shared), undefined);
    assert.equal((await db.query('select count(*)::int as n from public.deals where event_id = $1', [shared])).rows[0].n, 0);
    await as(admin, 'delete from public.events where id = $1', [privat]);
  });

  it('hands the team organizer events to another team member when one deletes the account', async () => {
    await db.query(`insert into public.admins (email) values ('geht-bald@example.com')`);
    const leaving = await signUp('geht-bald@example.com', { first_name: 'Geht', last_name: 'B', username: 'geht_bald' });
    await db.query('update auth.users set email_confirmed_at = now() where id = $1', [leaving]);
    const [{ id: org }] = await call(admin, 'select public.admin_create_organizer($1) as id', ['Abschiedschor']);
    const evening = await createEvent(leaving, { title: 'Bleibt', organizer_id: org, starts_on: '2099-12-12' });
    const own = await createEvent(leaving, { title: 'Nur meins', starts_on: '2099-12-12' });
    await as(leaving, 'insert into public.event_media (event_id, url, position) values ($1, $2, 0)', [evening, `${leaving}/cover-team.jpg`]);
    await as(leaving, 'insert into public.event_media (event_id, url, position) values ($1, $2, 0)', [own, `${leaving}/cover-own.jpg`]);
    await as(leaving, `insert into public.deals (event_id, title, code) values ($1, 'Freigetränk', 'BLEIBT')`, [evening]);

    // The app keeps only the team event's files when it empties the folders.
    const keep = async (user) => (await rows(user, 'select url from public.prepare_account_deletion() as url')).map((r) => r.url);
    assert.deepEqual(await keep(leaving), [`${leaving}/cover-team.jpg`]);
    assert.deepEqual(await keep(mia), []);
    await fails(as(null, 'select public.prepare_account_deletion()'), PERMISSION_DENIED);

    // Nobody left on the team to take over: refused before anything is deleted.
    const others = (await db.query(`delete from public.admins where email <> 'geht-bald@example.com' returning email`)).rows;
    try {
      await fails(as(leaving, 'select public.prepare_account_deletion()'), '55000');
      await fails(as(leaving, 'select public.delete_my_account()'), '55000');
    } finally {
      for (const { email } of others) await db.query('insert into public.admins (email) values ($1)', [email]);
    }
    assert.equal((await db.query('select count(*)::int as n from auth.users where id = $1', [leaving])).rows[0].n, 1);

    await rows(leaving, 'select public.delete_my_account()');
    assert.equal((await db.query('select count(*)::int as n from auth.users where id = $1', [leaving])).rows[0].n, 0);
    // The organizer's event stays, with its photo and deal, now under the longest-standing member.
    const card = await cardOf(admin, evening);
    assert.equal(card.title, 'Bleibt');
    assert.equal(card.created_by, admin);
    assert.deepEqual(card.media.map((m) => m.url), [`${leaving}/cover-team.jpg`]);
    assert.equal(card.deal.code, 'BLEIBT');
    // The member's own event goes as before.
    assert.equal(await cardOf(null, own), undefined);
    // The new creator changes and deletes it like any own event.
    await as(admin, 'update public.events set title = $2 where id = $1', [evening, 'Bleibt, geändert']);
    assert.equal((await cardOf(null, evening)).title, 'Bleibt, geändert');

    // The helpers are not callable from the app.
    for (const fn of ['public.team_successor(uuid)', 'public.has_team_organizer_events(uuid)']) {
      for (const role of ['anon', 'authenticated']) {
        const [{ ok }] = (await db.query(`select has_function_privilege($1, $2, 'execute') as ok`, [role, fn])).rows;
        assert.equal(ok, false, `${role} ${fn}`);
      }
    }
    await as(admin, 'delete from public.events where id = $1', [evening]);
  });

  it('hands a team organizer over to its own company account', async () => {
    const [{ id: org }] = await call(admin, 'select public.admin_create_organizer($1, $2) as id', ['Übergabe Chor', 'chor@uebergabe.de']);
    const logo = `team/${org}/logo.jpg`;
    await as(admin, 'insert into storage.objects (bucket_id, name) values ($1, $2)', ['logos', logo]);
    await call(admin, 'select public.admin_set_organizer_logo($1, $2)', [org, logo]);
    const evening = await createEvent(admin, { title: 'Chorabend', organizer_id: org, starts_on: '2099-12-13' });
    const cover = `${admin}/chor-cover.jpg`;
    await as(admin, 'insert into storage.objects (bucket_id, name) values ($1, $2)', ['event-media', cover]);
    await as(admin, 'insert into public.event_media (event_id, url, position) values ($1, $2, 0)', [evening, cover]);
    await as(admin, `insert into public.deals (event_id, title, code) values ($1, 'Freigetränk', 'CHOR')`, [evening]);
    const listed = async () => (await call(admin, 'select * from public.admin_team_organizers() where organizer_id = $1', [org]))[0];
    assert.equal((await listed()).account_organizer_id, null);

    // The organizer signs up as a company with the same address; nothing happens until it is confirmed.
    const company = await signUp('Chor@Uebergabe.de', { account_type: 'company', org_name: 'Übergabe Chor e.V.', phone: '089 77' });
    const [{ id: own }] = (await db.query('select id from public.organizers where owner_id = $1', [company])).rows;
    assert.equal((await listed()).account_organizer_id, null);
    const handOver = 'select public.admin_hand_over_organizer($1, $2) as id';
    await fails(as(admin, handOver, [org, 'chor@uebergabe.de']), NO_DATA_FOUND);
    await db.query('update auth.users set email_confirmed_at = now() where id = $1', [company]);
    const match = await listed();
    assert.equal(match.account_organizer_id, own);
    // The owner e-mail about the new company names the team organizer it matches.
    const mailed = await db.transaction(async (tx) => {
      await tx.exec('set local role service_role');
      return (await tx.query('select * from public.claim_company_notifications(100)')).rows;
    });
    assert.equal(mailed.find((c) => c.organizer_id === own)?.team_organizer_name, 'Übergabe Chor');
    assert.ok(mailed.filter((c) => c.organizer_id !== own).every((c) => c.team_organizer_name === null));
    assert.equal(match.account_name, 'Übergabe Chor e.V.');
    assert.equal(match.account_email, 'chor@uebergabe.de');

    // Before the hand-over, the company posted an event of its own, and someone blocked it.
    const ownEvent = await createEvent(company, { title: 'Eigenes Konzert', organizer_id: own, starts_on: '2099-12-14' });
    await as(mia, `insert into public.hidden_content (target_type, target_id) values ('organizer', $1)`, [own]);
    await rows(mia, `select public.report_content('organizer', $1, 'other')`, [own]);
    const [{ id: report }] = (await db.query(`select id from public.reports where target_type = 'organizer' and target_id = $1`, [own])).rows;

    // Only the team, only team organizers, only confirmed company accounts.
    for (const user of [null, mia, bar, company]) {
      await fails(as(user, handOver, [org, 'chor@uebergabe.de']), PERMISSION_DENIED);
    }
    await fails(as(admin, handOver, [SEED.clubN, 'chor@uebergabe.de']), PERMISSION_DENIED);
    await fails(as(admin, handOver, [barOrganizer, 'chor@uebergabe.de']), PERMISSION_DENIED);
    await fails(as(admin, handOver, [org, 'mia-admin@example.com']), NO_DATA_FOUND);
    await fails(as(admin, handOver, [org, 'nirgends@example.com']), NO_DATA_FOUND);

    assert.deepEqual(await call(admin, handOver, [org, ' CHOR@uebergabe.de ']), [{ id: org }]);
    const [after] = (await db.query('select * from public.organizers where id = $1', [org])).rows;
    assert.equal(after.owner_id, company);
    assert.equal(after.team_managed, false);
    assert.equal(after.verification_status, 'verified');
    assert.equal(after.name, 'Übergabe Chor e.V.');
    assert.equal(after.email, 'chor@uebergabe.de');
    assert.equal(after.phone, '089 77');
    assert.equal(after.logo_url, logo);
    // The sign-up organizer is gone; its event, report and block moved along.
    assert.equal((await db.query('select count(*)::int as n from public.organizers where id = $1', [own])).rows[0].n, 0);
    assert.equal((await cardOf(null, ownEvent)).organizer_id, org);
    assert.equal((await db.query('select target_id from public.reports where id = $1', [report])).rows[0].target_id, org);
    assert.deepEqual(
      (await rows(mia, `select target_id from public.hidden_content where target_type = 'organizer'`)).map((r) => r.target_id),
      [org],
    );
    // No longer in Veranstalter, now in Unternehmen.
    assert.equal(await listed(), undefined);
    assert.ok((await call(admin, 'select organizer_id from public.admin_companies()')).some((c) => c.organizer_id === org));
    await fails(as(admin, handOver, [org, 'chor@uebergabe.de']), PERMISSION_DENIED);

    // The company owns the team's event now: changes it, sees its code, copies its photo, deletes it.
    const card = await cardOf(company, evening);
    assert.equal(card.created_by, company);
    assert.equal(card.organizer_team_managed, false);
    assert.equal(card.organizer_name, 'Übergabe Chor e.V.');
    assert.equal(card.deal.code, 'CHOR');
    await as(company, 'update public.events set title = $2 where id = $1', [evening, 'Chorabend, neu']);
    assert.equal((await cardOf(null, evening)).title, 'Chorabend, neu');
    assert.equal((await rows(company, 'select name from storage.objects where name = $1', [cover])).length, 1);
    assert.equal((await rows(mia, 'select name from storage.objects where name = $1', [cover])).length, 0);
    // The team no longer can.
    await as(admin, 'update public.events set title = $2 where id = $1', [evening, 'Weg']);
    assert.equal((await cardOf(null, evening)).title, 'Chorabend, neu');
    assert.equal((await cardOf(admin, evening)).deal.code, undefined);

    // The team member who uploaded the photo keeps it when deleting the account.
    const keep = (await rows(admin, 'select url from public.prepare_account_deletion() as url')).map((r) => r.url);
    assert.ok(keep.includes(cover));

    await as(company, 'delete from public.events where id = any($1)', [[evening, ownEvent]]);
    assert.equal(await cardOf(null, evening), undefined);
    for (const role of ['anon', 'authenticated']) {
      const [{ ok }] = (await db.query(`select has_function_privilege($1, 'public.company_account_by_email(text)', 'execute') as ok`, [role])).rows;
      assert.equal(ok, false, role);
    }
  });

  it('counts funnel steps once per visit, anonymously, without the team', async () => {
    const step = (user, name, visit, platform = 'web') =>
      as(user, 'select public.track_app_step($1, $2, $3)', [name, visit, platform]);
    const v1 = '11111111-1111-4111-8111-111111111111';
    const v2 = '22222222-2222-4222-8222-222222222222';
    const v3 = '33333333-3333-4333-8333-333333333333';
    await step(null, 'app_open', v1);
    await step(null, 'app_open', v1); // repeat in the same visit
    await step(null, 'event_open', v1);
    await step(mia, 'app_open', v2, 'ios');
    await step(mia, 'event_save', v2, 'ios');
    await step(null, 'unknown_step', v1);
    await step(null, 'app_open', null);
    await step(admin, 'app_open', v3); // the team is not counted
    await step(null, 'signup_start', v3, 'windows'); // unknown platform → web
    await step(null, 'signup_details', v2, 'android'); // the sign-up's parts count too
    const saved = (await db.query('select visit, step, platform, signed_in from public.app_steps order by id')).rows;
    assert.deepEqual(
      saved.map(({ step: s, platform, signed_in }) => [s, platform, signed_in]),
      [
        ['app_open', 'web', false],
        ['event_open', 'web', false],
        ['app_open', 'ios', true],
        ['event_save', 'ios', true],
        ['signup_start', 'web', false],
        ['signup_details', 'android', false],
      ],
    );
    const { rows: columns } = await db.query(
      `select column_name from information_schema.columns where table_schema = 'public' and table_name = 'app_steps'`,
    );
    assert.equal(columns.some((c) => /user|email|ip|event/.test(c.column_name)), false);

    // Closed to everyone but the service role; only the team reads the counts.
    await fails(as(null, 'select * from public.app_steps'), PERMISSION_DENIED);
    await fails(as(mia, 'select * from public.app_steps'), PERMISSION_DENIED);
    await fails(as(mia, `insert into public.app_steps (visit, step, platform) values ('${v1}', 'event_save', 'web')`), PERMISSION_DENIED);
    for (const user of [null, mia, unconfirmed]) {
      await fails(as(user, 'select * from public.admin_funnel(7)'), PERMISSION_DENIED);
    }
    const funnel = await call(admin, 'select step, visits::int, web::int from public.admin_funnel(7)');
    assert.deepEqual(funnel, [
      { step: 'app_open', visits: 2, web: 1 },
      { step: 'onboarding_done', visits: 0, web: 0 },
      { step: 'event_open', visits: 1, web: 1 },
      { step: 'event_save', visits: 1, web: 0 },
      { step: 'signup_start', visits: 1, web: 1 },
      { step: 'signup_details', visits: 1, web: 0 },
      { step: 'signup_code_sent', visits: 0, web: 0 },
      { step: 'signup_done', visits: 0, web: 0 },
      { step: 'voucher_claim', visits: 0, web: 0 },
      { step: 'event_create', visits: 0, web: 0 },
    ]);

    // Old rows leave the count and are deleted with the next step.
    await db.query(`update public.app_steps set created_at = now() - interval '10 days' where visit = $1`, [v1]);
    assert.equal((await call(admin, 'select visits::int from public.admin_funnel(7) limit 1'))[0].visits, 1);
    assert.equal((await call(admin, 'select visits::int from public.admin_funnel(30) limit 1'))[0].visits, 2);
    await db.query(`update public.app_steps set created_at = now() - interval '181 days' where visit = $1`, [v1]);
    await step(null, 'onboarding_done', v3);
    assert.equal((await db.query('select count(*)::int as n from public.app_steps where visit = $1', [v1])).rows[0].n, 0);
  });
});
