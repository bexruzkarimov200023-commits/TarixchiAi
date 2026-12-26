// XP, daraja va streak qoidalari
export const LEVELS = [
  { title: 'Oddiy askar', min: 0 },
  { title: 'O‘nboshi', min: 100 },
  { title: 'Yuzboshi', min: 300 },
  { title: 'Mingboshi', min: 700 },
  { title: 'Tumanboshi', min: 1500 },
  { title: 'Amir', min: 3000 },
];

export const XP = { lesson: 30, lessonAnswer: 20, quiz: 10, chat: 2, live: 25 };
const DAILY_CHAT_REWARDS = 10;

const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tashkent', year: 'numeric', month: '2-digit', day: '2-digit' });
export const dayKey = (date = new Date()) => dayFormat.format(date);
export const shiftDay = (key, days) => new Date(Date.parse(`${key}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

export const newUser = (identity) => ({
  id: identity.id,
  name: identity.name,
  username: identity.username ?? null,
  xp: 0,
  streak: 0,
  lastActive: null,
  activeDays: [],
  daily: { date: null, keys: [] },
  stats: { lessons: 0, quizCorrect: 0, quizTotal: 0, chats: 0 },
});

const levelIndex = (xp) => LEVELS.findLastIndex((l) => xp >= l.min);

/** Kunlik faollikni belgilaydi va streakni yangilaydi */
export function touch(user, today = dayKey()) {
  if (user.lastActive === today) return;
  user.streak = user.lastActive === shiftDay(today, -1) ? user.streak + 1 : 1;
  user.lastActive = today;
  user.activeDays = [...user.activeDays, today].slice(-14);
}

/** Bir kunda bir xil harakat (key) uchun faqat bir marta XP beradi */
export function award(user, key, amount, today = dayKey()) {
  if (user.daily.date !== today) user.daily = { date: today, keys: [] };
  if (user.daily.keys.includes(key)) return { xp: 0, levelUp: null };
  if (key.startsWith('chat:') && user.daily.keys.filter((k) => k.startsWith('chat:')).length >= DAILY_CHAT_REWARDS) {
    return { xp: 0, levelUp: null };
  }
  user.daily.keys.push(key);
  const before = levelIndex(user.xp);
  user.xp += amount;
  const after = levelIndex(user.xp);
  return { xp: amount, levelUp: after > before ? LEVELS[after].title : null };
}

export function toProfile(user, today = dayKey()) {
  const index = levelIndex(user.xp);
  const level = LEVELS[index];
  const next = LEVELS[index + 1] ?? null;
  const alive = user.lastActive === today || user.lastActive === shiftDay(today, -1);
  const monday = shiftDay(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    xp: user.xp,
    level: {
      index,
      title: level.title,
      min: level.min,
      next: next?.min ?? null,
      nextTitle: next?.title ?? null,
      progress: next ? (user.xp - level.min) / (next.min - level.min) : 1,
    },
    streak: alive ? user.streak : 0,
    week: Array.from({ length: 7 }, (_, i) => {
      const day = shiftDay(monday, i);
      return { day, active: user.activeDays.includes(day), today: day === today };
    }),
    stats: user.stats,
  };
}
