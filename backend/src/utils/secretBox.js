const crypto = require('crypto');
const { env } = require('../config/env');

/**
 * Encrypts small secrets (such as the Gmail app password) before they are
 * stored in the database, so a copy of the database alone does not reveal
 * them. The key is derived from JWT_SECRET, which lives only on the server.
 */
const VERSION = 'v1';

function key() {
  return crypto.createHash('sha256').update('premium-squares:secret-box:' + env.jwtSecret).digest();
}

function seal(plainText) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([cipher.update(String(plainText), 'utf8'), cipher.final()]);
  return [VERSION, iv.toString('base64'), cipher.getAuthTag().toString('base64'), data.toString('base64')].join('.');
}

/** Returns the secret, or '' when it is missing or cannot be read with the current key. */
function open(sealed) {
  try {
    const [version, iv, tag, data] = String(sealed || '').split('.');
    if (version !== VERSION || !iv || !tag || !data) return '';
    const decipher = crypto.createDecipheriv('aes-256-gcm', key(), Buffer.from(iv, 'base64'));
    decipher.setAuthTag(Buffer.from(tag, 'base64'));
    return Buffer.concat([decipher.update(Buffer.from(data, 'base64')), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}

module.exports = { seal, open };
