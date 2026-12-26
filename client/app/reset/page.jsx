'use client';

import { LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { Khatam } from '@/components/Ornament';
import { api } from '@/lib/api';

const field = 'mt-1 w-full rounded-xl border border-line bg-deep px-4 py-3 text-base text-ink outline-none focus:border-gold';

export default function ResetPage() {
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (password !== again) return setError('Parollar bir xil emas.');
    setBusy(true);
    setError('');
    try {
      await api('/auth/reset', { body: { token: location.hash.slice(1), password } });
      location.replace('/');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center p-5">
      <div className="rise w-full max-w-sm">
        <Khatam className="mx-auto size-24" />
        <h1 className="mt-3 text-center text-3xl font-bold">Yangi parol</h1>
        <form onSubmit={submit} className="card mt-6 grid gap-4 p-5">
          <label className="text-sm text-mist">Yangi parol (kamida 8 belgi)<input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className={field} /></label>
          <label className="text-sm text-mist">Yana bir marta<input type="password" autoComplete="new-password" required value={again} onChange={(e) => setAgain(e.target.value)} className={field} /></label>
          {error && <p role="alert" className="text-sm text-rose">{error}</p>}
          <button className="btn btn-gold" disabled={busy}>{busy ? <LoaderCircle className="size-5 animate-spin" aria-label="Kutilmoqda" /> : 'Saqlash va kirish'}</button>
        </form>
        <p className="mt-4 text-center"><a href="/" className="text-gold underline underline-offset-4">Kirish sahifasi</a></p>
      </div>
    </main>
  );
}
