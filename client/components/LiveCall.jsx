'use client';

import { Keyboard, Mic, MicOff, PhoneOff, SendHorizontal, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { sfx } from '@/lib/audio';
import { fx } from '@/lib/fx';
import { speaker } from '@/lib/speaker';
import { useLive } from '@/lib/useLive';
import { useApp } from './AppProvider';
import { Khatam } from './Ornament';
import VoicePicker from './VoicePicker';
import Visualizer from './Visualizer';
import { Karaoke } from './Voice';

const LABELS = {
  connecting: 'Ulanmoqda',
  speaking: 'Ustoz gapiryapti',
  listening: 'Sizni tinglayapman',
  hearing: 'Eshityapman, davom eting',
  thinking: 'Ustoz o‘ylayapti',
};
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function Timer({ from }) {
  const [now, setNow] = useState(from);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return <span className="tabular-nums">{clock(Math.max(0, Math.floor((now - from) / 1000)))}</span>;
}

function Report({ result, onAgain, onClose }) {
  const { applyOutcome, teacher } = useApp();
  const [advice, setAdvice] = useState('');
  const sent = useRef(false);
  const turns = result.history.filter((m) => m.role === 'user').length;

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    if (!turns) return setAdvice('Bu safar gaplasha olmadik. Keyingi safar mikrofonni yoqib, bemalol savol bering.');
    api('/chat/teacher/report', { body: { history: result.history } })
      .then((r) => {
        setAdvice(r.advice);
        applyOutcome(r);
        if (r.reward.xp) {
          sfx.correct();
          fx.burst(null, 120);
        }
      })
      .catch((err) => {
        setAdvice('Xulosa yuklanmadi, lekin suhbatingiz pastda saqlangan.');
        fx.error(err);
      });
  }, [applyOutcome, result, turns]);

  return (
    <div className="pop mx-auto w-full max-w-md py-8">
      <h2 className="gold-text text-center text-4xl font-bold">Suhbat yakunlandi</h2>
      <dl className="mt-6 grid grid-cols-3 divide-x divide-line text-center">
        {[['Davomiyligi', clock(result.seconds)], ['Gaplaringiz', turns], ['To‘g‘ri javob', `${result.correct}/${result.correct + result.wrong}`]].map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse"><dt className="text-sm text-mist">{label}</dt><dd className="font-display text-3xl font-bold tabular-nums">{value}</dd></div>
        ))}
      </dl>
      <div className="card card-gold mt-6 p-5">
        <h3 className="text-lg font-bold text-sand">Ustoz maslahati</h3>
        <p className="mt-1" role="status">{advice || 'Ustoz suhbatni ko‘rib chiqyapti…'}</p>
      </div>
      {turns > 0 && (
        <details className="card mt-3 p-4">
          <summary className="cursor-pointer font-semibold">Suhbat matni</summary>
          <ol className="mt-3 grid gap-3">
            {result.history.map((m, i) => <li key={i} className={m.role === 'user' ? 'text-jade' : ''}><span className="block text-xs text-mist">{m.role === 'user' ? 'Siz' : `${teacher.name} ustoz`}</span>{m.content}</li>)}
          </ol>
        </details>
      )}
      <button className="btn btn-gold mt-6 w-full" onClick={onAgain}>Yana suhbatlashish</button>
      <button className="btn btn-line mt-3 w-full" onClick={onClose}>Yopish</button>
    </div>
  );
}

/** AI ustoz bilan to'liq ekranli ovozli qo'ng'iroq */
export default function LiveCall({ onClose }) {
  const { ai, profile, applyOutcome, teacher } = useApp();
  const [result, setResult] = useState(null);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const greeting = `Assalomu alaykum${`, ${profile.name}`}! Men ${teacher.name} ustozman. Bugun tarixning qaysi davri haqida gaplashamiz? Masalan, Amir Temur, Bobur yoki Misr ehromlari.`;
  const live = useLive({ ai, teacher: teacher.id, onOutcome: applyOutcome, greeting });
  useEffect(() => speaker.preload(greeting, teacher.id), [greeting, teacher.id]);
  const { phase, messages, draft, muted, micOff, startedAt, level } = live;

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  const lastTeacher = messages.findLastIndex((m) => m.role === 'assistant');
  const last = messages.at(-1);
  const canSend = phase === 'listening' || phase === 'hearing';

  const submit = (e) => {
    e.preventDefault();
    if (text.trim() && live.send(text.trim())) setText('');
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Ustoz bilan jonli suhbat" className="fixed inset-0 z-40 overflow-y-auto bg-[radial-gradient(ellipse_at_50%_30%,#123a52,#071120_70%)] px-5">
      {result ? (
        <Report result={result} onClose={onClose} onAgain={() => { setResult(null); live.start(); }} />
      ) : phase === 'idle' ? (
        <div className="mx-auto grid min-h-dvh max-w-md content-center justify-items-center py-10 text-center">
          <button autoFocus onClick={onClose} aria-label="Yopish" className="absolute right-4 top-4 grid size-11 place-items-center rounded-full hover:bg-panel"><X className="size-6" /></button>
          <div className="pop float relative grid size-56 place-items-center"><Khatam className="absolute inset-0" /><span className="font-display text-7xl font-bold text-sand">{teacher.name[0]}</span></div>
          <h2 className="rise mt-6 text-4xl font-bold">{teacher.name} ustoz</h2>
          <p className="rise mt-2 max-w-xs text-mist" style={{ '--i': 1 }}>Xuddi qo‘ng‘iroqdagidek gaplashing. Gapingizni tugatsangiz, ustoz o‘zi javob beradi.</p>
          <div className="rise mt-6 w-full" style={{ '--i': 2 }}><VoicePicker /></div>
          <div className="rise mt-4 w-full" style={{ '--i': 3 }}><button className="btn btn-gold w-full" onClick={live.start}><Mic className="size-5" aria-hidden="true" /> Suhbatni boshlash</button></div>
        </div>
      ) : (
        <div className="mx-auto flex h-dvh max-w-xl flex-col items-center pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-6 text-center">
          <h2 className="text-2xl font-bold">{teacher.name} ustoz</h2>
          <p className="text-sm text-mist"><Timer from={startedAt} /></p>
          <button onClick={live.interrupt} disabled={phase !== 'speaking'} aria-label="Ustozni to‘xtatib, gapirish" className="rounded-full disabled:cursor-default disabled:opacity-100">
            <Visualizer micLevel={level} className="size-60 [@media(min-height:760px)]:size-72">
              <Khatam className="absolute left-1/2 top-1/2 size-40 -translate-x-1/2 -translate-y-1/2" />
              {phase === 'thinking' || phase === 'connecting'
                ? <span className="dots relative flex gap-1.5">{[0, 1, 2].map((i) => <i key={i} style={{ '--i': i }} />)}</span>
                : canSend ? (muted || micOff ? <MicOff className="relative size-12 text-mist" /> : <Mic className={`relative size-12 ${phase === 'hearing' ? 'text-ember' : 'text-jade'}`} />)
                : <span className="relative font-display text-5xl font-bold text-sand">{teacher.name[0]}</span>}
            </Visualizer>
          </button>
          <p role="status" className={`font-semibold ${phase === 'hearing' ? 'text-ember' : canSend ? 'text-jade' : 'text-sand'}`}>
            {canSend && micOff ? 'Gapingizni yozing' : canSend && muted ? 'Mikrofon o‘chirilgan' : LABELS[phase]}
          </p>
          {phase === 'speaking' && <p className="text-sm text-mist">Gapini bo‘lish uchun doirani bosing</p>}

          <div className="my-3 min-h-0 w-full flex-1 overflow-y-auto overscroll-contain py-2 [mask-image:linear-gradient(transparent,#000_1rem,#000_calc(100%-1.5rem),transparent)]">
            {lastTeacher >= 0 && <Karaoke key={lastTeacher} text={messages[lastTeacher].content} id={`live:${lastTeacher}`} className="rise" follow />}
            {(draft || last?.role === 'user') && <p className="pop mx-auto mt-4 w-fit max-w-[90%] rounded-2xl bg-jade px-4 py-2.5 text-deep">{draft || last.content}</p>}
          </div>

          <div className="grid w-full shrink-0 justify-items-center gap-4">
            {(typing || micOff) && (
              <form onSubmit={submit} className="card flex w-full items-center gap-2 p-2">
                <input autoFocus value={text} onChange={(e) => setText(e.target.value)} maxLength={600} aria-label="Ustozga yozing" placeholder="Ustozga yozing" className="min-w-0 flex-1 bg-transparent px-3 py-2 text-base outline-none placeholder:text-mist" />
                <button disabled={!text.trim() || !canSend} aria-label="Yuborish" className="grid size-11 place-items-center rounded-full text-gold"><SendHorizontal className="size-6" /></button>
              </form>
            )}
            <div className="flex items-center gap-5 rounded-full border border-line bg-deep/90 px-5 py-3">
              <button onClick={live.toggleMute} disabled={micOff} aria-pressed={muted} aria-label={muted ? 'Mikrofonni yoqish' : 'Mikrofonni o‘chirish'} className={`grid size-13 place-items-center rounded-full ${muted ? 'bg-rose text-deep' : 'bg-panel'}`}>{muted || micOff ? <MicOff className="size-6" /> : <Mic className="size-6" />}</button>
              <button onClick={() => setResult(live.stop())} aria-label="Suhbatni tugatish" className="grid size-16 place-items-center rounded-full bg-[#e5484d] text-white"><PhoneOff className="size-7" /></button>
              <button onClick={() => setTyping(!typing)} aria-pressed={typing} aria-label="Yozib javob berish" className={`grid size-13 place-items-center rounded-full ${typing ? 'bg-gold text-deep' : 'bg-panel'}`}><Keyboard className="size-6" /></button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
