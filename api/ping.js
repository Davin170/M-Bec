'use strict';
/** GET /api/ping — confere se a sessão do painel ainda é válida (sem leituras). */
const { json, wrap } = require('../lib/server/util');
const { requireAuth } = require('../lib/server/auth');

module.exports = wrap(async (req, res) => {
  if (req.method !== 'GET') return json(res, 405, { error: 'method_not_allowed' });
  if (!requireAuth(req, res)) return;
  return json(res, 200, { ok: true, now: Date.now() });
});
