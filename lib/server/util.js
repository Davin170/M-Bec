'use strict';
/**
 * Utilitários das Serverless Functions: respostas JSON, corpo da requisição,
 * IP/localização do visitante, limite de tentativas e saneamento de conteúdo.
 */

function json(res, status, body, headers) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (headers) {
    for (const key of Object.keys(headers)) res.setHeader(key, headers[key]);
  }
  res.end(JSON.stringify(body));
}

/** Envolve o handler para que nenhum erro interno derrube a resposta. */
function wrap(fn) {
  return async function wrapped(req, res) {
    try {
      await fn(req, res);
    } catch (err) {
      console.error('[mbec-api]', err && err.message ? err.message : err);
      try {
        if (!res.headersSent) json(res, 500, { error: 'internal' });
        else res.end();
      } catch (e) {
        /* resposta já encerrada */
      }
    }
  };
}

/** Lê o corpo JSON da requisição (funciona com body já parseado ou stream). */
async function readBody(req) {
  const body = req.body;
  if (body !== undefined && body !== null) {
    if (typeof body === 'object' && !Buffer.isBuffer(body)) return body;
    const text = Buffer.isBuffer(body) ? body.toString('utf8') : String(body);
    try {
      return JSON.parse(text || '{}');
    } catch (err) {
      return {};
    }
  }
  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const text = Buffer.concat(chunks).toString('utf8');
    return JSON.parse(text || '{}');
  } catch (err) {
    return {};
  }
}

function clientIp(req) {
  const headers = (req && req.headers) || {};
  const fwd = headers['x-forwarded-for'];
  if (fwd) {
    const first = String(fwd).split(',')[0].trim();
    if (first) return first.slice(0, 64);
  }
  if (headers['x-real-ip']) return String(headers['x-real-ip']).slice(0, 64);
  return '0.0.0.0';
}

/** Geolocalização enviada pela Vercel (headers x-vercel-ip-*). */
function geo(req) {
  const headers = (req && req.headers) || {};
  const text = (v) => {
    if (!v) return '';
    try {
      return decodeURIComponent(String(v));
    } catch (err) {
      return String(v);
    }
  };
  const num = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  return {
    country: text(headers['x-vercel-ip-country']).toUpperCase().slice(0, 2),
    region: text(headers['x-vercel-ip-country-region']).slice(0, 40),
    city: text(headers['x-vercel-ip-city']).slice(0, 80),
    lat: num(headers['x-vercel-ip-latitude']),
    lng: num(headers['x-vercel-ip-longitude']),
    tz: text(headers['x-vercel-ip-timezone']).slice(0, 60),
    postal: text(headers['x-vercel-ip-postal-code']).slice(0, 16),
  };
}

/**
 * Limite de tentativas por IP (melhor esforço: cada instância serverless
 * tem sua própria contagem — suficiente para conter abuso leve).
 */
const buckets = new Map();
function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || now >= bucket.reset) {
    bucket = { count: 0, reset: now + (windowMs || 60000) };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (buckets.size > 4000) {
    for (const [k, v] of buckets) if (now >= v.reset) buckets.delete(k);
  }
  return bucket.count <= (limit || 30);
}

/** Remove trechos perigosos do HTML editável (o painel é autenticado). */
function sanitizeHtml(input) {
  return String(input)
    .replace(/<\s*script\b[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/<\s*script\b[^>]*>/gi, '')
    .replace(/<\s*\/?\s*(iframe|object|embed|link|meta|base|style|form|input|select|textarea|button)\b[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '');
}

/** Aceita apenas URLs http(s), data:image (png/jpg/webp/gif) ou caminho local simples. */
function safeImageUrl(input) {
  const value = String(input || '').trim();
  if (!value || value.length > 2000) return null;
  if (/^https?:\/\/[^\s"'<>]+$/i.test(value)) return value;
  if (/^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=]+$/i.test(value)) return value;
  if (/^[a-z0-9_./-]+$/i.test(value) && !value.includes('..') && !value.startsWith('//')) return value;
  return null;
}

function str(value, max) {
  const s = value === undefined || value === null ? '' : String(value).replace(/[\u0000-\u001f]/g, ' ').trim();
  return s.slice(0, max || 100);
}

function int(value, min, max, fallback) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback || 0;
  return Math.min(Math.max(n, min), max);
}

/** Chave do dia em São Paulo (AAAA-MM-DD) para os totais diários. */
function dayKey(date) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date || new Date());
  } catch (err) {
    return new Date().toISOString().slice(0, 10);
  }
}

module.exports = {
  json,
  wrap,
  readBody,
  clientIp,
  geo,
  rateLimit,
  sanitizeHtml,
  safeImageUrl,
  str,
  int,
  dayKey,
};
