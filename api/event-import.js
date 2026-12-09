// Vercel function for "Von Website übernehmen" (team only; logic in api/_event-import.js).
// POST { "url": "https://…" } (or { "image": "https://…" } for the page's picture) with `Authorization: Bearer <Supabase session token>`.
const { importEvent } = require('./_event-import');

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return {};
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Allow', 'POST');
    res.end(JSON.stringify({ error: 'Nur POST.' }));
    return;
  }
  const body = await readBody(req);
  const auth = String(req.headers.authorization || '');
  const token = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  const result = await importEvent({ token, url: body.url, image: typeof body.image === 'string' ? body.image : undefined });
  res.statusCode = result.status;
  res.end(JSON.stringify(result.body));
};
