'use strict';
/**
 * GET /api/admin/stats — dados do painel de rastreamento (autenticado).
 * 2 consultas simples (sem índice composto):
 *   · 14 últimos dias de totais  → 14 leituras
 *   · 25 eventos mais recentes   → 25 leituras
 * Só é lido quando o painel é aberto (as páginas públicas não gastam nada).
 */
const { json, wrap } = require('../../lib/server/util');
const { requireAuth } = require('../../lib/server/auth');
const { db } = require('../../lib/server/firebase');

const toMillis = (value) => {
  if (!value) return 0;
  if (typeof value.toMillis === 'function') return value.toMillis();
  if (typeof value === 'number') return value;
  return 0;
};

module.exports = wrap(async (req, res) => {
  if (req.method !== 'GET') return json(res, 405, { error: 'method_not_allowed' });
  if (!requireAuth(req, res)) return;

  const database = db();
  if (!database) return json(res, 503, { error: 'not_configured' });

  const [daysSnap, eventsSnap] = await Promise.all([
    database.collection('stats_daily').orderBy('date', 'desc').limit(14).get(),
    database.collection('events').orderBy('ts', 'desc').limit(25).get(),
  ]);

  const days = daysSnap.docs.map((doc) => {
    const data = doc.data() || {};
    return {
      date: data.date || doc.id,
      visits: data.visits || 0,
      clicks: data.clicks || 0,
      redirects: data.redirects || 0,
      leaves: data.leaves || 0,
    };
  });

  const events = eventsSnap.docs.map((doc) => {
    const data = doc.data() || {};
    return {
      type: data.type || '',
      target: data.target || '',
      label: data.label || '',
      path: data.path || '',
      ref: data.ref || '',
      ip: data.ip || '',
      city: data.city || '',
      country: data.country || '',
      lat: data.lat === undefined ? null : data.lat,
      lng: data.lng === undefined ? null : data.lng,
      at: toMillis(data.ts) || data.at || 0,
    };
  });

  return json(res, 200, { days, events });
});
