# TarixAI

O‘zbekiston va jahon tarixini ovozli va interaktiv o‘rgatadigan Telegram Mini App va veb-ilova.

| Papka | Vazifasi |
|---|---|
| `server/` | Express API (5000-port), AI, ovoz, XP va ma’lumotlar |
| `client/` | Next.js ilova (3000-port) |
| `bot/` | Telegram bot (server bilan birga ishga tushadi) |

## Ishga tushirish

Node.js 20.9 yoki yangiroq kerak. Loyiha papkasida:

```bash
npm install
copy .env.example .env    # faqat .env yo‘q bo‘lsa
npm run dev               # server + bot + client
```

Keyin http://localhost:3000 ni oching. Tayyor versiya uchun: `npm run build`, so‘ng `npm start`. Testlar: `npm test`.

## .env

| O‘zgaruvchi | Izoh |
|---|---|
| `GEMINI_API_KEY` | Google AI Studio kaliti: https://aistudio.google.com/apikey |
| `OPENAI_API_KEY` | OpenAI kaliti (hisobda mablag‘ bo‘lishi kerak) |
| `TTS_PROVIDER` | `uzbek` (standart, kalitsiz), `openai` yoki `off` |
| `GOOGLE_CLIENT_ID` | Google orqali kirish uchun, pastga qarang |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET` | `npm run admin` o‘zi to‘ldiradi |
| `BACKEND_URL` | Frontend API serveri; production’da Railway manzili standart sifatida ishlatiladi |
| `BOT_TOKEN`, `WEBAPP_URL` | Telegram uchun; `WEBAPP_URL` — frontend saytingizning HTTPS manzili, server manzili emas |

Ikkala AI kaliti ham kiritilsa, Gemini ishlatiladi. Kalit bo‘lmasa ilova demo rejimda, tayyor darslar bilan ishlaydi.

Production frontend manzili `https://tarixchi-2aw6cp3jk-bexruzkarimov200023-1857s-projects.vercel.app`, API server manzili esa `https://tarixaiserver-production.up.railway.app`. Frontend deploy sozlamalarida `BACKEND_URL` ga Railway manzilini, Railway server sozlamalarida `WEBAPP_URL` va `SITE_URL` ga Vercel manzilini kiriting. Kod bu manzillarni production fallback sifatida ham ishlatadi; hosting environment variables orqali o‘zgartirish mumkin.

`uzbek` ovozi Microsoft Edge’ning norasmiy ulanishidan foydalanadi: bepul, lekin kafolatlanmagan. Ko‘p foydalanuvchili ishga tushirishdan oldin rasmiy Azure Speech’ga o‘tish tavsiya etiladi (`server/src/voice.js`).

## Telegram Mini App’ni ulash

1. **Bot yarating.** @BotFather ga `/newbot` yuboring va olingan tokenni `.env` dagi `BOT_TOKEN` ga yozing.
2. **HTTPS manzil oling.** Ilova ishlab turganda `npx cloudflared tunnel --url http://localhost:3000` ni ishga tushiring va chiqqan `https://...trycloudflare.com` manzilini `WEBAPP_URL` ga yozing.
3. **Qayta ishga tushiring.** `npm run dev` ni to‘xtatib, yana yoqing va botga `/start` yuboring. Tugma va menyu avtomatik o‘rnatiladi.

Bitta tunnel yetarli: `/api` so‘rovlarini Next.js o‘zi serverga uzatadi.

## Kirish

Saytga kirmasdan hech narsa ko‘rinmaydi. Kirish usullari: Google, email va parol, Telegram ichida esa avtomatik (`BOT_TOKEN` kiritilgan bo‘lsa). Email manzili xat bilan tasdiqlanmaydi.

**Parolni tiklash xati.** Gmail’da ikki bosqichli himoyani yoqing, https://myaccount.google.com/apppasswords da «App password» yarating va `.env` ga `SMTP_USER` (Gmail manzil) hamda `SMTP_PASS` (16 belgi) ni yozing. Ungacha admin paneldagi kalit belgisi orqali foydalanuvchiga tiklash havolasini berish mumkin. Admin paroli faqat `npm run admin` bilan almashtiriladi.

## Admin panel

Manzil: http://localhost:3000/admin. Email va parolni o‘rnatish yoki almashtirish:

```bash
npm run admin -- email@gmail.com yangiParol
```

Parolning faqat xeshi saqlanadi. Buyruqdan keyin serverni qayta ishga tushiring. Google orqali faqat `ADMIN_EMAIL` dagi akkaunt admin bo‘la oladi.

## Google orqali kirish

1. https://console.cloud.google.com/auth/clients sahifasida loyiha yarating, **Create client → Web application** ni tanlang.
2. **Authorized JavaScript origins** ga `http://localhost`, `http://localhost:3000` va saytingizning HTTPS manzilini qo‘shing.
3. Client ID’ni `.env` dagi `GOOGLE_CLIENT_ID` ga yozib, serverni qayta ishga tushiring.

Telegram ichida bu tugma chiqmaydi: u yerda foydalanuvchi Telegram akkaunti bilan avtomatik kiradi.

## Ma’lumotlar bazasiga o‘tish

Hozir ma’lumot `server/data/db.json` da saqlanadi. MongoDB yoki PostgreSQL uchun `server/src/store.js` dagi to‘rtta metodni (`getUser`, `updateUser`, `listUsers`, `deleteUser`) qayta yozish kifoya.
