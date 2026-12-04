'use strict';
/**
 * POST /api/login  { "password": "..." }
 * Valida a senha NO SERVIDOR (ADMIN_PASSWORD) e devolve um token de sessão.
 * 401 = senha inválida · 403 = tentativas demais · 503 = painel não configurado.
 */
const { json, wrap, readBody, clientIp, rateLimit } = require('../lib/server/util');
const { getConfig } = require('../lib/server/env');
const { checkPassword, signToken } = require('../lib/server/auth');

module.exports = wrap(async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { error: 'method_not_allowed' });

  const ip = clientIp(req);
  if (!rateLimit('login:' + ip, 8, 60000)) {
    return json(res, 403, { error: 'too_many_attempts' });
  }

  const cfg = getConfig();
  if (!cfg.adminPassword || !cfg.serviceAccount) {
    return json(res, 503, { error: 'not_configured' });
  }

  const body = await readBody(req);
  if (!checkPassword(body.password)) {
    return json(res, 401, { error: 'invalid_password' });
  }

  const expiresIn = 12 * 60 * 60;
  return json(res, 200, { token: signToken(expiresIn * 1000), expiresIn });
});
