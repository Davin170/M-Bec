'use strict';
/**
 * /api/admin/content — leitura e gravação do conteúdo do site (autenticado).
 *   GET    → conteúdo atual            (1 leitura)
 *   PUT    → salva textos + fotos       (1 escrita)
 *   DELETE → apaga tudo (volta ao HTML) (1 escrita)
 * O documento inteiro fica em `content/site`, então as páginas públicas
 * carregam tudo com UMA única leitura.
 */
const { json, wrap, readBody, sanitizeHtml, safeImageUrl } = require('../../lib/server/util');
const { requireAuth } = require('../../lib/server/auth');
const { db } = require('../../lib/server/firebase');

const KEY_RE = /^[a-z][a-z0-9_]{0,63}$/;
const MAX_KEYS = 500;

function cleanTexts(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, error: 'invalid_texts' };
  const keys = Object.keys(obj);
  if (keys.length > MAX_KEYS) return { ok: false, error: 'too_many_keys' };
  const out = {};
  let size = 0;
  for (const key of keys) {
    if (!KEY_RE.test(key)) return { ok: false, error: 'invalid_key' };
    const value = obj[key];
    if (typeof value !== 'string') return { ok: false, error: 'invalid_value' };
    if (value.length > 4000) return { ok: false, error: 'value_too_long' };
    const clean = sanitizeHtml(value);
    size += key.length + clean.length;
    if (size > 300000) return { ok: false, error: 'content_too_big' };
    out[key] = clean;
  }
  return { ok: true, value: out };
}

function cleanImages(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, error: 'invalid_images' };
  const keys = Object.keys(obj);
  if (keys.length > MAX_KEYS) return { ok: false, error: 'too_many_keys' };
  const out = {};
  let size = 0;
  for (const key of keys) {
    if (!KEY_RE.test(key)) return { ok: false, error: 'invalid_key' };
    const url = safeImageUrl(obj[key]);
    if (!url) return { ok: false, error: 'invalid_url', key };
    size += key.length + url.length;
    if (size > 300000) return { ok: false, error: 'content_too_big' };
    out[key] = url;
  }
  return { ok: true, value: out };
}

module.exports = wrap(async (req, res) => {
  if (!requireAuth(req, res)) return;

  const database = db();
  if (!database) return json(res, 503, { error: 'not_configured' });
  const ref = database.doc('content/site');

  if (req.method === 'GET') {
    const snapshot = await ref.get();
    const raw = snapshot.exists ? snapshot.data() || {} : {};
    return json(res, 200, {
      texts: raw.texts && typeof raw.texts === 'object' ? raw.texts : {},
      images: raw.images && typeof raw.images === 'object' ? raw.images : {},
      updatedAt: (raw.meta && raw.meta.updatedAt) || 0,
    });
  }

  if (req.method === 'PUT' || req.method === 'POST') {
    const body = await readBody(req);
    const texts = cleanTexts(body.texts);
    if (!texts.ok) return json(res, 400, { error: texts.error });
    const images = cleanImages(body.images);
    if (!images.ok) return json(res, 400, { error: images.error });

    const now = Date.now();
    await ref.set({
      meta: { updatedAt: now, updatedBy: 'admin' },
      texts: texts.value,
      images: images.value,
    });
    return json(res, 200, { ok: true, updatedAt: now });
  }

  if (req.method === 'DELETE') {
    await ref.delete();
    return json(res, 200, { ok: true });
  }

  return json(res, 405, { error: 'method_not_allowed' });
});
