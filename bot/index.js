// Botni serverdan alohida ishga tushirish: npm run bot  (.env da RUN_BOT=false qiling)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { startBot } from './bot.js';

dotenv.config({ path: path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.env'), quiet: true });

const token = process.env.BOT_TOKEN?.trim();
if (!token) {
  console.error('BOT_TOKEN topilmadi. .env faylini to‘ldiring.');
  process.exit(1);
}
const bot = startBot({ token, webAppUrl: process.env.WEBAPP_URL?.trim().replace(/\/$/, '') });
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => bot.stop());
