// Link previews for single events (https://hyveup.de/event/<id>), organizer profiles
// (https://hyveup.de/organizer/<id>) and the company sign-up link (https://hyveup.de/veranstalter).
//
// WhatsApp, iMessage, Telegram, Instagram & co. don't run the app's JavaScript, so without this
// every shared event shows the same generic hyve up card. vercel.json sends only those preview
// bots (matched by user agent) to `api/event-preview.js`, which answers with a tiny HTML page that
// carries the event's own title, date, place and photo. People never reach this code: their
// browser gets the app as before, so a failure here can at worst bring back the generic card.
//
// Plain CommonJS on purpose: Vercel runs it as a Node function without a build step, and Jest
// tests it directly (__tests__/event-preview.test.ts). Files starting with "_" are not functions.

// Public by design (row-level security protects the data); the same defaults as
// scripts/vercel-build.sh. Values set in the Vercel project settings win.
const DEFAULT_SUPABASE_URL = 'https://cgdslqefwhxfoqtcrktp.supabase.co';
const DEFAULT_SUPABASE_KEY = 'sb_publishable_AiY_nsJ1HhNORSghCeOlKg_ZkQWzUWh';
const SITE = 'https://hyveup.de';

const GENERIC = {
  title: 'hyve up · Was geht heute in München?',
  description: 'Partys, Konzerte und Workshops in München auf einer Karte, mit Deals wie einem Freigetränk.',
  image: `${SITE}/og-image.jpg`,
  imageWidth: 1200,
  imageHeight: 630,
};

// The photos (and the sample organizer's logo) that ship with the app (`bundled:<name>` in the database). scripts/vercel-build.sh
// copies them to dist/og/ so preview bots can load them.
const BUNDLED_PHOTOS = ['party', 'concert', 'workshop', 'dancing', 'club-n'];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Organizer ids: a company's organizer (uuid) or a person who posts events (`user:<uuid>`).
const ORGANIZER_ID = /^(user:)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The direct company sign-up link from the outreach mails (src/app/veranstalter.tsx).
const VERANSTALTER = {
  title: 'hyve up für Veranstalter · Deine Events in München, kostenlos',
  description:
    'Trag Partys, Konzerte und Workshops kostenlos ein, biete einen Deal wie ein Freigetränk an und sieh, wie oft deine Events aufgerufen, gespeichert und eingelöst werden.',
  image: GENERIC.image,
  imageWidth: GENERIC.imageWidth,
  imageHeight: GENERIC.imageHeight,
  imageAlt: 'hyve up: Events in München auf einer Karte, mit Deals.',
};

const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const MONTHS = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** "Sa, 28. Nov. · 22:00 Uhr" from `2026-11-28` and `22:00:00`; parts that are missing are left out. */
function formatWhen(startsOn, startTime) {
  const parts = [];
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startsOn || '');
  if (m) {
    const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    parts.push(`${WEEKDAYS[date.getUTCDay()]}, ${Number(m[3])}. ${MONTHS[Number(m[2]) - 1]}`);
  }
  const t = /^(\d{2}):(\d{2})/.exec(startTime || '');
  if (t) parts.push(`${t[1]}:${t[2]} Uhr`);
  return parts.join(' · ');
}

function shorten(text, max) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–-]+$/, '')}…`;
}

/** The public URL of a stored media path, as in src/api/supabase-map.ts (`storageUrl`). */
function imageUrl(url, supabaseUrl, bucket = 'event-media') {
  if (!url) return undefined;
  if (url.startsWith('bundled:')) {
    const name = url.slice('bundled:'.length);
    return BUNDLED_PHOTOS.includes(name) ? `${SITE}/og/${name}.jpg` : undefined;
  }
  if (/^https:\/\//.test(url)) return url;
  if (/^http:\/\//.test(url)) return undefined; // previews refuse mixed content
  return `${supabaseUrl.replace(/\/+$/, '')}/storage/v1/object/public/${bucket}/${url.replace(/^\/+/, '')}`;
}

/** Title, description and picture for one row of `event_cards`. */
function eventPreview(row, supabaseUrl) {
  const sample = !row.created_by; // the same rule as the app's "Beispiel" pill
  const place = [row.venue, row.district].filter(Boolean).join(', ');
  const lead = [formatWhen(row.starts_on, row.start_time), place].filter(Boolean).join(' · ');
  const extras = [];
  if (row.deal && row.deal.title) extras.push(`Deal: ${row.deal.title}`);
  if (row.tagline) extras.push(row.tagline);
  else if (row.description) extras.push(row.description);
  const description = shorten([sample ? `Beispiel-Event · ${lead}` : lead, ...extras].filter(Boolean).join(' · '), 200);
  const photo = (row.media || [])
    .filter((m) => m && m.kind !== 'video')
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((m) => imageUrl(m.url, supabaseUrl))
    .find(Boolean);
  return {
    title: `${shorten(row.title, 90)} · hyve up`,
    description: description || GENERIC.description,
    image: photo || GENERIC.image,
    // Our own photos are 1080 px wide; uploads vary, so only the generic card states its size.
    imageWidth: photo ? undefined : GENERIC.imageWidth,
    imageHeight: photo ? undefined : GENERIC.imageHeight,
    imageAlt: row.title,
  };
}

/** The page the preview bot reads. `link` is where a person who lands here by mistake can go on. */
function previewHtml(preview, pageUrl, link, kind = 'event', linkText = 'In hyve up ansehen') {
  const meta = [
    ['property', 'og:type', 'website'],
    ['property', 'og:site_name', 'hyve up'],
    ['property', 'og:locale', 'de_DE'],
    ['property', 'og:url', pageUrl],
    ['property', 'og:title', preview.title],
    ['property', 'og:description', preview.description],
    ['property', 'og:image', preview.image],
    ['property', 'og:image:width', preview.imageWidth],
    ['property', 'og:image:height', preview.imageHeight],
    ['property', 'og:image:alt', preview.imageAlt || preview.title],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'description', preview.description],
    ['name', 'robots', 'noindex, nofollow'],
    ['name', 'hyveup-preview', kind],
  ]
    .filter(([, , value]) => value !== undefined && value !== null && value !== '')
    .map(([attr, key, value]) => `    <meta ${attr}="${key}" content="${escapeHtml(value)}" />`)
    .join('\n');
  return `<!DOCTYPE html>
<html lang="de">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(preview.title)}</title>
${meta}
    <link rel="canonical" href="${escapeHtml(pageUrl)}" />
  </head>
  <body style="font-family: sans-serif; margin: 32px 16px">
    <h1>${escapeHtml(preview.title)}</h1>
    <p>${escapeHtml(preview.description)}</p>
    <p><a href="${escapeHtml(link)}">${escapeHtml(linkText)}</a></p>
  </body>
</html>
`;
}

/**
 * Builds the preview for `/event/<id>`. Never throws: an unknown id, a removed event or a slow
 * database all give the generic card (status 200, so the bot still shows something).
 */
async function buildEventPreview(id, options = {}) {
  const env = options.env || process.env;
  const fetchImpl = options.fetch || fetch;
  const supabaseUrl = env.EXPO_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const key = env.EXPO_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_KEY;
  const valid = typeof id === 'string' && UUID.test(id);
  const pageUrl = valid ? `${SITE}/event/${id}` : SITE;
  // `?web=1` skips the bot rewrite in vercel.json, so a person always gets the app.
  const link = valid ? `${pageUrl}?web=1` : SITE;
  let preview = GENERIC;
  let found = false;
  if (valid) {
    try {
      const select = 'id,title,tagline,description,starts_on,start_time,venue,district,created_by,deal,media';
      const res = await fetchImpl(
        `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/event_cards?id=eq.${id}&select=${select}&limit=1`,
        {
          headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json' },
          signal: AbortSignal.timeout(options.timeoutMs ?? 3000),
        },
      );
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows[0] && rows[0].title) {
          preview = eventPreview(rows[0], supabaseUrl);
          found = true;
        }
      }
    } catch {
      // Slow or unreachable database: the generic card is better than no preview.
    }
  }
  return { found, html: previewHtml(preview, pageUrl, link), preview };
}

/** "2026-11-28": today's date in München, so the organizer card lists only events still to come. */
function todayInMunich(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/**
 * Title, description and picture for an organizer from its next events (rows of `event_cards`,
 * soonest first) and, when it has none coming up, its `organizers` row.
 */
function organizerPreview(name, logoUrl, rows, supabaseUrl) {
  const sample = rows.length > 0 && rows.every((r) => !r.created_by);
  const next = rows
    .slice(0, 3)
    .map((r) => {
      const when = formatWhen(r.starts_on, null);
      return when ? `${shorten(r.title, 50)} (${when})` : shorten(r.title, 50);
    })
    .join(', ');
  const lead = next ? `Nächste Events in München: ${next}` : 'Events in München auf hyve up, mit Karte und Deals.';
  const logo = logoUrl ? imageUrl(logoUrl, supabaseUrl.replace(/\/+$/, ''), 'logos') : undefined;
  const photo = rows
    .flatMap((r) => (r.media || []).filter((m) => m && m.kind !== 'video').sort((a, b) => (a.position ?? 0) - (b.position ?? 0)))
    .map((m) => imageUrl(m.url, supabaseUrl))
    .find(Boolean);
  const image = logo || photo;
  return {
    title: `${shorten(name, 90)} · hyve up`,
    description: shorten(sample ? `Beispiel-Veranstalter · ${lead}` : lead, 200),
    image: image || GENERIC.image,
    imageWidth: image ? undefined : GENERIC.imageWidth,
    imageHeight: image ? undefined : GENERIC.imageHeight,
    imageAlt: name,
  };
}

/**
 * Builds the preview for `/organizer/<id>`. Never throws: an unknown id or a slow database give
 * the generic card.
 */
async function buildOrganizerPreview(id, options = {}) {
  const env = options.env || process.env;
  const fetchImpl = options.fetch || fetch;
  const supabaseUrl = (env.EXPO_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/+$/, '');
  const key = env.EXPO_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_KEY;
  const valid = typeof id === 'string' && ORGANIZER_ID.test(id);
  const pageUrl = valid ? `${SITE}/organizer/${id}` : SITE;
  const link = valid ? `${pageUrl}?web=1` : SITE;
  const headers = { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json' };
  const get = async (path) => {
    const res = await fetchImpl(`${supabaseUrl}/rest/v1/${path}`, {
      headers,
      signal: AbortSignal.timeout(options.timeoutMs ?? 3000),
    });
    if (!res.ok) return [];
    const rows = await res.json();
    return Array.isArray(rows) ? rows : [];
  };
  let preview = GENERIC;
  let found = false;
  if (valid) {
    try {
      const today = todayInMunich(options.now);
      const select = 'title,starts_on,created_by,organizer_name,organizer_logo_url,media';
      const rows = await get(
        `event_cards?organizer_id=eq.${encodeURIComponent(id)}&starts_on=gte.${today}&order=starts_on.asc,start_time.asc&select=${select}&limit=3`,
      );
      let name = rows[0] && rows[0].organizer_name;
      let logo = rows[0] && rows[0].organizer_logo_url;
      if (!name && UUID.test(id)) {
        const org = (await get(`organizers?id=eq.${id}&select=name,logo_url&limit=1`))[0];
        if (org) {
          name = org.name;
          logo = org.logo_url;
        }
      }
      if (name) {
        preview = organizerPreview(name, logo, rows, supabaseUrl);
        found = true;
      }
    } catch {
      // Slow or unreachable database: the generic card is better than no preview.
    }
  }
  return { found, html: previewHtml(preview, pageUrl, link, 'organizer'), preview };
}

/** The card for the company sign-up link (no database needed). */
function buildVeranstalterPreview() {
  const pageUrl = `${SITE}/veranstalter`;
  return {
    found: true,
    html: previewHtml(VERANSTALTER, pageUrl, `${pageUrl}?web=1`, 'veranstalter', 'Jetzt kostenlos registrieren'),
    preview: VERANSTALTER,
  };
}

module.exports = {
  buildEventPreview,
  buildOrganizerPreview,
  buildVeranstalterPreview,
  organizerPreview,
  todayInMunich,
  VERANSTALTER,
  eventPreview, previewHtml, formatWhen, shorten, imageUrl, escapeHtml, BUNDLED_PHOTOS, GENERIC };
