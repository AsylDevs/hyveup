// Vercel function behind the preview-bot rewrites in vercel.json (see api/_event-preview.js):
// `?id=<event>` for /event/:id, `?kind=organizer&id=<organizer>` for /organizer/:id and
// `?kind=veranstalter` for /veranstalter.
const { buildEventPreview, buildOrganizerPreview, buildVeranstalterPreview } = require('./_event-preview');

module.exports = async function handler(req, res) {
  const query = req.query || {};
  const id = typeof query.id === 'string' ? query.id : '';
  const { found, html } =
    query.kind === 'veranstalter'
      ? buildVeranstalterPreview()
      : query.kind === 'organizer'
        ? await buildOrganizerPreview(id)
        : await buildEventPreview(id);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // Cached at Vercel's edge: an edited event shows its new title within ~10 minutes; a miss
  // (e.g. the database was slow) is retried after a minute.
  res.setHeader('Cache-Control', found ? 'public, s-maxage=600, stale-while-revalidate=86400' : 'public, s-maxage=60');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.end(html);
};
