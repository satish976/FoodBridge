const crypto = require('crypto');
const env = require('../config/env');

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function deriveEncryptionKey() {
  return crypto.createHash('sha256').update(`foodbridge-pickup:${env.jwtSecret}`).digest();
}

/**
 * Generates an unguessable pickup verification code like "FB-7K9M4P2Q"
 */
function generatePickupCode() {
  const bytes = crypto.randomBytes(8);
  let code = '';
  for (let i = 0; i < 8; i += 1) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `FB-${code}`;
}

function hashPickupCode(plainCode, requestId) {
  const normalized = String(plainCode || '').trim().toUpperCase();
  return crypto
    .createHmac('sha256', env.jwtSecret)
    .update(`${requestId}:${normalized}`)
    .digest('hex');
}

function verifyPickupCodeHash(plainCode, requestId, storedHash) {
  if (!plainCode || !storedHash) return false;
  const candidateHash = hashPickupCode(plainCode, requestId);
  const a = Buffer.from(candidateHash, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function encryptPickupCode(plainCode) {
  const key = deriveEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainCode, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptPickupCode(payload) {
  if (!payload) return null;
  try {
    const [ivHex, tagHex, dataHex] = payload.split(':');
    const key = deriveEncryptionKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

module.exports = {
  generatePickupCode,
  hashPickupCode,
  verifyPickupCodeHash,
  encryptPickupCode,
  decryptPickupCode,
};
