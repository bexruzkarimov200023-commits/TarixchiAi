import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { config } from './config.js';

const scrypt = promisify(crypto.scrypt);
const secret = config.sessionSecret || crypto.randomBytes(32).toString('hex');
if (!config.sessionSecret) console.warn('[auth] SESSION_SECRET yo‘q: server qayta yonganda hamma qaytadan kiradi');

const mac = (kind, body) => crypto.createHmac('sha256', secret).update(`${kind}.${body}`).digest('base64url');

/** Imzolangan, muddati bor token. kind har xil bo'lgani uchun user tokeni admin o'rniga o'tmaydi. */
export function signToken(kind, payload, seconds) {
  const body = Buffer.from(JSON.stringify({ ...payload, iat: Date.now(), exp: Math.floor(Date.now() / 1000) + seconds })).toString('base64url');
  return `${body}.${mac(kind, body)}`;
}

export function readToken(kind, token) {
  const [body, signature] = (token ?? '').split('.');
  if (!body || !signature) return null;
  const expected = Buffer.from(mac(kind, body));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
  return payload.exp > Date.now() / 1000 ? payload : null;
}

export function readCookie(req, name) {
  for (const part of (req.get('cookie') ?? '').split(';')) {
    const at = part.indexOf('=');
    if (at > 0 && part.slice(0, at).trim() === name) return part.slice(at + 1).trim();
  }
  return null;
}

export const cookieOptions = (req, seconds, path = '/') => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: req.secure || (req.get('origin') ?? '').startsWith('https://'),
  maxAge: seconds * 1000,
  path,
});

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password.normalize(), salt, 64);
  return `scrypt:${salt.toString('hex')}:${hash.toString('hex')}`;
}

export async function checkPassword(password, stored) {
  const [scheme, salt, hash] = (stored ?? '').split(':');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const given = await scrypt(password.normalize(), Buffer.from(salt, 'hex'), expected.length);
  return crypto.timingSafeEqual(expected, given);
}
