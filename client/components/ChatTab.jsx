'use client';

import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { sfx, unlockAudio } from '@/lib/audio';
import { fx } from '@/lib/fx';
import { speaker } from '@/lib/speaker';
import { haptic } from '@/lib/telegram';
import { useRecorder } from '@/lib/useRecorder';
import { useApp } from './AppProvider';
import { Medallion } from './Ornament';
import Tilt from './Tilt';
import { AnswerBar, Karaoke, SpeakButton, speakAloud } from './Voice';

export default function ChatTab({ active }) {
  const { ai, applyOutcome } = useApp();
  const [people, setPeople] = useState(null);
  const [failed, setFailed] = useState(false);
  const [who, setWho] = useState(null);
  const [chats, setChats] = useState({}); // characterId -> xabarlar
  const [busy, setBusy] = useState(null); // javob kutilayotgan shaxs id si
  const [auto, setAuto] = useState(true);
  const end = useRef(null);
  const live = useRef({});
  useEffect(() => {
    live.current = { who: who?.id, auto, active };
  });

  const load = () => {
    setFailed(false);
    api('/characters').then((d) => setPeople(d.characters)).catch(() => setFailed(true));
  };
  useEffect(load, []);

  const messages = (who && chats[who.id]) || [];
  useEffect(() => {
    if (messages.length > 1) end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, busy]);

  const enter = (person) => {
    unlockAudio();
    haptic();
    sfx.tap();
    setWho(person);
    window.scrollTo({ top: 0 });
    if (chats[person.id]) return;
    setChats((c) => ({ ...c, [person.id]: [{ role: 'assistant', content: person.greeting }] }));
    if (auto) speakAloud(person.greeting, { voice: person.voice, id: `chat:${person.id}:0` });
  };

  const send = async (text) => {
    if (busy) return;
    const person = who;
    const history = messages;
    speaker.stop();
    haptic();
    setBusy(person.id);
    setChats((c) => ({ ...c, [person.id]: [...history, { role: 'user', content: text }] }));
    try {
      const r = await api('/chat/character', { body: { characterId: person.id, message: text, history } });
      setChats((c) => ({ ...c, [person.id]: [...c[person.id], { role: 'assistant', content: r.reply }] }));
      applyOutcome(r);
      const now = live.current;
      if (now.auto && now.active && now.who === person.id) speakAloud(r.reply, { voice: person.voice, id: `chat:${person.id}:${history.length + 1}` });
    } catch (err) {
      setChats((c) => ({ ...c, [person.id]: history }));
      fx.error(err);
    } finally {
      setBusy(null);
    }
  };

  const recorder = useRecorder({ ai, active: active && Boolean(who), onText: send });

  if (!who) {
    return (
      <>
        <h1 className="rise text-3xl font-bold lg:text-4xl">Kim bilan suhbatlashasiz?</h1>
        <p className="rise mt-1 text-mist" style={{ '--i': 1 }}>Tarixiy shaxs savolingizga o‘z davri tilida javob beradi.</p>
        {failed && <p className="card mt-4 p-5 text-center">Ro‘yxat yuklanmadi. <button className="font-semibold text-gold underline" onClick={load}>Qayta yuklash</button></p>}
        <div className="carousel -mx-4 mt-2 lg:mx-0">
          {!people && !failed && [0, 1, 2, 3].map((i) => <div key={i} className="card h-96 animate-pulse" />)}
          {people?.map((p) => (
            <div key={p.id}>
              <Tilt as="button" max={14} onClick={() => enter(p)} className="card flex h-full w-full flex-col items-center overflow-hidden rounded-t-[8.5rem] px-5 pb-6 pt-8 text-center" style={{ borderColor: `${p.color}88` }}>
                <Medallion icon={p.icon} color={p.color} className="float size-40" />
                <span className="mt-4 font-display text-2xl font-bold leading-tight">{p.name}</span>
                <span className="text-sm" style={{ color: p.color }}>{p.years}</span>
                <span className="mt-1 text-mist">{p.role}</span>
                <span className="btn btn-line mt-5 w-full">Suhbatni boshlash</span>
              </Tilt>
            </div>
          ))}
        </div>
      </>
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-var(--nav)-2.5rem)] max-w-2xl flex-col lg:min-h-[calc(100dvh-4.5rem)]">
      <header className="sticky top-2 z-20 card flex items-center gap-2 p-2 backdrop-blur-xl">
        <button onClick={() => { speaker.stop(); setWho(null); }} aria-label="Boshqa shaxs tanlash" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-panel"><ArrowLeft className="size-6" /></button>
        <Medallion icon={who.icon} color={who.color} className="size-12" />
        <div className="min-w-0 flex-1"><h1 className="truncate text-lg font-bold">{who.name}</h1><p className="truncate text-sm text-mist">{who.role}</p></div>
        <button aria-pressed={auto} aria-label="Javoblarni avtomatik o‘qish" onClick={() => { if (auto) speaker.stop(); setAuto(!auto); }} className={`grid size-11 shrink-0 place-items-center rounded-full ${auto ? 'text-gold' : 'text-mist'}`}>{auto ? <Volume2 className="size-6" /> : <VolumeX className="size-6" />}</button>
      </header>

      <ol className="flex flex-1 flex-col gap-3 py-4" aria-live="polite">
        {messages.map((m, i) => (
          m.role === 'user' ? (
            <li key={i} className="pop max-w-[82%] self-end rounded-2xl rounded-br-sm bg-jade px-4 py-3 text-deep">{m.content}</li>
          ) : (
            <li key={i} className="rise card max-w-[92%] self-start rounded-bl-sm py-3 pl-4 pr-2" style={{ borderColor: `${who.color}66` }}>
              <div className="flex items-end gap-1"><Karaoke text={m.content} id={`chat:${who.id}:${i}`} className="flex-1" /><SpeakButton text={m.content} voice={who.voice} id={`chat:${who.id}:${i}`} /></div>
            </li>
          )
        ))}
        {busy === who.id && <li className="dots card flex w-fit gap-1.5 px-5 py-4" aria-label="Javob yozilmoqda">{[0, 1, 2].map((i) => <i key={i} style={{ '--i': i }} />)}</li>}
        {messages.length === 1 && !busy && (
          <li className="mt-2 grid gap-2">
            {who.suggestions.map((s, i) => <button key={s} onClick={() => send(s)} className="rise btn btn-line justify-start text-left font-normal" style={{ '--i': i + 3 }}>{s}</button>)}
          </li>
        )}
        <li ref={end} aria-hidden="true" className="scroll-mb-[calc(var(--nav)+6rem)]" />
      </ol>

      <div className="sticky bottom-[calc(var(--nav)+.5rem)] z-20 lg:bottom-4"><AnswerBar recorder={recorder} onSubmit={send} busy={Boolean(busy)} placeholder="Savolingizni yozing" /></div>
    </div>
  );
}
