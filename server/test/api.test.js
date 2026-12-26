import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

// Testlar haqiqiy .env ga bog'liq bo'lmasligi va pullik API chaqirmasligi kerak
const TOKEN = '123456:TEST-TOKEN';
process.env.OPENAI_API_KEY = '';
process.env.GEMINI_API_KEY = '';
process.env.BOT_TOKEN = TOKEN;
process.env.TTS_PROVIDER = 'off';
process.env.SESSION_SECRET = 'sinov';
process.env.ADMIN_EMAIL = 'admin@test.uz';
process.env.GOOGLE_CLIENT_ID = 'client-1';
const { hashPassword, signToken, readToken } = await import('../src/session.js');
const { config } = await import('../src/config.js');
config.adminPasswordHash = await hashPassword('Sinov-parol1');
const { generateKeyPair, SignJWT } = await import('jose');
const { verifyGoogle } = await import('../src/accounts.js');
const { publicKey, privateKey } = await generateKeyPair('RS256');
const googleToken = (claims = {}, key = privateKey) =>
  new SignJWT({ email: 'ali@gmail.com', email_verified: true, name: 'Ali', ...claims }).setProtectedHeader({ alg: 'RS256' })
    .setSubject(claims.sub ?? '77').setIssuer(claims.iss ?? 'https://accounts.google.com').setAudience(claims.aud ?? 'client-1').setExpirationTime(claims.exp ?? '1h').sign(key);

const { createApp } = await import('../server.js');
const { JsonStore } = await import('../src/store.js');
const { verifyInitData } = await import('../src/auth.js');
const { award, newUser, toProfile, touch } = await import('../src/game.js');
const { QUIZ } = await import('../src/data/quiz.js');
const { TOPICS } = await import('../src/data/topics.js');
const { speakable } = await import('../src/uzbek.js');
const { eventFor } = await import('../src/data/calendar.js');

const mails = [];
let base, server, dir, store;
const guest = () => ({ 'x-guest-id': crypto.randomUUID(), 'content-type': 'application/json' });
const member = () => ({ cookie: `tarixai_user=${signToken('user', { id: `mail_${crypto.randomUUID()}`, name: 'Sinov', email: 's@test.uz' }, 60)}`, 'content-type': 'application/json' });
const call = async (url, headers, body) => {
  const res = await fetch(base + url, { method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify(body) });
  return { status: res.status, data: await res.json() };
};
const sign = (fields, token = TOKEN) => {
  const check = Object.entries(fields).map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(token).digest();
  return new URLSearchParams({ ...fields, hash: crypto.createHmac('sha256', secret).update(check).digest('hex') }).toString();
};
const now = () => String(Math.floor(Date.now() / 1000));

before(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tarixai-'));
  store = await new JsonStore(path.join(dir, 'db.json')).init();
  server = createApp(store, { sendReset: async (m) => { mails.push(m); }, verify: (c) => verifyGoogle(c, publicKey) }).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  server.close();
  await store.flush();
  await fs.rm(dir, { recursive: true, force: true });
});

test('Telegram initData: haqiqiy, soxta va eskirgan', async () => {
  const user = JSON.stringify({ id: 42, first_name: 'Ali' });
  assert.equal(verifyInitData(sign({ auth_date: now(), user }), TOKEN).id, 42);
  assert.equal(verifyInitData(sign({ auth_date: now(), user }, 'boshqa'), TOKEN), null);
  assert.equal(verifyInitData(sign({ auth_date: '1000', user }), TOKEN), null);
  assert.equal(verifyInitData('hash=zz', TOKEN), null);
  const ok = await call('/api/me', { 'x-telegram-init-data': sign({ auth_date: now(), user }) });
  assert.equal(ok.data.profile.id, 'tg_42');
  assert.equal(ok.data.profile.name, 'Ali');
  assert.equal((await call('/api/me', { 'x-telegram-init-data': 'user=x&hash=00' })).status, 401);
  assert.equal((await call('/api/me', {})).status, 401);
});

test('dars: yaratish, tekshirish, yakunlash; XP bir kunda bir marta', async () => {
  const h = member();
  for (const t of TOPICS) {
    const { status, data } = await call('/api/lesson/generate', h, { topicId: t.id });
    assert.equal(status, 200);
    assert.equal(data.lesson.expectedAnswer, undefined);
    assert.ok(data.lesson.intro && data.lesson.question && data.lesson.conclusion);
  }
  const { lesson } = (await call('/api/lesson/generate', h, { topicId: 'amir-temur' })).data;
  assert.equal((await call('/api/lesson/check', h, { lessonId: lesson.id, answer: 'Buxoro' })).data.verdict, 'wrong');
  const right = (await call('/api/lesson/check', h, { lessonId: lesson.id, answer: 'Menimcha SAMARQAND' })).data;
  assert.equal(right.verdict, 'correct');
  assert.equal(right.reward.xp, 20);
  assert.equal((await call('/api/lesson/complete', h, { lessonId: lesson.id })).data.profile.xp, 50);
  assert.equal((await call('/api/lesson/complete', h, { lessonId: lesson.id })).data.reward.xp, 0);
  assert.equal((await call('/api/lesson/check', h, { lessonId: 'yoq', answer: 'a' })).status, 404);
  assert.equal((await call('/api/lesson/generate', h, { topic: 'Rim imperiyasi' })).status, 503);
});

test('suhbat, test savollari va ovoz', async () => {
  const h = member();
  const chat = (await call('/api/chat/character', h, { characterId: 'ulugbek', message: 'Nechta yulduzni o‘rgangansiz?' })).data;
  assert.match(chat.reply, /1018/);
  assert.equal((await call('/api/chat/character', h, { characterId: 'x', message: 'a' })).status, 400);

  const { questions } = (await call('/api/quiz', h)).data;
  assert.equal(new Set(questions.map((q) => q.id)).size, 5);
  const [q] = questions;
  const good = (await call('/api/quiz/answer', h, { questionId: q.id, answer: q.options[q.correctIndex] })).data;
  assert.equal(good.correct, true);
  assert.equal(good.reward.xp, 10);
  const bad = (await call('/api/quiz/answer', h, { questionId: q.id, answer: q.options[(q.correctIndex + 1) % 4] })).data;
  assert.equal(bad.correct, false);

  assert.equal((await call('/api/voice/tts', h, { text: 'Salom' })).status, 503);
  const form = new FormData();
  form.append('audio', new Blob(['x'], { type: 'audio/webm' }), 'a.webm');
  assert.equal((await fetch(`${base}/api/voice/stt`, { method: 'POST', headers: { cookie: h.cookie }, body: form })).status, 503);
});

test('ustoz bilan jonli suhbat', async () => {
  const h = member();
  const history = [];
  const say = async (message) => {
    const { data } = await call('/api/chat/teacher', h, { message, history });
    history.push({ role: 'user', content: message }, { role: 'assistant', content: data.reply });
    return data;
  };
  assert.match((await say('Menga Bobur haqida gapirib bering')).reply, /qaysi jangda/);
  assert.equal((await say('Panipat jangida')).mark, 'correct');
  assert.equal((await say('Navoiy haqida-chi?')).mark, null);
  assert.equal((await say('bilmayman')).mark, 'wrong');
  const report = (await call('/api/chat/teacher/report', h, { history })).data;
  assert.ok(report.advice);
  assert.equal(report.reward.xp, 25);
});

test('raqam va sanalar o‘zbekcha o‘qiladi', () => {
  assert.equal(speakable('1336-yilda'), 'bir ming uch yuz o‘ttiz oltinchi yilda');
  assert.equal(speakable('1483–1485-yillarda 1018 ta yulduz'), 'bir ming to‘rt yuz sakson uchinchi, bir ming to‘rt yuz sakson beshinchi yillarda bir ming o‘n sakkiz ta yulduz');
  assert.equal(speakable('mil. avv. VI asrda Kir II. V. Vyatkin'), 'miloddan avvalgi oltinchi asrda Kir ikkinchi. V. Vyatkin');
  assert.equal(speakable('20% va 21-aprel, 1526-yil'), 'yigirma foiz va yigirma birinchi aprel, bir ming besh yuz yigirma oltinchi yil');
});

test('Google orqali kirish: soxta tokenlar rad etiladi, mehmon natijasi ko‘chadi', async () => {
  const other = await generateKeyPair('RS256');
  for (const bad of ['x', await googleToken({}, other.privateKey), await googleToken({ aud: 'boshqa' }), await googleToken({ iss: 'https://evil.uz' }), await googleToken({ exp: 1000 }), await googleToken({ email_verified: false })]) {
    await assert.rejects(verifyGoogle(bad, publicKey));
  }
  const h = guest();
  const guestId = `guest_${h['x-guest-id']}`;
  await store.updateUser(guestId, () => newUser({ id: guestId, name: 'Mehmon' }), (u) => { u.xp = 2; });
  const res = await fetch(`${base}/api/auth/google`, { method: 'POST', headers: h, body: JSON.stringify({ credential: await googleToken() }) });
  assert.deepEqual(await res.json(), { ok: true, admin: false });
  const cookie = res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  const me = (await call('/api/me', { ...h, cookie })).data;
  assert.deepEqual([me.profile.id, me.profile.xp, me.account.email], ['google_77', 2, 'ali@gmail.com']);
  assert.equal(await store.getUser(guestId), null);
  assert.equal((await call('/api/me', h)).data.code, 'LOGIN_REQUIRED');
  assert.equal((await call('/api/admin/overview', { cookie })).status, 401);
  const boss = await fetch(`${base}/api/auth/google`, { method: 'POST', headers: guest(), body: JSON.stringify({ credential: await googleToken({ email: 'Admin@test.uz', sub: '1' }) }) });
  assert.equal((await boss.json()).admin, true);
});

test('email bilan ro‘yxatdan o‘tish va kirish', async () => {
  const post = async (url, body) => {
    const res = await fetch(base + url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return { status: res.status, data: await res.json(), cookie: res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ') };
  };
  for (const path of ['/api/me', '/api/topics', '/api/quiz', '/api/characters']) assert.equal((await call(path, guest())).status, 401, path);
  const form = { name: 'Vali', email: 'Vali@Mail.uz', password: 'uzun-parol' };
  assert.equal((await post('/api/auth/register', { ...form, password: 'qisqa' })).status, 400);
  assert.equal((await post('/api/auth/register', { ...form, email: 'admin@test.uz' })).status, 409);
  const made = await post('/api/auth/register', form);
  assert.equal(made.status, 200);
  const me = await call('/api/me', { cookie: made.cookie });
  assert.deepEqual([me.data.profile.name, me.data.account.email], ['Vali', 'vali@mail.uz']);
  assert.equal(JSON.stringify(me.data).includes('scrypt'), false);
  assert.equal((await post('/api/auth/register', { ...form, password: 'boshqa-parol' })).status, 409);
  assert.equal((await post('/api/auth/login', { ...form, password: 'xato-parol' })).status, 401);
  assert.equal((await post('/api/auth/login', form)).status, 200);
  const boss = await post('/api/auth/login', { email: 'admin@test.uz', password: 'Sinov-parol1' });
  assert.equal(boss.data.admin, true);
  assert.equal((await call('/api/admin/overview', { cookie: boss.cookie })).status, 200);
  assert.equal((await call('/api/admin/overview', { cookie: made.cookie })).status, 401);
});

test('parolni tiklash va bloklash', async () => {
  const post = async (url, body, cookie = '') => {
    const res = await fetch(base + url, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) });
    return { status: res.status, data: await res.json(), cookie: res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ') };
  };
  const email = 'unutgan@mail.uz';
  const old = await post('/api/auth/register', { name: 'Unutgan', email, password: 'eski-parol' });
  assert.equal((await post('/api/auth/forgot', { email: 'yoq@mail.uz' })).status, 200);
  assert.equal(mails.length, 0);
  assert.equal((await post('/api/auth/forgot', { email })).status, 200);
  assert.equal((await post('/api/auth/forgot', { email })).status, 200);
  assert.equal(mails.length, 1);
  const token = mails[0].link.split('#')[1];
  assert.equal((await post('/api/auth/reset', { token: old.cookie.split('=')[1], password: 'yangi-parol' })).status, 400);
  assert.equal((await post('/api/auth/reset', { token, password: 'qisqa' })).status, 400);
  const fresh = await post('/api/auth/reset', { token, password: 'yangi-parol' });
  assert.equal(fresh.status, 200);
  assert.equal((await post('/api/auth/reset', { token, password: 'uchinchi-parol' })).status, 400);
  assert.equal((await call('/api/me', { cookie: old.cookie })).status, 401);
  assert.equal((await call('/api/me', { cookie: fresh.cookie })).status, 200);

  const { id } = (await call('/api/me', { cookie: fresh.cookie })).data.profile;
  const path = `/api/admin/users/${id}/block`;
  assert.equal((await post(path, { blocked: true }, fresh.cookie)).status, 401);
  const admin = `tarixai_admin=${signToken('admin', { email: 'admin@test.uz' }, 60)}`;
  assert.equal((await post(path, { blocked: true }, admin)).status, 200);
  assert.equal((await call('/api/me', { cookie: fresh.cookie })).data.code, 'BLOCKED');
  assert.equal((await post('/api/auth/login', { email, password: 'yangi-parol' })).status, 403);
  await post(path, { blocked: false }, admin);
  assert.equal((await call('/api/me', { cookie: fresh.cookie })).status, 200);
  assert.match((await post(`/api/admin/users/${id}/reset-link`, {}, admin)).data.link, /\/reset#/);
  const boss = (await store.listUsers()).find((u) => u.email === 'admin@test.uz');
  assert.equal((await post(`/api/admin/users/${boss.id}/block`, { blocked: true }, admin)).status, 400);
});

test('admin: parol, himoya va ro‘yxat', async () => {
  const json = { 'content-type': 'application/json' };
  assert.equal((await call('/api/admin/overview', {})).status, 401);
  const forged = signToken('user', { email: 'admin@test.uz' }, 60);
  assert.equal(readToken('admin', forged), null);
  assert.equal((await call('/api/admin/overview', { cookie: `tarixai_admin=${forged}` })).status, 401);
  assert.equal((await call('/api/admin/login', json, { email: 'admin@test.uz', password: 'xato' })).status, 401);
  assert.equal((await call('/api/admin/login', json, { email: 'boshqa@test.uz', password: 'Sinov-parol1' })).status, 401);
  const res = await fetch(`${base}/api/admin/login`, { method: 'POST', headers: json, body: JSON.stringify({ email: ' ADMIN@test.uz', password: 'Sinov-parol1' }) });
  assert.equal(res.status, 200);
  const [raw] = res.headers.getSetCookie();
  assert.match(raw, /HttpOnly/i);
  const { status, data } = await call('/api/admin/overview', { cookie: raw.split(';')[0] });
  assert.equal(status, 200);
  assert.ok(data.users.some((u) => u.contact === 'ali@gmail.com' && u.provider === 'Google'));
  for (let i = 0; i < 9; i++) await call('/api/admin/login', json, { email: 'a', password: 'b' });
  assert.equal((await call('/api/admin/login', json, { email: 'admin@test.uz', password: 'Sinov-parol1' })).status, 429);
});

test('streak va darajalar', () => {
  const u = newUser({ id: 'a', name: 'A' });
  touch(u, '2026-02-27');
  touch(u, '2026-02-28');
  touch(u, '2026-02-28');
  touch(u, '2026-03-01');
  assert.equal(u.streak, 3);
  assert.equal(toProfile(u, '2026-03-02').streak, 3);
  assert.equal(toProfile(u, '2026-03-03').streak, 0);
  assert.equal(award(u, 'k', 100, '2026-03-01').levelUp, 'O‘nboshi');
  assert.equal(award(u, 'k', 100, '2026-03-01').xp, 0);
});

test('ma’lumotlar butunligi va saqlash', async () => {
  for (const q of QUIZ) assert.equal(new Set(q.options).size, 4, q.id);
  assert.deepEqual([eventFor('2026-12-26').isToday, eventFor('2026-12-26').year], [true, 1530]);
  assert.equal(eventFor('2027-01-02').title, 'Mustaqillik referendumi');
  await store.updateUser('saqlash', () => newUser({ id: 'saqlash', name: 'S' }), (u) => { u.xp = 7; });
  await store.flush();
  const again = await new JsonStore(path.join(dir, 'db.json')).init();
  assert.equal((await again.getUser('saqlash')).xp, 7);
});
