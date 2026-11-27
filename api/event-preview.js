// Vercel function behind the preview-bot rewrite in vercel.json (see api/_event-preview.js).
const { buildEventPreview } = require('./_event-preview');

module.exports = async function handler(req, res) {
  const id = req.query && typeof req.query.id === 'string' ? req.query.id : '';
  const { found, html } = await buildEventPreview(id);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // Cached at Vercel's edge: an edited event shows its new title within ~10 minutes; a miss
  // (e.g. the database was slow) is retried after a minute.
  res.setHeader('Cache-Control', found ? 'public, s-maxage=600, stale-while-revalidate=86400' : 'public, s-maxage=60');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.end(html);
};
