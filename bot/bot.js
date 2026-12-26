import { Bot, GrammyError, InlineKeyboard } from 'grammy';

const BUTTON = '📚 TarixAI Darsni Boshlash';
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Botni yaratadi (tarmoqqa ulanmaydi) */
export function createBot({ token, webAppUrl }) {
  const bot = new Bot(token);
  const ready = /^https:\/\//.test(webAppUrl ?? ''); // Telegram faqat HTTPS manzilni qabul qiladi

  const openApp = (ctx, text) =>
    ready
      ? ctx.reply(text, { parse_mode: 'HTML', reply_markup: new InlineKeyboard().webApp(BUTTON, webAppUrl) })
      : ctx.reply(`${text}\n\n⚙️ Ilova manzili hali sozlanmagan (WEBAPP_URL).`, { parse_mode: 'HTML' });

  bot.command('start', (ctx) =>
    openApp(
      ctx,
      `Assalomu alaykum, <b>${escapeHtml(ctx.from?.first_name ?? 'do‘stim')}</b>! 🏛\n\n` +
        'Men <b>TarixAI</b> — tarixni ovozli hikoyalar orqali o‘rgatadigan ustozman.\n\n' +
        '🎙 Jonli ovozli darslar\n' +
        '👑 Amir Temur, Navoiy, Ulug‘bek va Jaloliddin bilan suhbat\n' +
        '🎯 DTM darajasidagi testlar\n' +
        '🔥 XP, darajalar va kunlik streak\n\n' +
        'Boshlash uchun pastdagi tugmani bosing 👇',
    ),
  );

  bot.command('help', (ctx) => openApp(ctx, '/start — ilovani ochish\n/help — yordam\n\nBarcha darslar ilova ichida o‘tadi.'));
  bot.on('message', (ctx) => openApp(ctx, 'Darslar va suhbatlar ilova ichida. Marhamat, kiring:'));

  bot.catch(({ error }) => console.error('[bot]', error instanceof Error ? error.message : error));
  return bot;
}

/** Botni long polling rejimida ishga tushiradi. Xato bo'lsa asosiy jarayonni to'xtatmaydi. */
export function startBot({ token, webAppUrl }) {
  const bot = createBot({ token, webAppUrl });

  const run = async () => {
    await bot.api.setMyCommands([
      { command: 'start', description: 'TarixAI ni ochish' },
      { command: 'help', description: 'Yordam' },
    ]);
    if (/^https:\/\//.test(webAppUrl ?? '')) {
      await bot.api.setChatMenuButton({ menu_button: { type: 'web_app', text: 'TarixAI', web_app: { url: webAppUrl } } });
    } else {
      console.warn('[bot] WEBAPP_URL https:// bilan boshlanishi kerak, tugma hozircha chiqmaydi');
    }
    await bot.start({ onStart: (me) => console.log(`Telegram bot: @${me.username} ishga tushdi`) });
  };

  run().catch((err) => {
    const hint =
      err instanceof GrammyError && [401, 404].includes(err.error_code) ? 'BOT_TOKEN noto‘g‘ri'
      : err instanceof GrammyError && err.error_code === 409 ? 'bot boshqa joyda ham ishlayapti, birini to‘xtating'
      : err.message;
    console.error(`[bot] ishga tushmadi: ${hint}`);
  });

  return bot;
}
