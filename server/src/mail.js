import nodemailer from 'nodemailer';
import { config } from './config.js';

const { host, port, user, pass } = config.smtp;
export const mailReady = Boolean(user && pass);
const transport = mailReady ? nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } }) : null;

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function sendResetMail({ to, name, link }) {
  return transport.sendMail({
    from: { name: 'TarixAI', address: user },
    to,
    subject: 'TarixAI: parolni tiklash',
    text: `Salom, ${name}!\n\nYangi parol o‘rnatish uchun havolani oching (30 daqiqa ishlaydi):\n${link}\n\nBuni siz so‘ramagan bo‘lsangiz, xatga e’tibor bermang.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:460px;margin:auto;padding:28px;background:#0B192C;color:#eef3fa;border-radius:16px">
<h1 style="color:#D4AF37;margin:0 0 12px">TarixAI</h1>
<p>Salom, ${escapeHtml(name)}!</p>
<p>Yangi parol o‘rnatish uchun tugmani bosing. Havola 30 daqiqa ishlaydi.</p>
<p style="margin:24px 0"><a href="${escapeHtml(link)}" style="background:#D4AF37;color:#1b1503;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:bold">Yangi parol o‘rnatish</a></p>
<p style="color:#a9bbd2;font-size:13px">Buni siz so‘ramagan bo‘lsangiz, xatga e’tibor bermang.</p></div>`,
  });
}
