import { TOPICS } from './data/topics.js';

// AI o'chiq bo'lganda "Jonli suhbat"ni tayyor darslar asosida yurituvchi oddiy ustoz
const ALIASES = {
  'amir-temur': ['temur', 'sohibqiron'],
  jaloliddin: ['jaloliddin', 'manguberdi', 'xorazmshoh'],
  ulugbek: ['ulugbek', 'rasadxona', 'yulduz'],
  navoiy: ['navoiy', 'xamsa', 'shoir'],
  tomaris: ['tomaris', 'massaget'],
  'ipak-yoli': ['ipak', 'karvon'],
  bobur: ['bobur', 'hindiston'],
  jadidlar: ['jadid', 'behbudiy', 'avloniy'],
  misr: ['misr', 'ehrom', 'piramida', 'firavn'],
  konstantinopol: ['konstantinopol', 'istanbul', 'mehmed', 'vizantiya'],
};

export function demoTutor(history, message, normalize) {
  const said = normalize(message);
  const lastTeacher = history.findLast((m) => m.role === 'assistant')?.content ?? '';
  const spoken = history.filter((m) => m.role === 'assistant').map((m) => m.content).join(' ');
  const fresh = TOPICS.filter((t) => !spoken.includes(t.lesson.question));
  const offer = fresh.length ? `Endi qaysi biri haqida gaplashamiz: ${fresh.slice(0, 2).map((t) => t.title).join(' yoki ')}?` : 'Bugun barcha mavzularni ko‘rib chiqdik. Ajoyib suhbat bo‘ldi!';

  const asked = TOPICS.find((t) => lastTeacher.includes(t.lesson.question));
  if (asked) {
    const correct = asked.lesson.keywords.some((k) => said.includes(normalize(k)));
    return correct
      ? { reply: `Barakalla, juda to‘g‘ri! ${asked.lesson.conclusion} ${offer}`, mark: 'correct' }
      : { reply: `Yaxshi urinish! To‘g‘ri javob: ${asked.lesson.expectedAnswer}. ${offer}`, mark: 'wrong' };
  }
  const topic = TOPICS.find((t) => ALIASES[t.id].some((a) => said.includes(a)));
  if (topic) {
    const story = topic.lesson.intro.match(/[^.!?]+[.!?]+\s*/g).slice(1).join('').trim();
    return { reply: `${story} ${topic.lesson.question}`, mark: null };
  }
  return { reply: `Sizni eshitdim. Hozir men tayyor mavzularim bo‘yicha suhbatlasha olaman. ${offer}`, mark: null };
}
