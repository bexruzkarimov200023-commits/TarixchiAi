'use client';

import { LoaderCircle, Mic, SendHorizontal, Square, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { fx } from '@/lib/fx';
import { speaker } from '@/lib/speaker';

export const useSpeaker = () => useSyncExternalStore(speaker.subscribe, speaker.getSnapshot, speaker.getServerSnapshot);

let warned = false;
/** Ovoz umuman yo'q bo'lsa bir marta ogohlantiradi */
export async function speakAloud(text, options) {
  const result = await speaker.speak(text, options);
  if (result === 'no-voice' && !warned) {
    warned = true;
    fx.toast('Bu qurilmada ovoz topilmadi. Matnni o‘qib davom etishingiz mumkin.');
  }
  return result;
}

/** O'qilayotgan so'z yoritib boriladigan matn */
export function Karaoke({ text, id, className = '', follow = false }) {
  const voice = useSpeaker();
  const words = useMemo(() => {
    let at = 0;
    return text.split(/(?<=\s)/).map((word) => {
      const item = { word, from: at / text.length, to: (at + word.length) / text.length };
      at += word.length;
      return item;
    });
  }, [text]);
  const live = voice.id === id && (voice.status === 'playing' || voice.status === 'paused');
  const current = live ? words.findIndex(({ from, to }) => voice.progress >= from && voice.progress < to) : -1;
  const box = useRef(null);
  useEffect(() => {
    if (follow && current >= 0) box.current?.children[current]?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [follow, current]);

  return (
    <p ref={box} className={`text-pretty text-[1.06rem] leading-relaxed ${className}`}>
      {words.map(({ word, from }, i) => {
        const now = i === current;
        return <span key={i} className={`word ${now ? 'word-now' : live && voice.progress < from ? 'opacity-50' : ''}`}>{word}</span>;
      })}
    </p>
  );
}

export function Equalizer({ className = 'h-4' }) {
  return <span aria-hidden="true" className={`eq inline-flex items-end gap-0.5 ${className}`}>{[0, 1, 2, 3].map((i) => <i key={i} style={{ '--i': i }} />)}</span>;
}

export function SpeakButton({ text, voice, id }) {
  const s = useSpeaker();
  const mine = s.id === id && s.status !== 'idle';
  return (
    <button className="grid size-11 place-items-center rounded-full text-gold hover:bg-gold/15" aria-label={mine ? 'Ovozni to‘xtatish' : 'Ovozli o‘qish'} onClick={() => (mine ? speaker.stop() : speakAloud(text, { voice, id }))}>
      {!mine ? <Volume2 className="size-5" /> : s.status === 'loading' ? <LoaderCircle className="size-5 animate-spin" /> : <Equalizer />}
    </button>
  );
}

/** Mikrofon + matn maydoni */
export function AnswerBar({ recorder, onSubmit, busy, placeholder }) {
  const [text, setText] = useState('');
  const { status, seconds } = recorder;
  const recording = status === 'recording';

  const submit = (e) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || busy) return;
    setText('');
    onSubmit(value);
  };

  return (
    <form onSubmit={submit} className="card flex items-center gap-2 p-2 shadow-2xl">
      <button type="button" onClick={recorder.toggle} disabled={busy || status === 'starting' || status === 'processing'} aria-label={recording ? 'Yozishni tugatish' : 'Ovozli javob berish'} className={`relative grid size-12 shrink-0 place-items-center rounded-full transition-colors ${recording ? 'pulse-ring bg-rose text-deep' : 'bg-jade text-deep'}`}>
        {recording ? <Square className="size-5 fill-current" /> : status === 'idle' ? <Mic className="size-6" /> : <LoaderCircle className="size-6 animate-spin" />}
      </button>
      {recording ? (
        <p className="flex-1 pl-2" role="status">Tinglayapman <span className="tabular-nums text-rose">0:{String(seconds).padStart(2, '0')}</span></p>
      ) : (
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={600} placeholder={status === 'processing' ? 'Ovoz matnga aylanmoqda…' : placeholder} aria-label={placeholder} className="min-w-0 flex-1 bg-transparent px-2 py-3 text-base outline-none placeholder:text-mist" />
      )}
      <button type="submit" disabled={!text.trim() || busy || recording} aria-label="Yuborish" className="grid size-12 shrink-0 place-items-center rounded-full text-gold hover:bg-gold/15">
        {busy ? <LoaderCircle className="size-6 animate-spin" /> : <SendHorizontal className="size-6" />}
      </button>
    </form>
  );
}
