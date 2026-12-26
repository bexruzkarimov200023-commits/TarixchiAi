/** Telegram WebApp ni ishga tushiradi. Oddiy brauzerda null qaytaradi. */
export async function initTelegram() {
  await import('@twa-dev/sdk'); // window.Telegram.WebApp ni yaratadi
  const app = window.Telegram?.WebApp;
  if (!app?.initData) return null;
  app.ready();
  app.expand();
  if (app.isVersionAtLeast('6.1')) {
    app.setHeaderColor('#0B192C');
    app.setBackgroundColor('#0B192C');
  }
  if (app.isVersionAtLeast('7.7')) app.disableVerticalSwipes();
  const user = app.initDataUnsafe?.user;
  return { initData: app.initData, id: user?.id, name: user?.first_name, photoUrl: user?.photo_url };
}

/** Telefon tebranishi: light | medium | success | error */
export function haptic(kind = 'light') {
  const app = typeof window === 'undefined' ? null : window.Telegram?.WebApp;
  if (!app?.initData || !app.isVersionAtLeast('6.1')) return;
  if (kind === 'success' || kind === 'error') app.HapticFeedback.notificationOccurred(kind);
  else app.HapticFeedback.impactOccurred(kind);
}
