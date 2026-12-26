'use client';

import { ArrowRight, CalendarDays, Check, Flame, Mic } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { fx } from '@/lib/fx';
import { useApp } from './AppProvider';
import { Khatam, Registan } from './Ornament';
import Tilt from './Tilt';
import VoicePicker from './VoicePicker';

const DAYS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
const RANKS = ['Oddiy askar', 'O‘nboshi', 'Yuzboshi', 'Mingboshi', 'Tumanboshi', 'Amir'];

function useCountUp(target, run) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!run) return;
    let raf;
    const begun = performance.now();
    const step = (t) => {
      const k = Math.min(1, Math.max(0, (t - begun) / 1100));
      setValue(Math.round(target * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, run]);
  return value;
}

export default function Dashboard({ active, open, openLive }) {
  const { profile, today, ai, telegram, account, reload } = useApp();
  const { level, streak, week, stats } = profile;
  const xp = useCountUp(profile.xp, active);
  const accuracy = stats.quizTotal ? Math.round((stats.quizCorrect / stats.quizTotal) * 100) : 0;
  const photo = telegram?.photoUrl ?? account?.photo;
  const [photoOk, setPhotoOk] = useState(true);

  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
      <header className="rise card overflow-hidden lg:col-span-2">
        <Registan className="absolute inset-x-0 bottom-0 h-40 w-full lg:h-52" />
        <span aria-hidden="true" className="float absolute right-6 top-5 size-12 rounded-full bg-transparent shadow-[-9px_5px_0_0_#f3e3b0] drop-shadow-[0_0_14px_#f3e3b0]" />
        <div className="relative flex min-h-76 flex-col p-5 lg:min-h-80 lg:p-7">
          <p className="text-mist">Assalomu alaykum,</p>
          <h1 className="max-w-[75%] break-words text-4xl font-bold lg:text-5xl">{profile.name}</h1>
          {telegram?.id && <p className="mt-1 text-sm text-mist">Telegram ID: {telegram.id}</p>}
          {!ai && <p className="mt-3 w-fit rounded-full border border-gold/50 bg-deep/70 px-3 py-1 text-sm text-sand">Demo rejim: tayyor darslar</p>}
        </div>
      </header>

      <Tilt className="rise card card-gold flex items-center gap-5 p-5" style={{ '--i': 1 }}>
        <div className="relative grid size-28 shrink-0 place-items-center">
          <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true" fill="none" strokeWidth="5" strokeLinecap="round">
            <circle cx="50" cy="50" r="46" stroke="#27405f" />
            <circle cx="50" cy="50" r="46" stroke="#d4af37" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - Math.max(0.01, level.progress)} className="transition-[stroke-dashoffset] duration-1000" />
          </svg>
          {photo && photoOk
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={photo} alt="" referrerPolicy="no-referrer" onError={() => setPhotoOk(false)} className="size-20 rounded-full object-cover" />
            : <><Khatam className="absolute size-22" /><span className="font-display text-3xl font-bold text-sand">{profile.name[0]?.toUpperCase()}</span></>}
        </div>
        <div className="min-w-0">
          <h2 className="text-2xl font-bold text-sand">{level.title}</h2>
          <p className="font-display text-4xl font-bold tabular-nums">{xp} <span className="text-lg text-mist">XP</span></p>
          <p className="text-sm text-mist">{level.next ? `${level.nextTitle} unvoniga ${level.next - profile.xp} XP qoldi` : 'Eng oliy unvondasiz!'}</p>
        </div>
      </Tilt>

      <div className="rise card p-5" style={{ '--i': 2 }}>
        <div className="flex items-center gap-3">
          <Flame className={`size-11 ${streak ? 'flame fill-ember text-ember' : 'text-mist'}`} aria-hidden="true" />
          <div>
            <h2 className="text-2xl font-bold">{streak ? `${streak} kunlik streak` : 'Olovni yoqing'}</h2>
            <p className="text-sm text-mist">{week.some((d) => d.today && d.active) ? 'Bugungi mashg‘ulot bajarildi' : 'Bugun bitta mashg‘ulot kifoya'}</p>
          </div>
        </div>
        <ol className="mt-4 grid grid-cols-7 gap-1 text-center text-xs text-mist">
          {week.map((d, i) => (
            <li key={d.day} className="grid justify-items-center gap-1.5">
              <span className={`grid size-8 place-items-center rounded-full border ${d.active ? 'border-ember bg-ember text-deep' : d.today ? 'border-gold border-dashed' : 'border-line'}`}>{d.active && <Check className="size-4" strokeWidth={3} aria-label="Bajarilgan" />}</span>
              <span className={d.today ? 'font-semibold text-sand' : ''}>{DAYS[i]}</span>
            </li>
          ))}
        </ol>
      </div>

      <Tilt as="article" className="rise card overflow-hidden p-5" style={{ '--i': 3 }}>
        <span aria-hidden="true" className="absolute -right-2 -top-4 font-display text-8xl font-bold text-gold/12">{today.year}</span>
        <p className="flex items-center gap-2 text-sm text-gold"><CalendarDays className="size-4" aria-hidden="true" />{today.isToday ? 'Kun tarixi: bugun' : 'Kun tarixi: eng yaqin sana'}</p>
        <h2 className="mt-2 text-2xl font-bold">{today.title}</h2>
        <p className="text-sm text-sand">{today.date}</p>
        <p className="mt-2 text-mist">{today.text}</p>
      </Tilt>

      <div className="rise card flex flex-col justify-between gap-5 p-5" style={{ '--i': 4 }}>
        <dl className="grid grid-cols-3 divide-x divide-line text-center">
          {[['Dars', stats.lessons], ['Suhbat', stats.chats], ['Test aniqligi', `${accuracy}%`]].map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse"><dt className="text-sm text-mist">{label}</dt><dd className="font-display text-3xl font-bold tabular-nums">{value}</dd></div>
          ))}
        </dl>
        <div className="grid gap-3">
          <button className="btn btn-gold w-full" onClick={openLive}><Mic className="size-5" aria-hidden="true" /> Ustoz bilan gaplashish</button>
          <button className="btn btn-line w-full" onClick={() => open('lesson')}>Darsni boshlash <ArrowRight className="size-5" aria-hidden="true" /></button>
        </div>
      </div>

      <section className="rise card p-5" style={{ '--i': 5 }}>
        <h2 className="mb-3 text-xl font-bold">Ustoz ovozi</h2>
        <VoicePicker />
      </section>

      {account && (
        <section className="rise card p-5" style={{ '--i': 5 }}>
          <h2 className="text-xl font-bold">Akkaunt</h2>
          <p className="mb-3 mt-1 break-words text-sm text-mist">{account.email}</p>
          <button className="btn btn-line" onClick={() => api('/auth/logout', { body: {} }).then(reload).catch(fx.error)}>Chiqish</button>
        </section>
      )}

      <section className="rise card p-5 lg:col-span-2" style={{ '--i': 5 }}>
        <h2 className="text-xl font-bold">Amirlik yo‘li</h2>
        <ol className="mt-4 grid grid-cols-6">
          {RANKS.map((rank, i) => (
            <li key={rank} aria-current={i === level.index ? 'step' : undefined} className="relative grid justify-items-center gap-2 text-center text-[.68rem] leading-tight sm:text-sm">
              {i > 0 && <span aria-hidden="true" className={`absolute right-1/2 top-3.5 h-0.5 w-full ${i <= level.index ? 'bg-gold' : 'bg-line'}`} />}
              <span className={`relative size-7 rotate-45 rounded-md border-2 ${i <= level.index ? 'border-gold bg-gold' : 'border-line bg-night'} ${i === level.index ? 'shadow-[0_0_18px_#d4af37]' : ''}`} />
              <span className={`mt-1 ${i === level.index ? 'font-semibold text-sand' : 'text-mist'}`}>{rank}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
