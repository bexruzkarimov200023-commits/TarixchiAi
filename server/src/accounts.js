import crypto from 'node:crypto';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { aiName, aiReady } from './ai.js';
import { BLOCKED_TEXT } from './auth.js';
import { config } from './config.js';
import { dayKey, newUser, shiftDay, toProfile } from './game.js';
import { mailReady, sendResetMail } from './mail.js';
import { checkPassword, cookieOptions, hashPassword, readCookie, readToken, signToken } from './session.js';
import { voiceEnabled } from './voice.js';

export const USER_COOKIE = 'tarixai_user';
const ADMIN_COOKIE = 'tarixai_admin';
const USER_SECONDS = 30 * 24 * 3600;
const RESET_SECONDS = 30 * 60;
const ADMIN_SECONDS = 12 * 3600;

const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

/** Google ID tokenini tekshiradi: imzo, muddat, kim uchun berilgani va email tasdiqlangani */
export async function verifyGoogle(credential, keys = googleKeys, audience = config.googleClientId) {
  const { payload } = await jwtVerify(credential, keys, {
    audience,
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
    algorithms: ['RS256'],
  });
  if (!payload.sub || payload.email_verified !== true) throw new Error('Google email tasdiqlanmagan');
  return { id: `google_${payload.sub}`, name: payload.name || payload.email, email: payload.email.toLowerCase(), photo: payload.picture ?? null };
}

const isAdminEmail = (email) => Boolean(config.adminEmail) && email === config.adminEmail;
const providerOf = (id) => ({ tg: 'Telegram', google: 'Google', mail: 'Email' })[id.split('_')[0]] ?? 'Mehmon';

/** Kirish (Google, admin) va admin panel API si. identify() dan OLDIN ulanadi. */
export function accountRoutes(store, { verify = verifyGoogle, keysReady = Boolean(config.googleClientId), sendReset = mailReady ? sendResetMail : null } = {}) {
  const router = express.Router();
  const loginLimit = rateLimit({
    windowMs: 15 * 60_000,
    limit: 8,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Urinishlar juda ko‘p. 15 daqiqadan so‘ng qayta kiring.' },
  });
  const grantAdmin = (req, res, email) =>
    res.cookie(ADMIN_COOKIE, signToken('admin', { email }, ADMIN_SECONDS), { ...cookieOptions(req, ADMIN_SECONDS, '/api/admin'), sameSite: 'strict' });

  const startSession = (req, res, { id, name, email, photo = null }) =>
    res.cookie(USER_COOKIE, signToken('user', { id, name, email, photo }, USER_SECONDS), cookieOptions(req, USER_SECONDS));

  /** Akkauntni ochadi. Shu brauzerda mehmon bo'lib yig'ilgan eski natija birinchi marta unga ko'chadi. */
  const openAccount = async (req, person, mutate = () => true) => {
    const guest = req.get('x-guest-id');
    const guestId = guest && /^[a-zA-Z0-9-]{16,64}$/.test(guest) ? `guest_${guest}` : null;
    const old = guestId && (await store.getUser(guestId));
    let created = false;
    const { result } = await store.updateUser(
      person.id,
      () => {
        created = true;
        return { ...newUser(person), ...old, id: person.id };
      },
      (u) => {
        if (!mutate(u)) return false;
        u.name = person.name;
        u.email = person.email;
        return true;
      },
    );
    if (created && old) await store.deleteUser(guestId);
    return result;
  };

  const isBlocked = async (id) => Boolean((await store.getUser(id))?.blocked);

  const registerLimit = rateLimit({
    windowMs: 60 * 60_000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Ro‘yxatdan o‘tishlar juda ko‘p. Bir soatdan so‘ng urinib ko‘ring.' },
  });
  const mailId = (email) => `mail_${crypto.createHash('sha256').update(email).digest('hex').slice(0, 24)}`;
  const credentials = (body) => ({
    email: String(body?.email ?? '').trim().toLowerCase().slice(0, 200),
    password: String(body?.password ?? '').slice(0, 200),
  });

  router.post('/auth/register', registerLimit, async (req, res) => {
    const { email, password } = credentials(req.body);
    const name = String(req.body?.name ?? '').trim().slice(0, 60);
    if (name.length < 2) return res.status(400).json({ error: 'Ismingizni yozing.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Email noto‘g‘ri yozilgan.' });
    if (password.length < 8) return res.status(400).json({ error: 'Parol kamida 8 belgidan iborat bo‘lsin.' });
    const taken = { error: 'Bu email band. «Kirish» orqali kiring.' };
    if (isAdminEmail(email)) return res.status(409).json(taken);
    const person = { id: mailId(email), name, email };
    const passwordHash = await hashPassword(password);
    const ok = await openAccount(req, person, (u) => {
      if (u.passwordHash) return false;
      u.passwordHash = passwordHash;
      return true;
    });
    if (!ok) return res.status(409).json(taken);
    startSession(req, res, person);
    res.json({ ok: true, admin: false });
  });

  router.post('/auth/login', loginLimit, async (req, res) => {
    const { email, password } = credentials(req.body);
    const id = mailId(email);
    const user = await store.getUser(id);
    const admin = isAdminEmail(email);
    if (!(await checkPassword(password, admin ? config.adminPasswordHash : user?.passwordHash))) {
      return res.status(401).json({ error: 'Email yoki parol noto‘g‘ri.' });
    }
    if (user?.blocked) return res.status(403).json({ error: BLOCKED_TEXT });
    const person = { id, name: user?.name ?? 'Admin', email };
    if (admin) {
      await openAccount(req, person);
      grantAdmin(req, res, email);
    }
    startSession(req, res, person);
    res.json({ ok: true, admin });
  });

  /* Parolni tiklash. Havola 30 daqiqa va bir marta ishlaydi: parol almashsa, print mos kelmaydi. */
  const print = (hash) => crypto.createHash('sha256').update(hash).digest('hex').slice(0, 16);
  const resetLink = (user) => `${config.siteUrl}/reset#${signToken('reset', { id: user.id, print: print(user.passwordHash) }, RESET_SECONDS)}`;
  const forgotLimit = rateLimit({
    windowMs: 15 * 60_000,
    limit: 6,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'So‘rovlar juda ko‘p. 15 daqiqadan so‘ng urinib ko‘ring.' },
  });

  router.post('/auth/forgot', forgotLimit, async (req, res) => {
    const { email } = credentials(req.body);
    if (!email) return res.status(400).json({ error: 'Emailingizni yozing.' });
    if (!sendReset) return res.status(503).json({ error: 'Xat yuborish hali sozlanmagan. Adminga yozing: u sizga tiklash havolasini beradi.' });
    // Javob doim bir xil: kimning akkaunti borligi begonaga bilinmasin
    res.json({ ok: true });
    const user = await store.getUser(mailId(email));
    if (!user?.passwordHash || user.blocked || Date.now() - (user.resetSentAt ?? 0) < 60_000) return;
    await store.updateUser(user.id, () => user, (u) => {
      u.resetSentAt = Date.now();
    });
    sendReset({ to: user.email, name: user.name, link: resetLink(user) }).catch((err) => console.error('[mail]', err.message));
  });

  router.post('/auth/reset', loginLimit, async (req, res) => {
    const { password } = credentials(req.body);
    if (password.length < 8) return res.status(400).json({ error: 'Parol kamida 8 belgidan iborat bo‘lsin.' });
    const token = readToken('reset', String(req.body?.token ?? ''));
    const user = token && (await store.getUser(token.id));
    const expired = { error: 'Havola eskirgan yoki ishlatilgan. Yangisini so‘rang.' };
    if (!user?.passwordHash) return res.status(400).json(expired);
    if (user.blocked) return res.status(403).json({ error: BLOCKED_TEXT });
    const passwordHash = await hashPassword(password);
    const { result: changed } = await store.updateUser(user.id, () => user, (u) => {
      if (print(u.passwordHash) !== token.print) return false;
      u.passwordHash = passwordHash;
      u.sessionsFrom = Date.now(); // boshqa qurilmalardagi eski sessiyalar yopiladi
      return true;
    });
    if (!changed) return res.status(400).json(expired);
    startSession(req, res, user);
    res.json({ ok: true });
  });

  router.get('/auth/config', (_req, res) => res.json({ googleClientId: config.googleClientId || null }));

  router.post('/auth/google', loginLimit, async (req, res) => {
    if (!keysReady) return res.status(503).json({ error: 'Google orqali kirish hali sozlanmagan (GOOGLE_CLIENT_ID).' });
    let person;
    try {
      person = await verify(String(req.body?.credential ?? ''));
    } catch (err) {
      console.error('[google]', err.message);
      return res.status(401).json({ error: 'Google akkauntini tasdiqlab bo‘lmadi. Qayta urinib ko‘ring.' });
    }
    await openAccount(req, person);
    if (await isBlocked(person.id)) return res.status(403).json({ error: BLOCKED_TEXT });
    startSession(req, res, person);
    const admin = isAdminEmail(person.email);
    if (admin) grantAdmin(req, res, person.email);
    res.json({ ok: true, admin });
  });

  router.post('/auth/logout', (_req, res) => {
    res.clearCookie(USER_COOKIE, { path: '/' }).clearCookie(ADMIN_COOKIE, { path: '/api/admin' }).json({ ok: true });
  });

  router.post('/admin/login', loginLimit, async (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const okPassword = await checkPassword(String(req.body?.password ?? '').slice(0, 200), config.adminPasswordHash);
    if (!okPassword || !isAdminEmail(email)) return res.status(401).json({ error: 'Email yoki parol noto‘g‘ri.' });
    grantAdmin(req, res, email);
    res.json({ ok: true });
  });

  router.post('/admin/logout', (_req, res) => res.clearCookie(ADMIN_COOKIE, { path: '/api/admin' }).json({ ok: true }));

  router.use('/admin', (req, res, next) => {
    const admin = readToken('admin', readCookie(req, ADMIN_COOKIE));
    if (!admin || !isAdminEmail(admin.email)) return res.status(401).json({ error: 'Admin sifatida kiring.' });
    req.admin = admin;
    next();
  });

  router.get('/admin/overview', async (req, res) => {
    const today = dayKey();
    const weekAgo = shiftDay(today, -6);
    const users = await store.listUsers();
    const sum = (pick) => users.reduce((total, u) => total + pick(u), 0);
    const answered = sum((u) => u.stats.quizTotal);
    res.set('cache-control', 'no-store').json({
      email: req.admin.email,
      totals: {
        users: users.length,
        today: users.filter((u) => u.lastActive === today).length,
        week: users.filter((u) => u.lastActive >= weekAgo).length,
        lessons: sum((u) => u.stats.lessons),
        chats: sum((u) => u.stats.chats),
        accuracy: answered ? Math.round((sum((u) => u.stats.quizCorrect) / answered) * 100) : 0,
      },
      services: [
        { name: 'AI ustoz', ok: aiReady(), note: aiReady() ? aiName : 'Demo rejim: kalit yo‘q yoki mablag‘ tugagan' },
        { name: 'Ovoz', ok: voiceEnabled(), note: config.ttsProvider },
        { name: 'Telegram bot', ok: Boolean(config.botToken && config.webAppUrl), note: !config.botToken ? 'BOT_TOKEN kiritilmagan' : !config.webAppUrl ? 'WEBAPP_URL kiritilmagan' : 'Sozlangan' },
        { name: 'Parol tiklash xati', ok: Boolean(sendReset), note: sendReset ? 'Sozlangan' : 'SMTP_USER va SMTP_PASS kiritilmagan' },
        { name: 'Google kirish', ok: keysReady, note: keysReady ? 'Sozlangan' : 'GOOGLE_CLIENT_ID kiritilmagan' },
      ],
      users: users
        .sort((a, b) => b.xp - a.xp)
        .map((u) => {
          const p = toProfile(u, today);
          return { id: p.id, name: p.name, contact: u.email ?? (u.username ? `@${u.username}` : null), provider: providerOf(u.id), xp: p.xp, level: p.level.title, streak: p.streak, stats: p.stats, lastActive: u.lastActive, blocked: Boolean(u.blocked), admin: isAdminEmail(u.email), hasPassword: Boolean(u.passwordHash) };
        }),
    });
  });

  const target = async (req, res) => {
    const user = await store.getUser(String(req.params.id));
    if (!user) res.status(404).json({ error: 'Foydalanuvchi topilmadi.' });
    return user;
  };

  router.post('/admin/users/:id/block', async (req, res) => {
    const user = await target(req, res);
    if (!user) return;
    if (isAdminEmail(user.email)) return res.status(400).json({ error: 'Admin akkauntini bloklab bo‘lmaydi.' });
    if (typeof req.body?.blocked !== 'boolean') return res.status(400).json({ error: 'So‘rov noto‘g‘ri.' });
    await store.updateUser(user.id, () => user, (u) => {
      u.blocked = req.body.blocked;
    });
    res.json({ ok: true });
  });

  router.post('/admin/users/:id/reset-link', async (req, res) => {
    const user = await target(req, res);
    if (!user) return;
    if (!user.passwordHash) return res.status(400).json({ error: 'Bu foydalanuvchi parol bilan kirmaydi.' });
    res.json({ link: resetLink(user) });
  });

  return router;
}
