'use strict';
/**
 * Variáveis de ambiente.
 * - Na Vercel as variáveis vêm do painel (Settings > Environment Variables).
 * - Localmente (vercel dev) lê .env.local / .env da raiz (ambos no .gitignore).
 * Nenhum segredo é gravado neste arquivo.
 */
const fs = require('fs');
const path = require('path');

function loadDotEnv() {
  const root = path.join(__dirname, '..', '..');
  for (const name of ['.env.local', '.env']) {
    try {
      const file = path.join(root, name);
      if (!fs.existsSync(file)) continue;
      const txt = fs.readFileSync(file, 'utf8');
      for (const line of txt.split(/\r?\n/)) {
        const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
        if (!m) continue;
        let value = m[2].trim();
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1);
        }
        if (!(m[1] in process.env)) process.env[m[1]] = value;
      }
    } catch (err) {
      /* arquivo ausente ou ilegível: segue com o ambiente do servidor */
    }
  }
}

loadDotEnv();

let cached = null;

function getConfig() {
  if (cached) return cached;

  const adminPassword = process.env.ADMIN_PASSWORD || '';
  const sessionSecret = process.env.SESSION_SECRET || '';
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT || '';
  const rawB64 = process.env.FIREBASE_SERVICE_ACCOUNT_B64 || '';

  const tryParse = (txt) => {
    try {
      const obj = JSON.parse(txt);
      return obj && obj.project_id && obj.private_key ? obj : null;
    } catch (err) {
      return null;
    }
  };

  let serviceAccount = rawJson ? tryParse(rawJson) : null;
  if (!serviceAccount && rawB64) {
    try {
      serviceAccount = tryParse(Buffer.from(rawB64, 'base64').toString('utf8'));
    } catch (err) {
      serviceAccount = null;
    }
  }

  cached = {
    adminPassword,
    sessionSecret,
    serviceAccount,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || '',
  };
  return cached;
}

/** Retorna a lista de problemas de configuração (vazia = tudo certo). */
function configProblems() {
  const cfg = getConfig();
  const problems = [];
  if (!cfg.adminPassword) problems.push('ADMIN_PASSWORD');
  if (!cfg.serviceAccount) problems.push('FIREBASE_SERVICE_ACCOUNT (ou FIREBASE_SERVICE_ACCOUNT_B64)');
  return problems;
}

module.exports = { getConfig, configProblems };
