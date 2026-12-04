'use strict';
/**
 * Conexão única com o Firebase (Firestore + Storage) usando a Admin SDK.
 * As credenciais vêm da variável de ambiente FIREBASE_SERVICE_ACCOUNT(_B64);
 * o arquivo .json da service account NÃO faz parte do repositório.
 */
const admin = require('firebase-admin');
const { getConfig } = require('./env');

let ready = false;

function getAdmin() {
  if (ready) return admin.app();
  const cfg = getConfig();
  if (!cfg.serviceAccount) return null;
  if (!admin.apps.length) {
    try {
      admin.initializeApp({
        credential: admin.credential.cert(cfg.serviceAccount),
        storageBucket: cfg.storageBucket || cfg.serviceAccount.project_id + '.appspot.com',
      });
    } catch (err) {
      console.error('[mbec-api] firebase-admin init:', err.message);
      return null;
    }
  }
  ready = true;
  return admin.app();
}

function db() {
  const app = getAdmin();
  return app ? admin.firestore(app) : null;
}

function bucket() {
  const app = getAdmin();
  if (!app) return null;
  try {
    return admin.storage(app).bucket();
  } catch (err) {
    console.error('[mbec-api] storage:', err.message);
    return null;
  }
}

module.exports = {
  getAdmin,
  db,
  bucket,
  FieldValue: admin.firestore.FieldValue,
};
