'use client';

import { LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/lib/api';
import { unlockAudio } from '@/lib/audio';
import { useApp } from './AppProvider';
import GoogleButton from './GoogleButton';
import { Registan } from './Ornament';

const field = 'mt-1 w-full rounded-xl border border-line bg-deep px-4 py-3 text-base text-ink outline-none focus:border-gold';

/** Saytga kirishdan oldingi sahifa: Google yoki email va parol */
export default function LoginScreen() {
  const { reload } = useApp();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const isForgot = mode === 'forgot';
  const isNew = mode === 'register';
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }), required: true, className: field });

  const submit = async (e) => {
    e.preventDefault();
    unlockAudio();
    setBusy(true);
    setError('');
    try {
      await api(`/auth/${mode}`, { body: form });
      if (isForgot) {
        setSent(true);
        setBusy(false);
      } else await reload();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const change = (next) => {
    setMode(next);
    setError('');
    setSent(false);
  };

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-5 pb-40 pt-8">
      <Registan className="pointer-events-none absolute inset-x-0 bottom-0 h-36 w-full" />
      <div className="rise relative w-full max-w-sm">
        <h1 className="gold-text text-center text-5xl font-bold">TarixAI</h1>
        <p className="mt-1 text-center text-mist">Tarixni ovozli ustoz bilan o‘rganing</p>

        <div className="card mt-6 p-5">
          <div className="grid grid-cols-2 rounded-xl border border-line bg-deep/60 p-1">
            {[['login', 'Kirish'], ['register', 'Ro‘yxatdan o‘tish']].map(([id, label]) => (
              <button key={id} type="button" aria-pressed={mode === id} onClick={() => change(id)} className={`min-h-11 rounded-lg text-sm font-semibold transition-colors ${mode === id ? 'bg-gold text-deep' : 'text-mist'}`}>{label}</button>
            ))}
          </div>
          {isForgot && <><h2 className="mt-5 text-xl font-bold">Parolni tiklash</h2><p className="mt-1 text-sm text-mist">Emailingizga yangi parol o‘rnatish havolasini yuboramiz.</p></>}
          {sent ? (
            <div role="status" className="mt-4">
              <p>Shu email bilan akkaunt bo‘lsa, unga havola yuborildi. U 30 daqiqa ishlaydi. Xat ko‘rinmasa, «Spam» papkasini ham tekshiring.</p>
              <p className="mt-2 text-sm text-mist">Google orqali ro‘yxatdan o‘tgan bo‘lsangiz, parol kerak emas: Google tugmasini bosing.</p>
              <button type="button" className="btn btn-line mt-4 w-full" onClick={() => change('login')}>Kirishga qaytish</button>
            </div>
          ) : <form onSubmit={submit} className="mt-4 grid gap-4">
            {isNew && <label className="pop text-sm text-mist">Ismingiz<input autoComplete="name" minLength={2} maxLength={60} {...bind('name')} /></label>}
            <label className="text-sm text-mist">Email<input type="email" autoComplete="email" {...bind('email')} /></label>
            {!isForgot && <label className="text-sm text-mist">Parol{isNew && ' (kamida 8 belgi)'}<input type="password" autoComplete={isNew ? 'new-password' : 'current-password'} minLength={isNew ? 8 : undefined} {...bind('password')} /></label>}
            {error && <p role="alert" className="text-sm text-rose">{error}</p>}
            <button className="btn btn-gold" disabled={busy}>{busy ? <LoaderCircle className="size-5 animate-spin" aria-label="Kutilmoqda" /> : isForgot ? 'Havola yuborish' : isNew ? 'Akkaunt ochish' : 'Kirish'}</button>
            {!isNew && <button type="button" className="min-h-11 text-sm text-gold underline underline-offset-4" onClick={() => change(isForgot ? 'login' : 'forgot')}>{isForgot ? 'Kirishga qaytish' : 'Parolni unutdingizmi?'}</button>}
          </form>}
          <p className="my-3 text-center text-sm text-mist">yoki</p>
          <div className="grid justify-items-center text-center"><GoogleButton onDone={reload} /></div>
        </div>
      </div>
    </main>
  );
}
