'use client';

import { TEACHERS, useApp } from './AppProvider';
import { Equalizer, speakAloud, useSpeaker } from './Voice';

/** Ustoz ovozi: o'g'il bola yoki qiz bola. Tanlanganda namuna eshitiladi. */
export default function VoicePicker() {
  const { teacher, chooseTeacher } = useApp();
  const voice = useSpeaker();
  return (
    <div role="radiogroup" aria-label="Ustoz ovozi" className="grid grid-cols-2 gap-2">
      {Object.values(TEACHERS).map((t) => {
        const on = t.id === teacher.id;
        const sample = `namuna:${t.id}`;
        return (
          <button
            key={t.id}
            role="radio"
            aria-checked={on}
            onClick={() => {
              chooseTeacher(t.id);
              speakAloud(`Salom! Men ${t.name} ustozman. Tarixni birga o‘rganamiz.`, { voice: t.id, id: sample });
            }}
            className={`flex min-h-16 items-center gap-3 rounded-xl border p-3 text-left transition-colors ${on ? 'border-gold bg-gold/15' : 'border-line bg-deep/50 hover:border-gold/60'}`}
          >
            <span className={`grid size-10 shrink-0 place-items-center rounded-full font-display text-lg font-bold ${on ? 'bg-gold text-deep' : 'bg-line text-sand'}`}>
              {voice.id === sample && voice.status === 'playing' ? <Equalizer /> : t.name[0]}
            </span>
            <span className="min-w-0"><span className="block font-semibold">{t.name}</span><span className="block text-xs text-mist">{t.kind}</span></span>
          </button>
        );
      })}
    </div>
  );
}
