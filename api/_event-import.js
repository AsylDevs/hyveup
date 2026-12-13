// "Von Website übernehmen" for the team's "Event eintragen" form (Verwaltung → Veranstalter).
//
// The team enters events for organizers without an account, with their okay, from the
// organizer's own website. Typing title, date, times, place and prices by hand takes minutes per
// event; most event pages carry them as schema.org `Event` data (JSON-LD, the data Google shows
// in its event results). This reads one page and returns those fields as a draft for the form.
// Nothing is saved here: the team member checks the draft and saves it like a typed event.
//
// Only the team may use it (checked with Supabase: `admin_team_organizers()` refuses everyone
// else), only public http(s) addresses are fetched (no private networks, at most 3 redirects,
// 6 seconds, 2 MB), and only the event fields go back, never the page itself. The page's picture
// (schema.org `image` or the link preview's `og:image`) comes back only as a link; the form shows it
// and the team takes it over with a second request (`{ image }`), only when the organizer allowed
// pictures (sentence C in `marketing/outreach/onboarding.md`). That request returns the picture's
// bytes (JPEG, PNG or WebP, at most 3 MB) so the app can scale and upload it like a picked photo.
//
// Plain CommonJS like `_event-preview.js`; tested in __tests__/event-import.test.ts.

const dns = require('node:dns').promises;
const net = require('node:net');

const DEFAULT_SUPABASE_URL = 'https://cgdslqefwhxfoqtcrktp.supabase.co';
const DEFAULT_SUPABASE_KEY = 'sb_publishable_AiY_nsJ1HhNORSghCeOlKg_ZkQWzUWh';

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 6000;
const MAX_DESCRIPTION = 1500;
// Events offered from one calendar page (each with its description: well under 100 kB).
const MAX_CHOICES = 30;
// Base64 makes 4 MB of it, under Vercel's 4.5 MB response limit.
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

class ImportError extends Error {
  constructor(message, status = 422) {
    super(message);
    this.status = status;
  }
}

// ---------------------------------------------------------------------------------------------
// Address checks

/** True for addresses that must never be fetched: loopback, private, link-local, CGNAT, multicast… */
function isPrivateAddress(address) {
  if (net.isIPv4(address)) {
    const [a, b] = address.split('.').map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  if (net.isIPv6(address)) {
    const lower = address.toLowerCase();
    const mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateAddress(mapped[1]);
    return (
      lower === '::' ||
      lower === '::1' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe8') ||
      lower.startsWith('fe9') ||
      lower.startsWith('fea') ||
      lower.startsWith('feb') ||
      lower.startsWith('ff') ||
      lower.startsWith('64:ff9b') ||
      lower.startsWith('::ffff:')
    );
  }
  return true;
}

/** The URL to fetch, or an ImportError with the German message for the form. */
function checkUrl(raw) {
  let text = typeof raw === 'string' ? raw.trim() : '';
  if (!text) throw new ImportError('Bitte füge den Link zur Event-Seite ein.', 400);
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) text = `https://${text}`;
  let url;
  try {
    url = new URL(text);
  } catch {
    throw new ImportError('Das ist kein gültiger Link.', 400);
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new ImportError('Bitte einen Link mit http:// oder https://.', 400);
  if (url.username || url.password) throw new ImportError('Das ist kein gültiger Link.', 400);
  if (url.port && url.port !== '80' && url.port !== '443') throw new ImportError('Diese Seite können wir nicht öffnen.', 400);
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (!host.includes('.') || host.endsWith('.local') || host.endsWith('.internal') || host === 'localhost') {
    throw new ImportError('Diese Seite können wir nicht öffnen.', 400);
  }
  if (net.isIP(host) && isPrivateAddress(host)) throw new ImportError('Diese Seite können wir nicht öffnen.', 400);
  url.hash = '';
  return url;
}

async function assertPublicHost(url, lookup) {
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(host)) {
    if (isPrivateAddress(host)) throw new ImportError('Diese Seite können wir nicht öffnen.', 400);
    return;
  }
  let addresses;
  try {
    addresses = await lookup(host, { all: true });
  } catch {
    throw new ImportError('Diese Seite gibt es nicht. Stimmt der Link?');
  }
  if (!addresses.length || addresses.some((a) => isPrivateAddress(a.address))) {
    throw new ImportError('Diese Seite können wir nicht öffnen.', 400);
  }
}

/** Fetches `start`, following redirects by hand and checking every target again. */
async function fetchPublic(start, accept, options = {}) {
  const fetchImpl = options.fetch || fetch;
  const lookup = options.lookup || dns.lookup;
  let url = start;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublicHost(url, lookup);
    let res;
    try {
      res = await fetchImpl(url.toString(), {
        redirect: 'manual',
        headers: {
          Accept: accept,
          'Accept-Language': 'de-DE,de;q=0.9,en;q=0.8',
          'User-Agent': 'Mozilla/5.0 (compatible; hyveup-event-import/1.0; +https://hyveup.de)',
        },
        signal: AbortSignal.timeout(options.timeoutMs ?? TIMEOUT_MS),
      });
    } catch {
      throw new ImportError('Die Seite hat nicht geantwortet. Bitte versuch es gleich noch einmal.', 502);
    }
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      url = checkUrl(new URL(res.headers.get('location'), url).toString());
      continue;
    }
    if (!res.ok) throw new ImportError(`Die Seite hat mit Fehler ${res.status} geantwortet.`, 502);
    return { res, url };
  }
  throw new ImportError('Die Seite leitet zu oft weiter.', 502);
}

/** Fetches the page's HTML. */
async function fetchPage(start, options = {}) {
  const { res, url } = await fetchPublic(start, 'text/html,application/xhtml+xml', options);
  const type = res.headers.get('content-type') || '';
  if (type && !/html|xml/i.test(type)) throw new ImportError('Unter diesem Link liegt keine Webseite.');
  return { html: await readLimited(res), url };
}

/** Fetches the page's picture: `{ type, data }` with the bytes as base64. */
async function fetchImage(start, options = {}) {
  const { res } = await fetchPublic(start, IMAGE_TYPES.join(',') + ';q=0.9', options);
  const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!IMAGE_TYPES.includes(type)) throw new ImportError('Das Bild der Seite ist kein JPEG, PNG oder WebP. Bitte lade es selbst hoch.');
  const declared = Number(res.headers.get('content-length') || 0);
  const tooBig = new ImportError('Das Bild der Seite ist größer als 3 MB. Bitte lade es selbst hoch.');
  if (declared > MAX_IMAGE_BYTES) throw tooBig;
  const bytes = await readBytes(res, MAX_IMAGE_BYTES, tooBig);
  if (!bytes.length) throw new ImportError('Das Bild der Seite ist leer. Bitte lade es selbst hoch.');
  return { type, data: bytes.toString('base64') };
}

/** The whole body, or `error` once it gets longer than `max` (a cut picture is useless). */
async function readBytes(res, max, error) {
  if (!res.body || typeof res.body.getReader !== 'function') {
    const all = Buffer.from(await res.arrayBuffer());
    if (all.length > max) throw error;
    return all;
  }
  const reader = res.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel().catch(() => {});
      throw error;
    }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks);
}

async function readLimited(res) {
  if (!res.body || typeof res.body.getReader !== 'function') {
    const text = await res.text();
    return text.slice(0, MAX_BYTES);
  }
  const reader = res.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
    if (size >= MAX_BYTES) {
      await reader.cancel().catch(() => {});
      break;
    }
  }
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
}

// ---------------------------------------------------------------------------------------------
// Parsing

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', eacute: 'é', egrave: 'è', ndash: '–', mdash: '—', hellip: '…', bdquo: '„', ldquo: '“', rdquo: '”', rsquo: '’', lsquo: '‘', euro: '€' };

function decodeEntities(text) {
  return String(text).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code) => {
    if (code[0] === '#') {
      const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : whole;
    }
    return ENTITIES[code] ?? whole;
  });
}

/** Plain text from a value that may hold HTML (descriptions often do). */
function plain(value) {
  if (typeof value !== 'string') return '';
  return decodeEntities(
    value
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/[ \t ]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function asArray(value) {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function typesOf(node) {
  return asArray(node && node['@type']).map((t) => String(t).replace(/^.*[/#]/, ''));
}

const isEvent = (node) => typesOf(node).some((t) => /Event$/.test(t));

/** Every object in the page's JSON-LD blocks (graphs and lists flattened). */
function jsonLdNodes(html) {
  const nodes = [];
  const re = /<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = re.exec(html))) {
    let data;
    try {
      data = JSON.parse(match[1].trim().replace(/^<!--|-->$/g, ''));
    } catch {
      continue;
    }
    const stack = [data];
    while (stack.length) {
      const item = stack.pop();
      // Reversed, so the nodes come out in the page's order ("the first full event wins").
      if (Array.isArray(item)) stack.push(...[...item].reverse());
      else if (item && typeof item === 'object') {
        nodes.push(item);
        if (item['@graph']) stack.push(item['@graph']);
      }
    }
  }
  return nodes;
}

function meta(html, name) {
  const re = new RegExp(`<meta\\b[^>]*(?:property|name)\\s*=\\s*["']${name}["'][^>]*>`, 'i');
  const tag = html.match(re);
  if (!tag) return '';
  const content = tag[0].match(/content\s*=\s*("([^"]*)"|'([^']*)')/i);
  return content ? decodeEntities(content[2] ?? content[3] ?? '').trim() : '';
}

/**
 * "2026-12-14T19:30:00+01:00" → day and time in München. Without an offset the time is taken as
 * written (local time); a date alone gives no time.
 */
function berlinDateTime(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  const m = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?\s*(Z|[+-]\d{2}:?\d{2})?)?$/i);
  if (!m) return null;
  const [, y, mo, d, h, mi, zone] = m;
  if (h == null) return { date: `${y}-${mo}-${d}`, time: null };
  if (!zone) return { date: `${y}-${mo}-${d}`, time: `${h}:${mi}` };
  const instant = new Date(`${y}-${mo}-${d}T${h}:${mi}:00${zone.toUpperCase() === 'Z' ? 'Z' : zone.replace(/^([+-]\d{2})(\d{2})$/, '$1:$2')}`);
  if (Number.isNaN(instant.getTime())) return null;
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Berlin',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(instant)
      .map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

function addressText(address) {
  if (!address) return '';
  if (typeof address === 'string') return plain(address);
  const a = asArray(address)[0];
  if (!a || typeof a !== 'object') return '';
  const street = plain(a.streetAddress || '');
  const city = [plain(a.postalCode || ''), plain(a.addressLocality || '')].filter(Boolean).join(' ');
  return [street, city].filter(Boolean).join(', ');
}

function placeOf(location) {
  const places = asArray(location).filter((l) => l && typeof l === 'object' && !typesOf(l).includes('VirtualLocation'));
  const place = places[0];
  if (!place) return typeof location === 'string' ? { venue: '', address: plain(location) } : { venue: '', address: '' };
  return { venue: plain(place.name || ''), address: addressText(place.address) };
}

function amountOf(value) {
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : null;
  if (typeof value !== 'string') return null;
  const text = value.replace(/[^\d.,]/g, '');
  if (!text) return null;
  // "12,50" and "1.234,50" (German) or "12.50" (English).
  const normalized = /,\d{1,2}$/.test(text) ? text.replace(/\./g, '').replace(',', '.') : text.replace(/,/g, '');
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}

function pricesOf(offers, isFree) {
  const out = [];
  for (const offer of asArray(offers)) {
    if (!offer || typeof offer !== 'object') continue;
    if (offer.priceCurrency && String(offer.priceCurrency).toUpperCase() !== 'EUR') continue;
    const amount = amountOf(offer.price ?? offer.lowPrice);
    if (amount == null) continue;
    const label = plain(offer.name || offer.category || '').slice(0, 40) || 'Ticket';
    if (!out.some((p) => p.label === label && p.amount === amount)) out.push({ label, amount });
    if (out.length === 4) break;
  }
  if (!out.length && (isFree === true || isFree === 'true' || isFree === 'True')) out.push({ label: 'Eintritt', amount: 0 });
  return out;
}

/** The app's category for a schema.org type or a keyword in the title (null: keep the form's). */
function categoryOf(types, title) {
  const t = types.join(' ');
  if (/MusicEvent/.test(t)) return /party|club|rave|techno|house|dj\b/i.test(title) ? 'party' : 'musik';
  if (/DanceEvent/.test(t)) return 'party';
  if (/FoodEvent/.test(t)) return 'kulinarik';
  if (/SportsEvent/.test(t)) return 'sport';
  if (/EducationEvent|CourseInstance/.test(t)) return 'bildung';
  if (/ChildrensEvent/.test(t)) return 'kinder';
  if (/BusinessEvent/.test(t)) return 'business';
  if (/TheaterEvent|ComedyEvent|ScreeningEvent|ExhibitionEvent|LiteraryEvent|VisualArtsEvent|Festival/.test(t)) return 'kultur';
  if (/\b(party|clubnacht|rave)\b/i.test(title)) return 'party';
  if (/\b(konzert|concert|jazz|live)\b/i.test(title)) return 'musik';
  if (/\b(workshop|kurs|seminar)\b/i.test(title)) return 'bildung';
  if (/\b(comedy|impro\w*|theater|theatre|kabarett|lesung|poetry slam)\b/i.test(title)) return 'kultur';
  return null;
}

/** Cancelled or past events are still returned; the form's own checks stop past dates. */
/** A picture link from schema.org (`"…"`, `["…"]`, `{ url }`, `{ contentUrl }`), as an absolute http(s) URL. */
function imageLink(value, pageUrl) {
  for (const item of asArray(value)) {
    const raw = typeof item === 'string' ? item : item && typeof item === 'object' ? item.url || item.contentUrl : '';
    if (typeof raw !== 'string' || !raw.trim() || raw.length > 2000) continue;
    try {
      const url = new URL(decodeEntities(raw.trim()), pageUrl);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.toString();
    } catch {
      // Not a link: try the next one.
    }
  }
  return null;
}

/** The link preview's picture (`og:image`, else `twitter:image`). */
function previewImage(html, pageUrl) {
  return imageLink(meta(html, 'og:image:secure_url') || meta(html, 'og:image') || meta(html, 'twitter:image'), pageUrl);
}

function draftFromEvent(node, pageUrl) {
  const title = plain(node.name || '').slice(0, 120);
  const start = berlinDateTime(node.startDate);
  const end = berlinDateTime(node.endDate);
  const { venue, address } = placeOf(node.location);
  const draft = {
    title,
    description: plain(node.description || '').slice(0, MAX_DESCRIPTION),
    date: start ? start.date : null,
    start: start ? start.time : null,
    // An end on a later day still gives the time ("bis 05:00" after a club night).
    end: end && end.time && start && start.time ? end.time : null,
    venue,
    address,
    prices: pricesOf(node.offers, node.isAccessibleForFree),
    website: typeof node.url === 'string' && /^https?:\/\//i.test(node.url) ? node.url : pageUrl,
    category: categoryOf(typesOf(node), title),
    cancelled: /Cancelled/i.test(String(node.eventStatus || '')),
    image: imageLink(node.image, pageUrl),
  };
  return draft;
}

function pickEvent(nodes) {
  const events = nodes.filter(isEvent).filter((n) => n.name || n.startDate);
  // A page about one event can also list "more events" further down: the first full one wins.
  return events.find((n) => n.name && n.startDate) || events[0] || null;
}

// ---------------------------------------------------------------------------------------------
// Pages without schema.org event data (e.g. yesticket, where Bake This sells its shows)

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const pad = (n) => String(n).padStart(2, '0');

/** "2026-12-08" for a real calendar day, else null. */
function isoDay(y, m, d) {
  const year = Number(y);
  const month = Number(m);
  const day = Number(d);
  if (!(year >= 2000 && year <= 2100) || !(month >= 1 && month <= 12) || !(day >= 1 && day <= 31)) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCMonth() !== month - 1) return null;
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** "20:00" from hours and minutes, with "am"/"pm" when given. */
function clock(h, mi, half) {
  let hour = Number(h);
  const minute = Number(mi);
  if (half) {
    const pm = /p/i.test(half);
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (pm ? 12 : 0);
  }
  if (!(hour >= 0 && hour <= 23) || !(minute >= 0 && minute <= 59)) return null;
  return `${pad(hour)}:${pad(minute)}`;
}

/** The visible text of a page, one block per line (scripts, styles and the head left out). */
function pageText(html) {
  const body = (html.match(/<body\b[^>]*>([\s\S]*)<\/body>/i) || [null, html])[1];
  return plain(
    body
      .replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<\/(td|th|tr|section|article|header|footer|span|a|button|label|dd|dt)>/gi, (tag) => (/span|a>|label/i.test(tag) ? `${tag} ` : `${tag}\n`)),
  );
}

const DE_DATE_TIME =
  /(\d{1,2})\.(\d{1,2})\.(\d{4})\s*(?:,|\||·|-|–|um|ab)?\s*(?:ab\s*|um\s*|Beginn:?\s*)?(\d{1,2})[:.](\d{2})(?:\s*(?:-|–|bis)\s*(\d{1,2})[:.](\d{2}))?\s*Uhr(?:[ \t]*\|[ \t]*([^\n|]{2,80}))?/i;
const EN_DATE_TIME =
  /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? (\d{1,2}),? (\d{4}),?\s*(?:at\s*)?(\d{1,2}):(\d{2})\s*(am|pm)(?:\s*(?:-|–|to)\s*(\d{1,2}):(\d{2})\s*(am|pm))?(?:[ \t]*\|[ \t]*([^\n|]{2,80}))?/i;

/** Venue from "Heppel & Ettlich, München" (the city after the last comma is dropped). */
function venueFrom(text) {
  if (!text) return '';
  const parts = text.trim().split(/\s*,\s*/);
  return (parts.length > 1 ? parts.slice(0, -1).join(', ') : parts[0]).slice(0, 80);
}

/** The first date with a start time written out in the text (German or English). */
function dateTimeInText(text) {
  const de = text.match(DE_DATE_TIME);
  const en = text.match(EN_DATE_TIME);
  const candidates = [];
  if (de) {
    const date = isoDay(de[3], de[2], de[1]);
    const start = clock(de[4], de[5]);
    if (date && start) candidates.push({ index: de.index, date, start, end: de[6] ? clock(de[6], de[7]) : null, venue: venueFrom(de[8]) });
  }
  if (en) {
    const date = isoDay(en[3], MONTHS[en[1].slice(0, 3).toLowerCase()], en[2]);
    const start = clock(en[4], en[5], en[6]);
    if (date && start) candidates.push({ index: en.index, date, start, end: en[7] ? clock(en[7], en[8], en[9]) : null, venue: venueFrom(en[10]) });
  }
  candidates.sort((a, b) => a.index - b.index);
  return candidates[0] || null;
}

/**
 * Link previews like yesticket's: "Jazz Noir am 28.01.2026 im Heppel & Ettlich in München" or
 * "Holiday Show on the Dec 8, 2026 in Heppel & Ettlich in München." → title, day and venue.
 */
function splitPreviewTitle(title) {
  const de = title.match(/^(.+?) am (\d{1,2})\.(\d{1,2})\.(\d{4}) (?:im|in der|in|bei) (.+?) in ([^,.]+)\.?$/);
  if (de) {
    const date = isoDay(de[4], de[3], de[2]);
    if (date) return { title: de[1].trim(), date, venue: de[5].trim() };
  }
  const en = title.match(/^(.+?) on (?:the )?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? (\d{1,2}),? (\d{4}) (?:in|at) (.+?) in ([^,.]+)\.?$/i);
  if (en) {
    const date = isoDay(en[4], MONTHS[en[2].slice(0, 3).toLowerCase()], en[3]);
    if (date) return { title: en[1].trim(), date, venue: en[5].trim() };
  }
  return null;
}

const STREET = /str\.|(stra(ß|ss)e|weg|platz|ring|allee|gasse|damm|ufer|markt|berg|feld|anger|hof|brücke|tor)\b/i;

/** "Feilitzschstr. 12, 80802 München" from a street line followed by postcode and town. */
function addressInText(text) {
  const re = /([A-ZÄÖÜ][^\n,|:]{1,50}?\s\d{1,4}\s?[a-z]?(?:\s?[-–]\s?\d{1,4})?)\s*(?:\n|,)\s*(\d{5})\s+([A-ZÄÖÜ][A-Za-zäöüß]+(?:[ -][A-ZÄÖÜa-zäöüß][A-Za-zäöüß]+)?)/g;
  let m;
  while ((m = re.exec(text))) {
    const street = m[1].trim();
    if (STREET.test(street)) return `${street}, ${m[2]} ${m[3]}`;
  }
  return '';
}

/** Ticket prices written on their own short lines ("Vorverkauf 16,00 €", "Pre-sales 22.00 EUR"). */
function pricesInText(text) {
  const out = [];
  for (const line of text.split('\n')) {
    if (line.length > 60) continue;
    const m = line.match(/^(.*?)(?:(?:€|EUR)\s*(\d{1,3}(?:[.,]\d{1,2})?)|(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:€|EUR|Euro))\s*(?:\*|\(.*\))?\s*$/i);
    if (!m) continue;
    const amount = amountOf(m[2] ?? m[3]);
    if (amount == null) continue;
    const before = m[1].replace(/[:–-]\s*$/, '').trim();
    let label = 'Ticket';
    if (/pre-?sales?|vvk|vorverkauf/i.test(before)) label = 'Vorverkauf';
    else if (/abendkasse|box office|at the door/i.test(before)) label = 'Abendkasse';
    else if (/^[A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß /&.-]{1,39}$/.test(before)) label = before;
    if (!out.some((p) => p.label === label && p.amount === amount)) out.push({ label, amount });
    if (out.length === 4) break;
  }
  return out;
}

/**
 * The draft for the form from a page's HTML: schema.org `Event` data when the page has it, else
 * its link preview (`og:*`) plus what the visible text says (date and times, place, address,
 * prices), with `partial: true` so the form asks for a closer look.
 */
/** Today in München, "2026-12-13". */
function berlinToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/**
 * A venue's calendar page lists many events. Every upcoming one with a name and a date, in date
 * order, without repeats, at most MAX_CHOICES.
 */
function upcomingChoices(nodes, html, pageUrl, today) {
  const seen = new Set();
  const list = [];
  for (const node of nodes.filter(isEvent).filter((n) => n.name && n.startDate)) {
    const draft = draftFromEvent(node, pageUrl);
    if (!draft.title || !draft.date || draft.date < today) continue;
    const key = `${draft.title.toLowerCase()}|${draft.date}|${draft.start || ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    list.push({ ...draft, image: draft.image || previewImage(html, pageUrl), partial: false });
  }
  list.sort((a, b) => `${a.date} ${a.start || ''}`.localeCompare(`${b.date} ${b.start || ''}`));
  return list.slice(0, MAX_CHOICES);
}

/**
 * The draft for the form. When the page lists several upcoming events (a venue's calendar), it
 * also carries `choices`, all of them in date order, so the team can pick another one: the page's
 * own event first if it is still to come, else the next one.
 */
function parseEventPage(html, pageUrl, today = berlinToday()) {
  const nodes = jsonLdNodes(html);
  const event = pickEvent(nodes);
  if (event) {
    const draft = draftFromEvent(event, pageUrl);
    const main = { ...draft, image: draft.image || previewImage(html, pageUrl), partial: false };
    const choices = upcomingChoices(nodes, html, pageUrl, today);
    if (choices.length < 2) return main;
    const own = main.date && main.date >= today ? choices.find((c) => c.title === main.title && c.date === main.date && c.start === main.start) : null;
    return { ...(own || choices[0]), choices };
  }
  let title = plain(meta(html, 'og:title') || (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').slice(0, 160);
  const description = plain(meta(html, 'og:description') || meta(html, 'description')).slice(0, MAX_DESCRIPTION);
  if (!title && !description) throw new ImportError('Auf dieser Seite haben wir keine Event-Angaben gefunden. Bitte trag das Event von Hand ein.');
  const preview = splitPreviewTitle(title);
  if (preview) title = preview.title;
  const text = pageText(html);
  const when = dateTimeInText(text);
  // The preview's day wins over the text's when they differ (pages also list other dates).
  const date = preview ? preview.date : when ? when.date : null;
  const sameDay = when && (!preview || when.date === preview.date);
  return {
    title: title.slice(0, 120),
    description,
    date,
    start: sameDay ? when.start : null,
    end: sameDay ? when.end : null,
    venue: (preview && preview.venue) || (sameDay && when.venue) || '',
    address: addressInText(text),
    prices: pricesInText(text),
    website: pageUrl,
    category: categoryOf([], title),
    cancelled: /\b(abgesagt|fällt aus|cancell?ed)\b/i.test(title),
    image: previewImage(html, pageUrl),
    partial: true,
  };
}

// ---------------------------------------------------------------------------------------------
// The request

/** True when the bearer token belongs to a team member (`admin_team_organizers()` refuses everyone else). */
async function isTeam(token, options = {}) {
  if (typeof token !== 'string' || !token) return false;
  const env = options.env || process.env;
  const fetchImpl = options.supabaseFetch || options.fetch || fetch;
  const supabaseUrl = (env.EXPO_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/+$/, '');
  const key = env.EXPO_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_KEY;
  try {
    const res = await fetchImpl(`${supabaseUrl}/rest/v1/rpc/admin_team_organizers`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(4000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Handles one request: `{ status, body }` with the draft or `{ error }` (German). With `image` (the
 * draft's picture link) it returns that picture instead: `{ type, data }`.
 */
async function importEvent({ token, url, image }, options = {}) {
  try {
    if (!(await isTeam(token, options))) throw new ImportError('Nur für das hyve up Team.', 403);
    if (image !== undefined) return { status: 200, body: await fetchImage(checkUrl(image), options) };
    const target = checkUrl(url);
    const page = await fetchPage(target, options);
    return { status: 200, body: parseEventPage(page.html, page.url.toString()) };
  } catch (e) {
    if (e instanceof ImportError) return { status: e.status, body: { error: e.message } };
    return { status: 500, body: { error: 'Das hat nicht geklappt. Bitte trag das Event von Hand ein.' } };
  }
}

module.exports = { importEvent, parseEventPage, berlinToday, checkUrl, isPrivateAddress, berlinDateTime, fetchPage, fetchImage, ImportError };
