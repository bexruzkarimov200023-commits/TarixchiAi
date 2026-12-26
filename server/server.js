import crypto from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import cors from 'cors';
import express from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import multer from 'multer';

import { accountRoutes } from './src/accounts.js';
import * as ai from './src/ai.js';
import { identify } from './src/auth.js';
import { config } from './src/config.js';
import { eventFor } from './src/data/calendar.js';
import { CHARACTERS, findCharacter, TEACHER_VOICE } from './src/data/characters.js';
import { QUIZ } from './src/data/quiz.js';
import { findTopic, TOPICS } from './src/data/topics.js';
import { demoTutor } from './src/tutor.js';
import { award, dayKey, newUser, toProfile, touch, XP } from './src/game.js';
import { JsonStore } from './src/store.js';
import { isVoice, speak, voiceEnabled } from './src/voice.js';

/* ---------- Yordamchilar ---------- */

const normalize = (s) => s.toLowerCase().replace(/[‘’'`´ʻʼ]/g, '').replace(/\s+/g, ' ').trim();
const cleanText = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

const cleanHistory = (list, limit) =>
  (Array.isArray(list) ? list : [])
    .slice(-limit)
    .map((m) => ({ role: m?.role === 'assistant' ? 'assistant' : 'user', content: cleanText(m?.content, 1500) }))
    .filter((m) => m.content);

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Hajmi cheklangan oddiy kesh (eng eskisi o'chiriladi) */
class BoundedMap extends Map {
  constructor(limit) {
    super();
    this.limit = limit;
  }
  set(key, value) {
    super.delete(key);
    super.set(key, value);
    if (this.size > this.limit) this.delete(this.keys().next().value);
    return this;
  }
}

const lessons = new BoundedMap(300); // lessonId -> dars
const audioCache = new BoundedMap(200); // matn+ovoz -> mp3

const aiFailure = ai.noteFailure;

/* ---------- Ilova ---------- */

export function createApp(store, accountOptions) {
  const app = express();
  app.set('trust proxy', 'loopback');
  app.disable('x-powered-by');
  app.use(cors({ origin: [...new Set(['http://localhost:3000', config.webAppUrl])].filter(Boolean) }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true, ai: ai.aiReady(), voice: voiceEnabled() }));

  app.use('/api', rateLimit({
    windowMs: 60_000,
    limit: 240,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'So‘rovlar juda ko‘p. Bir daqiqadan so‘ng urinib ko‘ring.' },
  }));
  app.use('/api', accountRoutes(store, accountOptions));
  app.use('/api', identify(config.botToken, store));

  // AI so'rovlari pullik, shu sabab ularga alohida qattiqroq chegara
  const aiLimit = rateLimit({
    windowMs: 60_000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => (/^(tg|google)_/.test(req.identity.id) ? req.identity.id : ipKeyGenerator(req.ip)),
    message: { error: 'Ustoz biroz charchadi. Bir daqiqadan so‘ng davom etamiz.' },
  });

  // Ovoz gapma-gap so'raladi, shuning uchun chegarasi kengroq
  const voiceLimit = rateLimit({
    windowMs: 60_000,
    limit: 90,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => (/^(tg|google)_/.test(req.identity.id) ? req.identity.id : ipKeyGenerator(req.ip)),
    message: { error: 'Ovoz so‘rovlari juda ko‘p. Bir daqiqa kuting.' },
  });

  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024, files: 1 } });

  /** Faollikni yozadi, kerak bo'lsa XP beradi: {reward, profile} */
  const progress = async (req, mutate) => {
    const { user, result } = await store.updateUser(req.identity.id, () => newUser(req.identity), (u) => {
      u.name = req.identity.name;
      u.username = req.identity.username ?? null;
      if (req.identity.email) u.email = req.identity.email;
      touch(u);
      return mutate(u) ?? { xp: 0, levelUp: null };
    });
    return { reward: result, profile: toProfile(user) };
  };

  /* ----- Profil va umumiy ma'lumot ----- */

  app.get('/api/me', async (req, res) => {
    const user = { ...((await store.getUser(req.identity.id)) ?? newUser(req.identity)), name: req.identity.name };
    res.json({ profile: toProfile(user), today: eventFor(dayKey()), account: req.identity.email ? { email: req.identity.email, photo: req.identity.photo } : null });
  });

  app.get('/api/topics', (_req, res) => {
    res.json({ topics: TOPICS.map(({ lesson, ...topic }) => topic) });
  });

  app.get('/api/characters', (_req, res) => {
    res.json({
      characters: CHARACTERS.map(({ persona, demo, ...c }) => ({ ...c, suggestions: demo.map((d) => d.q) })),
    });
  });

  /* ----- Jonli dars ----- */

  app.post('/api/lesson/generate', aiLimit, async (req, res) => {
    const preset = findTopic(req.body?.topicId);
    const topic = preset?.title ?? cleanText(req.body?.topic, 120);
    if (topic.length < 3) return res.status(400).json({ error: 'Mavzu nomini kiriting.' });

    const id = crypto.createHash('sha256').update(preset?.id ?? normalize(topic)).digest('hex').slice(0, 16);
    let lesson = lessons.get(id);

    if (!lesson && ai.aiReady()) {
      try {
        const generated = await ai.generateLesson(preset ? `${preset.title} (${preset.period})` : topic);
        if (generated.rejected) return res.status(422).json({ error: 'Bu mavzu tarixga oid emas. Boshqa mavzu tanlang.' });
        lesson = { ...generated, id, key: preset?.id ?? id, demo: false };
        lessons.set(id, lesson);
      } catch (err) {
        aiFailure('lesson', err);
      }
    }
    if (!lesson && preset) {
      lesson = { ...preset.lesson, title: preset.title, id, key: preset.id, demo: true };
      // AI yoqilgan bo'lsa vaqtinchalik nosozlik: keyingi safar yana urinib ko'riladi
      lessons.set(id, lesson);
      if (ai.aiReady()) setTimeout(() => lessons.get(id) === lesson && lessons.delete(id), 30 * 60_000).unref();
    }
    if (!lesson) {
      return res.status(503).json({ error: ai.aiReady() ? 'Ustoz hozir javob bera olmadi. Qayta urinib ko‘ring.' : 'O‘z mavzuingiz bo‘yicha dars uchun ishlaydigan AI kaliti kerak.' });
    }
    const { expectedAnswer, keywords, key, ...safe } = lesson;
    res.json({ lesson: { ...safe, voice: TEACHER_VOICE } });
  });

  const requireLesson = (req, res) => {
    const lesson = lessons.get(req.body?.lessonId);
    if (!lesson) res.status(404).json({ error: 'Dars muddati tugagan. Mavzuni qayta oching.' });
    return lesson;
  };

  app.post('/api/lesson/check', aiLimit, async (req, res) => {
    const lesson = requireLesson(req, res);
    if (!lesson) return;
    const answer = cleanText(req.body?.answer, 600);
    if (!answer) return res.status(400).json({ error: 'Javob bo‘sh. Gapiring yoki yozing.' });

    let result = null;
    if (ai.aiReady()) {
      try {
        result = await ai.checkAnswer(lesson, answer);
      } catch (err) {
        aiFailure('check', err);
      }
    }
    if (!result) {
      const said = normalize(answer);
      const correct = (lesson.keywords ?? [lesson.expectedAnswer]).some((k) => said.includes(normalize(k)));
      result = correct
        ? { verdict: 'correct', feedback: `Barakalla! Juda to‘g‘ri: ${lesson.expectedAnswer}. Diqqat bilan tinglaganingiz sezilib turibdi.` }
        : { verdict: 'wrong', feedback: `Yaxshi urinish! To‘g‘ri javob: ${lesson.expectedAnswer}. Hechqisi yo‘q, endi buni albatta eslab qolasiz.` };
    }
    const outcome = await progress(req, (u) => (result.verdict === 'correct' ? award(u, `answer:${lesson.key}`, XP.lessonAnswer) : null));
    res.json({ ...result, ...outcome });
  });

  app.post('/api/lesson/complete', async (req, res) => {
    const lesson = requireLesson(req, res);
    if (!lesson) return;
    res.json(await progress(req, (u) => {
      const reward = award(u, `lesson:${lesson.key}`, XP.lesson);
      if (reward.xp) u.stats.lessons += 1;
      return reward;
    }));
  });

  /* ----- Tarixiy suhbat ----- */

  app.post('/api/chat/character', aiLimit, async (req, res) => {
    const character = findCharacter(req.body?.characterId);
    if (!character) return res.status(400).json({ error: 'Bunday tarixiy shaxs topilmadi.' });
    const message = cleanText(req.body?.message, 1000);
    if (!message) return res.status(400).json({ error: 'Savolingizni yozing.' });
    const history = cleanHistory(req.body?.history, 12);

    let reply = null;
    if (ai.aiReady()) {
      try {
        reply = await ai.characterReply(character, history, message);
      } catch (err) {
        aiFailure('chat', err);
      }
    }
    const demo = !reply;
    if (!reply) {
      const said = normalize(message);
      const match = character.demo.find((d) => normalize(d.q) === said)
        ?? character.demo.find((d) => d.keys.some((k) => said.includes(normalize(k))));
      reply = match?.a ?? `Savoling yaxshi, ammo hozir faqat tayyor suhbatlarimni ayta olaman. Mendan masalan shuni so‘ra: «${character.demo[0].q}»`;
    }
    const outcome = await progress(req, (u) => {
      u.stats.chats += 1;
      return award(u, `chat:${u.stats.chats}`, XP.chat);
    });
    res.json({ reply, demo, voice: character.voice, ...outcome });
  });

  /* ----- Ustoz bilan jonli suhbat ----- */

  app.post('/api/chat/teacher', aiLimit, async (req, res) => {
    const message = cleanText(req.body?.message, 1000);
    if (!message) return res.status(400).json({ error: 'Gapingiz eshitilmadi.' });
    const history = cleanHistory(req.body?.history, 20);
    let answer = null;
    if (ai.aiReady()) {
      try {
        answer = await ai.tutorReply(history, message, req.identity.name, req.body?.teacher === 'teacher-m' ? 'Sardor' : 'Madina');
      } catch (err) {
        aiFailure('teacher', err);
      }
    }
    answer ??= demoTutor(history, message, normalize);
    const outcome = await progress(req, (u) => {
      u.stats.chats += 1;
      return award(u, `chat:${u.stats.chats}`, XP.chat);
    });
    res.json({ ...answer, ...outcome });
  });

  app.post('/api/chat/teacher/report', aiLimit, async (req, res) => {
    const history = cleanHistory(req.body?.history, 60);
    const turns = history.filter((m) => m.role === 'user').length;
    let advice = '';
    if (turns >= 2 && ai.aiReady()) {
      try {
        advice = await ai.sessionAdvice(history);
      } catch (err) {
        aiFailure('report', err);
      }
    }
    advice ||= turns >= 3
      ? 'Faol suhbat bo‘ldi! Bugun eshitgan sanalaringizni bir marta ovoz chiqarib takrorlang, shunda uzoq eslab qolasiz.'
      : 'Yaxshi boshlanish! Keyingi safar ustozga ko‘proq savol bering, suhbat shunda qiziydi.';
    const outcome = await progress(req, (u) => (turns >= 3 ? award(u, 'live', XP.live) : null));
    res.json({ advice, ...outcome });
  });

  /* ----- Ovoz ----- */

  app.post('/api/voice/tts', voiceLimit, async (req, res) => {
    const input = cleanText(req.body?.text, 4000);
    if (!input) return res.status(400).json({ error: 'Matn bo‘sh.' });
    if (!voiceEnabled()) return res.status(503).json({ error: 'Ovoz xizmati yoqilmagan.' });
    const voice = isVoice(req.body?.voice) ? req.body.voice : TEACHER_VOICE;
    const key = crypto.createHash('sha256').update(`${voice}\n${input}`).digest('hex');
    let audio = audioCache.get(key);
    if (!audio) {
      try {
        audio = await speak(input, voice);
        audioCache.set(key, audio);
      } catch (err) {
        aiFailure('tts', err);
        return res.status(502).json({ error: 'Ovoz yaratib bo‘lmadi.' });
      }
    }
    res.type('audio/mpeg').send(audio);
  });

  app.post('/api/voice/stt', aiLimit, upload.single('audio'), async (req, res) => {
    if (!req.file?.size) return res.status(400).json({ error: 'Audio fayl kelmadi.' });
    if (!ai.aiReady()) return res.status(503).json({ error: 'AI ovoz tanish yoqilmagan. Javobni yozib yuboring.', code: 'AI_DISABLED' });
    const type = req.file.mimetype.split(';')[0];
    const ext = { 'audio/webm': 'webm', 'video/webm': 'webm', 'audio/mp4': 'mp4', 'video/mp4': 'mp4', 'audio/ogg': 'ogg', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-m4a': 'm4a' }[type];
    if (!ext) return res.status(415).json({ error: 'Bu audio format qo‘llab-quvvatlanmaydi.' });
    try {
      const text = await ai.transcribe(req.file.buffer, `ovoz.${ext}`, type);
      if (!text) return res.status(422).json({ error: 'Ovozingiz eshitilmadi. Mikrofonga yaqinroq gapiring.' });
      res.json({ text });
    } catch (err) {
      aiFailure('stt', err);
      if (!ai.aiReady()) return res.status(503).json({ error: 'AI ovoz tanish hozir ishlamayapti.', code: 'AI_DISABLED' });
      res.status(502).json({ error: 'Ovozni tanib bo‘lmadi. Qayta urinib ko‘ring yoki yozib yuboring.' });
    }
  });

  /* ----- DTM trener ----- */

  app.get('/api/quiz', (_req, res) => {
    const questions = shuffle(QUIZ).slice(0, 5).map((q) => {
      const options = shuffle(q.options);
      return { id: q.id, question: q.question, options, correctIndex: options.indexOf(q.options[0]), explanation: q.explanation };
    });
    res.json({ questions, xpPerQuestion: XP.quiz });
  });

  app.post('/api/quiz/answer', aiLimit, async (req, res) => {
    const question = QUIZ.find((q) => q.id === req.body?.questionId);
    const answer = req.body?.answer;
    if (!question || !question.options.includes(answer)) return res.status(400).json({ error: 'Savol yoki javob noto‘g‘ri yuborildi.' });
    const correct = answer === question.options[0];
    const outcome = await progress(req, (u) => {
      u.stats.quizTotal += 1;
      if (!correct) return null;
      u.stats.quizCorrect += 1;
      return award(u, `quiz:${question.id}`, XP.quiz);
    });
    let explanation = question.explanation;
    if (!correct && ai.aiReady()) {
      try {
        explanation = await ai.explainMistake(question.question, answer, question.options[0], explanation);
      } catch (err) {
        aiFailure('quiz', err);
      }
    }
    res.json({ correct, explanation, ...outcome });
  });

  /* ----- Xatolar ----- */

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Bunday manzil yo‘q.' }));
  app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Audio juda katta (15 MB gacha).' : 'Audio faylni qabul qilib bo‘lmadi.' });
    }
    const status = err.status >= 400 && err.status < 500 ? err.status : 500;
    if (status === 500) console.error('[server]', err);
    res.status(status).json({ error: status === 500 ? 'Serverda xatolik yuz berdi.' : 'So‘rov noto‘g‘ri.' });
  });

  return app;
}

/* ---------- Ishga tushirish ---------- */

async function main() {
  const store = await new JsonStore(config.dbFile).init();
  let bot = null;

  const server = createApp(store).listen(config.port, (err) => {
    if (err) {
      console.error(err.code === 'EADDRINUSE' ? `${config.port}-port band. .env faylida PORT ni o‘zgartiring.` : err);
      process.exit(1);
    }
    console.log(`TarixAI server: http://localhost:${config.port}  |  AI: ${ai.aiReady() ? ai.aiName : 'DEMO rejim (AI kaliti yo‘q)'}`);
  });

  // Next.js proksi ulanishlarni qayta ishlatadi: Node'ning 5 soniyalik chegarasi ECONNRESET (500) berardi
  server.keepAliveTimeout = 75_000;
  server.headersTimeout = 80_000;

  if (config.botToken && config.runBot) {
    const { startBot } = await import('../bot/bot.js');
    bot = startBot({ token: config.botToken, webAppUrl: config.webAppUrl });
  } else {
    console.log(config.botToken ? 'Telegram bot: alohida jarayonda (RUN_BOT=false)' : 'Telegram bot: o‘chiq (BOT_TOKEN yo‘q)');
  }

  const shutdown = async () => {
    server.close();
    await Promise.allSettled([bot?.stop(), store.flush()]);
    process.exit(0);
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) await main();
