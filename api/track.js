'use strict';
/**
 * POST /api/track — registro de visitas, cliques, redirecionamentos e saídas.
 * Custo no Firestore: 0 leituras · 2 escritas por evento
 *   (1 documento em `events` + 1 incremento em `stats_daily/AAAA-MM-DD`).
 * O IP e a localização vêm dos headers da Vercel (x-vercel-ip-*), sem
 * consultas a serviços externos. Responde sempre 200/202 para nunca
 * quebrar a página pública.
 */
const { json, wrap, readBody, clientIp, geo, rateLimit, str, int, dayKey } = require('../lib/server/util');
const { db, FieldValue } = require('../lib/server/firebase');

const TYPES = { visit: 1, click: 1, redirect: 1, leave: 1 };

module.exports = wrap(async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { error: 'method_not_allowed' });

  const ip = clientIp(req);
  if (!rateLimit('track:' + ip, 90, 60000)) {
    return json(res, 202, { ok: true, dropped: true });
  }

  const body = await readBody(req);
  const type = str(body.type, 16);
  if (!TYPES[type]) return json(res, 400, { error: 'invalid_type' });

  const database = db();
  if (!database) return json(res, 503, { error: 'not_configured' });

  const place = geo(req);
  const event = {
    type,
    ts: FieldValue.serverTimestamp(),
    at: Date.now(),
    ip,
    country: place.country,
    region: place.region,
    city: place.city,
    lat: place.lat,
    lng: place.lng,
    tz: place.tz,
    postal: place.postal,
    path: str(body.path, 160),
    ref: str(body.ref, 240),
    vw: int(body.vw, 0, 10000, 0),
    target: str(body.target, 40),
    label: str(body.label, 120),
    ua: str((req.headers && req.headers['user-agent']) || '', 180),
  };

  // Totais diários (incrementos: sem leitura, sem corrida entre visitantes)
  const counts = { visits: 0, clicks: 0, redirects: 0, leaves: 0 };
  if (type === 'visit') counts.visits = 1;
  if (type === 'click') counts.clicks = 1;
  if (type === 'redirect') {
    counts.clicks = 1;
    counts.redirects = 1;
  }
  if (type === 'leave') counts.leaves = 1;

  const day = dayKey();
  const daily = { date: day, updatedAt: FieldValue.serverTimestamp() };
  for (const key of Object.keys(counts)) {
    if (counts[key]) daily[key] = FieldValue.increment(counts[key]);
  }

  await Promise.all([
    database.collection('events').add(event),
    database.doc('stats_daily/' + day).set(daily, { merge: true }),
  ]);

  return json(res, 200, { ok: true });
});
