'use strict';
/**
 * POST /api/admin/upload — envio de fotos pelo painel (autenticado).
 * Requer o Firebase Storage ativado e a service account com papel de
 * Storage (roles/storage.admin). Se não estiver pronto, o painel mostra
 * um aviso e você continua usando URL de imagem.
 * Limite de 2,5 MB por arquivo (o corpo da requisição na Vercel é 4,5 MB
 * e o base64 ocupa ~33% a mais).
 */
const { json, wrap, readBody, rateLimit, str, clientIp } = require('../../lib/server/util');
const { requireAuth } = require('../../lib/server/auth');
const { bucket } = require('../../lib/server/firebase');

const MAX_BYTES = Math.floor(2.5 * 1024 * 1024);
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

module.exports = wrap(async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { error: 'method_not_allowed' });
  if (!requireAuth(req, res)) return;
  if (!rateLimit('upload:' + clientIp(req), 30, 60000)) {
    return json(res, 403, { error: 'too_many_attempts' });
  }

  const body = await readBody(req);
  const contentType = str(body.type, 40);
  const ext = TYPES[contentType];
  if (!ext) return json(res, 400, { error: 'unsupported_type' });

  const data = String(body.data || '');
  if (!/^[a-z0-9+/=]+$/i.test(data) || data.length < 16) {
    return json(res, 400, { error: 'invalid_data' });
  }
  const buffer = Buffer.from(data, 'base64');
  if (!buffer.length) return json(res, 400, { error: 'invalid_data' });
  if (buffer.length > MAX_BYTES) {
    return json(res, 413, { error: 'file_too_big', maxBytes: MAX_BYTES });
  }

  const store = bucket();
  if (!store) return json(res, 503, { error: 'storage_not_configured' });

  const safeName =
    str(body.name, 60).replace(/[^a-z0-9_-]/gi, '_').replace(/_{2,}/g, '_').replace(/^-+|-+$/g, '') ||
    'imagem';
  const objectPath = 'site/' + Date.now() + '-' + safeName + '.' + ext;
  const file = store.file(objectPath);

  await file.save(buffer, {
    metadata: {
      contentType,
      cacheControl: 'public, max-age=31536000, immutable',
    },
    resumable: false,
  });

  let url = '';
  try {
    await file.makePublic();
    url = 'https://storage.googleapis.com/' + store.name + '/' + objectPath;
  } catch (err) {
    try {
      const signed = await file.getSignedUrl({
        action: 'read',
        expires: Date.now() + 10 * 365 * 24 * 60 * 60 * 1000,
      });
      url = signed[0];
    } catch (err2) {
      return json(res, 500, {
        error: 'upload_not_public',
        hint: 'Ative o Firebase Storage e conceda o papel Storage Admin à service account.',
      });
    }
  }

  return json(res, 200, { url });
});
