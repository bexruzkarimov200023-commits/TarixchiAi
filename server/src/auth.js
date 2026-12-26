import crypto from 'node:crypto';
import { readCookie, readToken } from './session.js';

export const BLOCKED_TEXT = 'Akkauntingiz admin tomonidan bloklangan.';
const MAX_AGE_SECONDS = 24 * 60 * 60;

/** Telegram initData imzosini tekshiradi. To'g'ri bo'lsa user obyektini, aks holda null qaytaradi. */
export function verifyInitData(initData, botToken, now = Date.now()) {
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash || !/^[0-9a-f]{64}$/i.test(hash)) return null;
  params.delete('hash');
  const checkString = [...params].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const expected = crypto.createHmac('sha256', secret).update(checkString).digest();
  if (!crypto.timingSafeEqual(expected, Buffer.from(hash, 'hex'))) return null;
  const age = now / 1000 - Number(params.get('auth_date'));
  if (!(age < MAX_AGE_SECONDS)) return null;
  try {
    const user = JSON.parse(params.get('user'));
    return user?.id ? user : null;
  } catch {
    return null;
  }
}

/** req.identity ni aniqlaydi: Telegram yoki saytdagi akkaunt (Google / email). Kirmaganlarga ruxsat yo'q */
export function identify(botToken, store) {
  // Bloklash va parol almashishi darhol kuchga kirishi uchun har so'rovda bazadan tekshiriladi
  const admit = async (req, res, next, issuedAt = Infinity) => {
    const user = await store.getUser(req.identity.id);
    if (user?.blocked) return res.status(403).json({ error: BLOCKED_TEXT, code: 'BLOCKED' });
    if (user?.sessionsFrom && issuedAt < user.sessionsFrom) return res.status(401).json({ error: 'Parol o‘zgargan. Qayta kiring.', code: 'LOGIN_REQUIRED' });
    next();
  };

  return (req, res, next) => {
    const initData = req.get('x-telegram-init-data');
    if (initData && botToken) {
      const user = verifyInitData(initData, botToken);
      if (!user) return res.status(401).json({ error: 'Telegram sessiyasi eskirgan. Ilovani yopib, qayta oching.' });
      req.identity = {
        id: `tg_${user.id}`,
        name: [user.first_name, user.last_name].filter(Boolean).join(' ') || 'Do‘stim',
        username: user.username ?? null,
      };
      return admit(req, res, next);
    }
    const account = readToken('user', readCookie(req, 'tarixai_user'));
    if (account) {
      req.identity = { id: account.id, name: account.name, email: account.email, photo: account.photo };
      return admit(req, res, next, account.iat ?? 0);
    }
    return res.status(401).json({ error: 'Avval saytga kiring.', code: 'LOGIN_REQUIRED' });
  };
}
