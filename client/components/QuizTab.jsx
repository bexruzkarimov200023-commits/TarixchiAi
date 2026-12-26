'use client';

import { ArrowRight, Check, LoaderCircle, RotateCcw, X, Zap } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/lib/api';
import { sfx, unlockAudio } from '@/lib/audio';
import { fx } from '@/lib/fx';
import { speaker } from '@/lib/speaker';
import { haptic } from '@/lib/telegram';
import { useApp } from './AppProvider';
import { Medallion } from './Ornament';
import { SpeakButton } from './Voice';

const LETTERS = ['A', 'B', 'C', 'D'];

export default function QuizTab() {
  const { applyOutcome, teacher } = useApp();
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(false);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [marks, setMarks] = useState([]);
  const [explanation, setExplanation] = useState('');

  const start = async () => {
    unlockAudio();
    speaker.stop();
    setLoading(true);
    try {
      setQuiz(await api('/quiz'));
      setIndex(0);
      setPicked(null);
      setMarks([]);
    } catch (err) {
      fx.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!quiz) {
    return (
      <div className="mx-auto max-w-md pt-6 text-center">
        <Medallion icon="book" className="pop float mx-auto size-52" />
        <h1 className="rise mt-5 text-4xl font-bold">DTM trener</h1>
        <p className="rise mx-auto mt-2 max-w-xs text-mist" style={{ '--i': 1 }}>5 ta savol. Har bir to‘g‘ri javob uchun 10 XP, xatolarda ustoz izohi.</p>
        <div className="rise mt-7" style={{ '--i': 2 }}><button className="btn btn-gold w-full" onClick={start} disabled={loading}>{loading ? <LoaderCircle className="size-5 animate-spin" /> : 'Testni boshlash'}</button></div>
      </div>
    );
  }

  const total = quiz.questions.length;
  const score = marks.filter(Boolean).length;

  if (index >= total) {
    return (
      <div className="pop mx-auto max-w-md pt-6 text-center">
        <div className="relative mx-auto grid size-52 place-items-center">
          <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" fill="none" strokeWidth="6" strokeLinecap="round" aria-hidden="true">
            <circle cx="50" cy="50" r="45" stroke="#27405f" />
            {score > 0 && <circle cx="50" cy="50" r="45" stroke="#d4af37" pathLength="1" strokeDasharray={`${score / total} 1`} />}
          </svg>
          <p className="font-display text-6xl font-bold">{score}<span className="text-3xl text-mist">/{total}</span></p>
        </div>
        <h1 className="gold-text mt-5 text-4xl font-bold">{score === total ? 'Mukammal!' : score >= 3 ? 'Yaxshi natija!' : 'Mashq qilamiz!'}</h1>
        <p className="mt-2 text-mist">{score === total ? 'Barcha savollarga to‘g‘ri javob berdingiz.' : 'Xatolaringiz izohini eslab qoling va yana urinib ko‘ring.'}</p>
        <button className="btn btn-gold mt-7 w-full" onClick={start} disabled={loading}><RotateCcw className="size-5" aria-hidden="true" /> Yangi 5 ta savol</button>
      </div>
    );
  }

  const q = quiz.questions[index];
  const answered = picked !== null;
  const right = picked === q.correctIndex;
  let combo = 0;
  for (let i = marks.length - 1; i >= 0 && marks[i]; i--) combo += 1;

  const choose = async (i, e) => {
    if (answered) return;
    const ok = i === q.correctIndex;
    setPicked(i);
    setMarks([...marks, ok]);
    setExplanation(q.explanation);
    haptic(ok ? 'success' : 'error');
    if (ok) {
      sfx.correct();
      fx.burst(e.currentTarget);
    } else sfx.wrong();
    try {
      const r = await api('/quiz/answer', { body: { questionId: q.id, answer: q.options[i] } });
      applyOutcome(r);
      // Foydalanuvchi keyingi savolga o'tib ketgan bo'lsa izohni almashtirmaymiz
      setExplanation((current) => (current === q.explanation ? r.explanation : current));
    } catch (err) {
      fx.error(err);
    }
  };

  const next = () => {
    speaker.stop();
    sfx.tap();
    setPicked(null);
    setExplanation('');
    setIndex(index + 1);
    window.scrollTo({ top: 0 });
    if (index + 1 === total) {
      sfx.level();
      if (score >= 3) fx.burst(null, 140);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center gap-3">
        <div className="grid flex-1 grid-cols-5 gap-1.5" role="img" aria-label={`${index + 1}-savol, jami ${total}`}>
          {quiz.questions.map((item, i) => <span key={item.id} className={`h-2 rounded-full transition-colors duration-500 ${i < marks.length ? (marks[i] ? 'bg-jade' : 'bg-rose') : i === index ? 'bg-gold' : 'bg-line'}`} />)}
        </div>
        {combo > 1 && <p key={combo} className="pop flex items-center gap-1 font-display text-lg font-bold text-ember"><Zap className="size-5 fill-current" aria-hidden="true" />{combo} ketma-ket</p>}
      </div>

      <div key={q.id}>
        <h1 className="rise mt-6 text-2xl font-semibold lg:text-3xl">{q.question}</h1>
        <ul className="mt-5 grid gap-3">
          {q.options.map((option, i) => {
            const isRight = answered && i === q.correctIndex;
            const isWrong = answered && i === picked && !right;
            return (
              <li key={option} className="rise" style={{ '--i': i + 1 }}>
                <button disabled={answered} onClick={(e) => choose(i, e)} className={`card flex min-h-15 w-full items-center gap-3 p-3 text-left transition-colors disabled:cursor-default disabled:opacity-100 ${isRight ? '!border-jade shadow-[0_0_24px_-4px_#2fbf9b]' : isWrong ? 'shake !border-rose' : answered ? '!opacity-55' : 'hover:border-gold active:scale-[.98]'}`}>
                  <span className={`grid size-9 shrink-0 place-items-center rounded-lg font-display font-bold ${isRight ? 'bg-jade text-deep' : isWrong ? 'bg-rose text-deep' : 'bg-line text-sand'}`}>{isRight ? <Check aria-label="To‘g‘ri" className="size-5" /> : isWrong ? <X aria-label="Xato" className="size-5" /> : LETTERS[i]}</span>
                  {option}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {answered && (
        <div className="rise mt-4" role="status">
          <div className="card flex items-start gap-2 p-4" style={{ borderColor: right ? '#2fbf9b88' : '#ff7a7a88' }}>
            <div className="flex-1"><p className={`font-semibold ${right ? 'text-jade' : 'text-rose'}`}>{right ? 'To‘g‘ri!' : 'Ustoz izohi'}</p><p className="mt-1 text-pretty">{explanation}</p></div>
            <SpeakButton text={explanation} voice={teacher.id} id={`quiz:${q.id}`} />
          </div>
          <button className="btn btn-gold mt-4 w-full" onClick={next}>{index + 1 === total ? 'Natijani ko‘rish' : 'Keyingi savol'} <ArrowRight className="size-5" aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );
}
