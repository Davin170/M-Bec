'use strict';
/**
 * Autenticação do painel /admin.
 * - A senha é validada APENAS no servidor, pela variável ADMIN_PASSWORD.
 * - A sessão é um token HMAC assinado com a senha (+ SESSION_SECRET), sem
 *   leituras no Firestore: trocar a senha invalida todas as sessões.
 */
const crypto = require('crypto');
const { getConfig } = require('./env');
const { json } = require('./util');

const TTL_MS = 12 * 60 * 60 * 1000; // 12 horas

function signingKey() {
  const cfg = getConfig();
  const material = (cfg.sessionSecret || '') + '|' + cfg.adminPassword;
  return crypto.createHash('sha256').update(material, 'utf8').digest();
}

/** Comparação em tempo constante (evita ataques por tempo de resposta). */
function safeEqual(a, b) {
  const ba = Buffer.from(String(a), 'utf8');
  const bb = Buffer.from(String(b), 'utf8');
  const len = Math.max(ba.length, bb.length, 1);
  const pa = Buffer.alloc(len);
  const pb = Buffer.alloc(len);
  ba.copy(pa);
  bb.copy(pb);
  const same = crypto.timingSafeEqual(pa, pb);
  return same && ba.length === bb.length;
}

function checkPassword(password) {
  const cfg = getConfig();
  if (!cfg.adminPassword) return false;
  return safeEqual(String(password || ''), cfg.adminPassword);
}

function signToken(ttlMs) {
  const payload = Buffer.from(
    JSON.stringify({ v: 1, exp: Date.now() + (ttlMs || TTL_MS) }),
    'utf8'
  ).toString('base64url');
  const signature = crypto.createHmac('sha256', signingKey()).update(payload).digest('base64url');
  return payload + '.' + signature;
}

function verifyToken(token) {
  if (typeof token !== 'string' || token.indexOf('.') < 1) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const payload = parts[0];
  const signature = parts[1];
  const expected = crypto.createHmac('sha256', signingKey()).update(payload).digest('base64url');
  const a = Buffer.from(signature, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.v === 1 && typeof data.exp === 'number' && data.exp > Date.now();
  } catch (err) {
    return false;
  }
}

function tokenFromRequest(req) {
  const header = (req.headers && req.headers.authorization) || '';
  if (/^bearer\s+/i.test(header)) return header.replace(/^bearer\s+/i, '').trim();
  return null;
}

/**
 * Protege um endpoint: responde 401 e retorna false quando a sessão é inválida.
 * Toda consulta/alteração do painel passa por aqui.
 */
function requireAuth(req, res) {
  const cfg = getConfig();
  if (!cfg.adminPassword || !cfg.serviceAccount) {
    json(res, 503, { error: 'not_configured' });
    return false;
  }
  const token = tokenFromRequest(req);
  if (!token || !verifyToken(token)) {
    json(res, 401, { error: 'unauthorized' });
    return false;
  }
  return true;
}

module.exports = { checkPassword, signToken, verifyToken, requireAuth, tokenFromRequest };
