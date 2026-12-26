'use client';

import { ArrowLeft, ArrowRight, CircleCheck, CircleX, LoaderCircle, Mic, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { sfx, unlockAudio } from '@/lib/audio';
import { fx } from '@/lib/fx';
import { speaker } from '@/lib/speaker';
import { haptic } from '@/lib/telegram';
import { useRecorder } from '@/lib/useRecorder';
import { useApp } from './AppProvider';
import { Khatam, Medallion } from './Ornament';
import Tilt from './Tilt';
import Visualizer from './Visualizer';
import { AnswerBar, Karaoke, speakAloud, useSpeaker } from './Voice';

const STAGES = [['intro', 'Hikoya'], ['question', 'Savol'], ['conclusion', 'Xulosa']];

function TopicList({ onPick, loading, openLive }) {
  const { ai, teacher } = useApp();
  const [topics, setTopics] = useState(null);
  const [failed, setFailed] = useState(false);
  const [region, setRegion] = useState('uz');
  const [custom, setCustom] = useState('');

  const load = () => {
    setFailed(false);
    api('/topics').then((d) => setTopics(d.topics)).catch(() => setFailed(true));
  };
  useEffect(load, []);

  return (
    <>
      <h1 className="rise text-3xl font-bold lg:text-4xl">Bugun qaysi davrga boramiz?</h1>
      <Tilt as="button" onClick={openLive} className="rise card card-gold mt-4 flex w-full items-center gap-4 p-4 text-left">
        <span className="btn-gold grid size-14 shrink-0 place-items-center rounded-full"><Mic className="size-7" aria-hidden="true" /></span>
        <span className="min-w-0 flex-1"><span className="block font-display text-xl font-bold text-sand">Ustoz bilan jonli suhbat</span><span className="text-sm text-mist">{teacher.name} ustoz bilan qo‘ng‘iroqdagidek gaplashing</span></span>
        <ArrowRight className="size-5 text-gold" aria-hidden="true" />
      </Tilt>
      <div className="rise mt-4 grid grid-cols-2 rounded-xl border border-line bg-deep/60 p-1 lg:max-w-md" style={{ '--i': 1 }}>
        {[['uz', 'O‘zbekiston tarixi'], ['world', 'Jahon tarixi']].map(([id, label]) => (
          <button key={id} aria-pressed={region === id} onClick={() => { sfx.tap(); setRegion(id); }} className={`min-h-11 rounded-lg text-sm font-semibold transition-colors ${region === id ? 'bg-gold text-deep' : 'text-mist'}`}>{label}</button>
        ))}
      </div>
      {failed && <p className="card mt-4 p-5 text-center">Mavzular yuklanmadi. <button className="font-semibold text-gold underline" onClick={load}>Qayta yuklash</button></p>}
      <ul key={region} className="mt-4 grid gap-3 lg:grid-cols-2">
        {!topics && !failed && [0, 1, 2, 3].map((i) => <li key={i} className="card h-24 animate-pulse" />)}
        {topics?.filter((t) => t.region === region).map((t, i) => (
          <li key={t.id} className="rise" style={{ '--i': i + 1 }}>
            <Tilt as="button" disabled={Boolean(loading)} onClick={() => onPick({ topicId: t.id }, t)} className="card flex w-full items-center gap-4 p-4 text-left hover:border-gold">
              <Medallion icon={t.icon} color={t.region === 'uz' ? '#D4AF37' : '#6FA8FF'} />
              <span className="min-w-0 flex-1"><span className="block font-display text-lg font-semibold leading-tight">{t.title}</span><span className="text-sm text-mist">{t.period}</span></span>
              {loading === t.id ? <LoaderCircle className="size-6 animate-spin text-gold" /> : <Play className="size-5 fill-gold text-gold" aria-hidden="true" />}
            </Tilt>
          </li>
        ))}
      </ul>
      {ai && (
        <form className="rise card mt-4 flex gap-2 p-2" style={{ '--i': 6 }} onSubmit={(e) => { e.preventDefault(); if (custom.trim().length > 2) onPick({ topic: custom.trim() }, { id: 'custom', icon: 'book' }); }}>
          <input value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={120} aria-label="O‘z mavzuingiz" placeholder="O‘z mavzuingizni yozing" className="min-w-0 flex-1 bg-transparent px-3 text-base outline-none placeholder:text-mist" />
          <button className="btn btn-gold" disabled={Boolean(loading) || custom.trim().length < 3} aria-label="Dars yaratish">{loading === 'custom' ? <LoaderCircle className="size-5 animate-spin" /> : <Sparkles className="size-5" />}</button>
        </form>
      )}
    </>
  );
}

export default function LessonTab({ active, openLive }) {
  const { ai, applyOutcome, teacher } = useApp();
  const voice = useSpeaker();
  const [loading, setLoading] = useState(null);
  const [lesson, setLesson] = useState(null);
  const [icon, setIcon] = useState('book');
  const [stage, setStage] = useState('intro');
  const [result, setResult] = useState(null);
  const [answer, setAnswer] = useState('');
  const [checking, setChecking] = useState(false);
  const visit = useRef(0); // darsdan chiqilganda kechikkan javoblarni e'tiborsiz qoldirish uchun

  const recorder = useRecorder({ ai, active, onText: (text) => check(text) });

  const say = (l, name, text) => speakAloud(text, { voice: teacher.id, id: `lesson:${name}` });

  const go = async (l, name) => {
    setStage(name);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (name === 'intro') speaker.preload(l.question, teacher.id);
    if (name === 'question') speaker.preload(l.conclusion, teacher.id);
    if (name === 'done') {
      speaker.stop();
      try {
        const outcome = await api('/lesson/complete', { body: { lessonId: l.id } });
        applyOutcome(outcome);
        sfx.correct();
        fx.burst(null, 120);
      } catch (err) {
        fx.error(err);
      }
      return;
    }
    const ended = await say(l, name, l[name]);
    if (ended !== 'ended') return;
    if (name === 'intro') go(l, 'question');
    if (name === 'conclusion') go(l, 'done');
  };

  const pick = async (body, topic) => {
    unlockAudio();
    haptic();
    const mine = ++visit.current;
    setLoading(topic.id);
    try {
      const { lesson: l } = await api('/lesson/generate', { body });
      if (mine !== visit.current) return;
      setLesson(l);
      setIcon(topic.icon);
      setResult(null);
      setAnswer('');
      go(l, 'intro');
    } catch (err) {
      fx.error(err);
    } finally {
      setLoading(null);
    }
  };

  const check = async (text) => {
    if (!lesson || checking || result) return;
    const mine = visit.current;
    speaker.stop();
    setAnswer(text);
    setChecking(true);
    try {
      const r = await api('/lesson/check', { body: { lessonId: lesson.id, answer: text } });
      applyOutcome(r);
      if (mine !== visit.current) return;
      setResult(r);
      const good = r.verdict !== 'wrong';
      haptic(good ? 'success' : 'error');
      if (good) {
        sfx.correct();
        fx.burst();
      } else sfx.wrong();
      setTimeout(() => mine === visit.current && say(lesson, 'feedback', r.feedback), 500);
    } catch (err) {
      fx.error(err);
    } finally {
      setChecking(false);
    }
  };

  const leave = () => {
    visit.current += 1;
    speaker.stop();
    setLesson(null);
  };

  if (!lesson) return <TopicList onPick={pick} loading={loading} openLive={openLive} />;

  const speaking = voice.id?.startsWith('lesson:') && voice.status !== 'idle';
  const currentName = stage === 'question' && result ? 'feedback' : stage;
  const currentText = currentName === 'feedback' ? result.feedback : lesson[stage];
  const step = stage === 'done' ? 3 : STAGES.findIndex(([id]) => id === stage);
  const next = { intro: ['question', 'Savolga o‘tish'], question: ['conclusion', 'Xulosani tinglash'], conclusion: ['done', 'Darsni yakunlash'] }[stage];

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center gap-2">
        <button onClick={leave} aria-label="Mavzularga qaytish" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-panel"><ArrowLeft className="size-6" /></button>
        <h1 className="text-xl font-bold">{lesson.title}</h1>
      </div>
      <ol className="mt-3 grid grid-cols-3 gap-2 text-center text-xs text-mist">
        {STAGES.map(([id, label], i) => (
          <li key={id} aria-current={i === step ? 'step' : undefined} className={i === step ? 'font-semibold text-sand' : ''}>
            <span className="mb-1.5 block h-1 overflow-hidden rounded-full bg-line"><span className="block h-full origin-left bg-gold transition-transform duration-700" style={{ transform: `scaleX(${i < step ? 1 : i === step ? (voice.id === `lesson:${id}` ? Math.max(0.05, voice.progress) : 0.05) : 0})` }} /></span>
            {label}
          </li>
        ))}
      </ol>

      {stage === 'done' ? (
        <div className="pop mt-8 text-center">
          <Medallion icon={icon} className="mx-auto size-44" />
          <h2 className="gold-text mt-3 text-4xl font-bold">Dars yakunlandi</h2>
          <p className="mt-2 text-mist">Shu uch faktni eslab qoling:</p>
          <ul className="mt-4 grid gap-2 text-left">
            {lesson.facts.map((f, i) => <li key={f} className="rise card px-4 py-3" style={{ '--i': i + 2 }}>{f}</li>)}
          </ul>
          <button className="btn btn-gold mt-6 w-full" onClick={leave}>Yangi mavzu tanlash</button>
        </div>
      ) : (
        <>
          <Visualizer micLevel={recorder.level} className="mx-auto my-3 size-64">
            <Khatam className="absolute left-1/2 top-1/2 size-34 -translate-x-1/2 -translate-y-1/2 opacity-70" />
            {speaking ? (
              <button onClick={speaker.toggle} disabled={voice.status === 'loading'} aria-label={voice.status === 'playing' ? 'Pauza' : 'Davom ettirish'} className="btn-gold relative grid size-20 place-items-center rounded-full">
                {voice.status === 'loading' ? <LoaderCircle className="size-9 animate-spin" /> : voice.status === 'playing' ? <Pause className="size-9 fill-current" /> : <Play className="size-9 fill-current" />}
              </button>
            ) : (
              <button onClick={() => say(lesson, currentName, currentText)} aria-label="Tinglash" className="btn-gold relative grid size-20 place-items-center rounded-full"><Play className="size-9 fill-current" /></button>
            )}
          </Visualizer>

          <article key={currentName} className={`rise card p-5 ${stage === 'question' && !result ? 'card-gold' : ''}`}>
            {result && stage === 'question' && (
              <p className={`mb-2 flex items-center gap-2 font-semibold ${result.verdict === 'wrong' ? 'text-rose' : 'text-jade'}`}>
                {result.verdict === 'wrong' ? <CircleX className="size-5" /> : <CircleCheck className="size-5" />}
                {{ correct: 'To‘g‘ri javob!', partial: 'Qisman to‘g‘ri', wrong: 'Bu safar emas' }[result.verdict]}
              </p>
            )}
            <Karaoke text={currentText} id={`lesson:${currentName}`} className={currentName === 'question' ? 'font-display !text-2xl font-semibold !leading-snug' : ''} />
            {answer && stage === 'question' && <p className="mt-3 border-t border-line pt-3 text-sm text-mist">Sizning javobingiz: <span className="text-ink">{answer}</span></p>}
          </article>

          {stage === 'question' && !result && (
            <div className="rise mt-4" style={{ '--i': 2 }}><AnswerBar recorder={recorder} onSubmit={check} busy={checking} placeholder="Gapiring yoki yozing" /></div>
          )}
          <div className="mt-4 flex gap-3">
            <button className="btn btn-line" aria-label="Boshidan tinglash" onClick={() => say(lesson, currentName, currentText)}><RotateCcw className="size-5" /></button>
            {(stage !== 'question' || result) && (
              <button className="btn btn-gold flex-1" onClick={() => go(lesson, next[0])}>{next[1]} <ArrowRight className="size-5" aria-hidden="true" /></button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
