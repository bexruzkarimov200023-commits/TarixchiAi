// Admin email va parolini o'rnatadi:  npm run admin -- email@gmail.com yangiParol
// Parolning o'zi hech qayerga yozilmaydi, .env ga faqat scrypt xeshi tushadi.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config, ROOT } from './src/config.js';
import { hashPassword } from './src/session.js';

const [email, password] = process.argv.slice(2);
if (!/^\S+@\S+\.\S+$/.test(email ?? '') || (password ?? '').length < 8) {
  console.error('Foydalanish: npm run admin -- email@gmail.com parol   (parol kamida 8 belgi)');
  process.exit(1);
}
const file = path.join(ROOT, '.env');
let env = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8');
const set = (key, value) => {
  const line = `${key}=${value}`;
  const pattern = new RegExp(`^${key}=.*$`, 'm');
  env = pattern.test(env) ? env.replace(pattern, () => line) : `${env.trimEnd()}\n${line}\n`;
};
set('ADMIN_EMAIL', email.toLowerCase());
set('ADMIN_PASSWORD_HASH', await hashPassword(password));
if (!config.sessionSecret) set('SESSION_SECRET', crypto.randomBytes(32).toString('hex'));
fs.writeFileSync(file, env);
console.log(`Admin saqlandi: ${email.toLowerCase()}. Serverni qayta ishga tushiring.`);
