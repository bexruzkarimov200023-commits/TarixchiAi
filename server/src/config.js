import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.join(here, '..', '..');
dotenv.config({ path: path.join(ROOT, '.env'), quiet: true });

const env = process.env;
const productionFrontendUrl = process.env.NODE_ENV === 'production'
  ? 'https://tarixchi-2aw6cp3jk-bexruzkarimov200023-1857s-projects.vercel.app'
  : '';
const webAppUrl = env.WEBAPP_URL?.trim().replace(/\/$/, '') || productionFrontendUrl;

export const config = {
  port: Number(env.PORT) || 5000,
  openaiKey: env.OPENAI_API_KEY?.trim() || '',
  geminiKey: env.GEMINI_API_KEY?.trim() || '',
  geminiModel: env.GEMINI_MODEL || 'gemini-flash-latest',
  chatModel: env.CHAT_MODEL || 'gpt-4o-mini',
  ttsModel: env.TTS_MODEL || 'tts-1',
  ttsProvider: env.TTS_PROVIDER || 'uzbek', // uzbek | openai | off
  sttModel: env.STT_MODEL || 'whisper-1',
  botToken: env.BOT_TOKEN?.trim() || '',
  webAppUrl,
  googleClientId: env.GOOGLE_CLIENT_ID?.trim() || '',
  adminEmail: env.ADMIN_EMAIL?.trim().toLowerCase() || '',
  adminPasswordHash: env.ADMIN_PASSWORD_HASH?.trim() || '',
  sessionSecret: env.SESSION_SECRET?.trim() || '',
  smtp: {
    host: env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(env.SMTP_PORT) || 465,
    user: env.SMTP_USER?.trim() || '',
    pass: env.SMTP_PASS?.replace(/\s/g, '') || '',
  },
  siteUrl: (env.SITE_URL?.trim() || webAppUrl || 'http://localhost:3000').replace(/\/$/, ''),
  runBot: env.RUN_BOT !== 'false',
  dbFile: env.DB_FILE || path.join(here, '..', 'data', 'db.json'),
};
