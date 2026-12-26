import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(root, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const backend =
  process.env.BACKEND_URL ||
  (process.env.NODE_ENV === 'production'
    ? 'https://tarixaiserver-production.up.railway.app'
    : 'http://127.0.0.1:5000');

const allowedDevOrigins = ['*.trycloudflare.com', '*.ngrok-free.app', '*.ngrok-free.dev', '*.ngrok.app'];
try {
  allowedDevOrigins.push(new URL(process.env.WEBAPP_URL).hostname);
} catch {
  // WEBAPP_URL hali kiritilmagan
}

/** @type {import('next').NextConfig} */
export default {
  turbopack: { root },
  allowedDevOrigins,
  experimental: { proxyTimeout: 120_000 },
  // Brauzer faqat bitta domen bilan ishlaydi: /api so'rovlari Express serverga uzatiladi.
  // Shu sabab Telegram uchun bitta HTTPS tunnel (3000-port) yetarli.
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${backend}/api/:path*` }];
  },
};
