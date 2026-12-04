'use strict';
/**
 * GET /api/content — conteúdo público do site (textos + fotos).
 * Custo no Firestore: 1 leitura por visita (com cache de 60 s aqui no
 * servidor + cache local de 5 min no navegador = bem menos de 1 leitura
 * por visita em média). Não exige login.
 */
const { json, wrap } = require('../lib/server/util');
const { db } = require('../lib/server/firebase');

const TTL_MS = 60000;
let cache = { at: 0, data: null };

const HEADERS = { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=600' };

module.exports = wrap(async (req, res) => {
  if (req.method !== 'GET') return json(res, 405, { error: 'method_not_allowed' });

  if (cache.data && Date.now() - cache.at < TTL_MS) {
    return json(res, 200, cache.data, HEADERS);
  }

  const database = db();
  if (!database) return json(res, 503, { error: 'not_configured' });

  const snapshot = await database.doc('content/site').get();
  const raw = snapshot.exists ? snapshot.data() || {} : {};
  const data = {
    texts: raw.texts && typeof raw.texts === 'object' ? raw.texts : {},
    images: raw.images && typeof raw.images === 'object' ? raw.images : {},
    updatedAt: (raw.meta && raw.meta.updatedAt) || 0,
  };

  cache = { at: Date.now(), data };
  return json(res, 200, data, HEADERS);
});
