'use client';

import { Ban, CircleAlert, CircleCheck, KeyRound, LoaderCircle, LockOpen, LogOut, RefreshCw, Search } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import FxLayer from '@/components/FxLayer';
import GoogleButton from '@/components/GoogleButton';
import { Khatam } from '@/components/Ornament';
import { api } from '@/lib/api';
import { fx } from '@/lib/fx';

function Login({ onDone }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/admin/login', { body: { email, password } });
      await onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const field = 'mt-1 w-full rounded-xl border border-line bg-deep px-4 py-3 text-base outline-none focus:border-gold';

  return (
    <main className="grid min-h-dvh place-items-center p-5">
      <div className="rise w-full max-w-sm">
        <Khatam className="mx-auto size-24" />
        <h1 className="mt-3 text-center text-3xl font-bold">Admin panel</h1>
        <form onSubmit={submit} className="card mt-6 grid gap-4 p-5">
          <label className="text-sm text-mist">Email<input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={`${field} text-ink`} /></label>
          <label className="text-sm text-mist">Parol<input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={`${field} text-ink`} /></label>
          {error && <p role="alert" className="text-sm text-rose">{error}</p>}
          <button className="btn btn-gold" disabled={busy}>{busy ? <LoaderCircle className="size-5 animate-spin" /> : 'Kirish'}</button>
        </form>
        <p className="my-4 text-center text-sm text-mist">yoki</p>
        <div className="grid justify-items-center text-center">
          <GoogleButton onDone={({ admin }) => (admin ? onDone() : setError('Bu Google akkaunt admin emas.'))} />
        </div>
      </div>
    </main>
  );
}

/** Bloklashni tasdiqlash yoki tiklash havolasini ko'rsatish oynasi */
function UserDialog({ user, link, onClose, onChanged }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    ref.current.showModal();
  }, []);

  const block = async () => {
    setBusy(true);
    try {
      await api(`/admin/users/${encodeURIComponent(user.id)}/block`, { body: { blocked: !user.blocked } });
      await onChanged();
      onClose();
    } catch (err) {
      fx.error(err);
      setBusy(false);
    }
  };
  const copy = () => navigator.clipboard.writeText(link).then(() => fx.toast('Havola nusxalandi.'), () => fx.toast('Nusxalab bo‘lmadi. Havolani belgilab, o‘zingiz nusxalang.'));

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="dialog-title" className="card m-auto w-[min(26rem,calc(100%-2rem))] bg-night p-5 text-ink backdrop:bg-deep/80">
      <h2 id="dialog-title" className="text-xl font-bold">{link ? 'Parolni tiklash havolasi' : user.blocked ? 'Blokdan chiqarilsinmi?' : 'Bloklansinmi?'}</h2>
      <p className="mt-1 break-words text-mist">{user.name}{user.contact && ` (${user.contact})`}</p>
      {link ? (
        <>
          <p className="mt-3 text-sm">Havolani faqat shu odamning o‘ziga bering. 30 daqiqa va bir marta ishlaydi.</p>
          <textarea readOnly value={link} rows={4} aria-label="Havola" onFocus={(e) => e.target.select()} className="mt-2 w-full resize-none break-all rounded-xl border border-line bg-deep p-3 text-xs" />
        </>
      ) : (
        <p className="mt-3 text-sm">{user.blocked ? 'U yana saytga kira oladi, natijalari joyida.' : 'U darhol saytdan chiqariladi va qayta kira olmaydi. Natijalari o‘chmaydi, blokni istalgan payt ochish mumkin.'}</p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn btn-line" onClick={onClose}>{link ? 'Yopish' : 'Bekor qilish'}</button>
        {link
          ? <button className="btn btn-gold" onClick={copy}>Nusxalash</button>
          : <button className={`btn ${user.blocked ? 'btn-gold' : 'bg-rose text-deep'}`} onClick={block} disabled={busy}>{user.blocked ? 'Blokdan chiqarish' : 'Bloklash'}</button>}
      </div>
    </dialog>
  );
}

function Panel({ data, reload, onLogout }) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [dialog, setDialog] = useState(null); // { user, link? }
  const showLink = async (user) => {
    try {
      const { link } = await api(`/admin/users/${encodeURIComponent(user.id)}/reset-link`, { body: {} });
      setDialog({ user, link });
    } catch (err) {
      fx.error(err);
    }
  };
  const { totals, services } = data;
  const needle = query.trim().toLowerCase();
  const users = data.users.filter((u) => !needle || `${u.name} ${u.contact ?? ''} ${u.provider}`.toLowerCase().includes(needle));

  const refresh = async () => {
    setLoading(true);
    await reload();
    setLoading(false);
  };

  return (
    <main className="mx-auto max-w-6xl p-4 lg:p-8">
      <header className="flex flex-wrap items-center gap-3">
        <div className="mr-auto"><h1 className="text-3xl font-bold">Admin panel</h1><p className="text-sm text-mist">{data.email}</p></div>
        <button className="btn btn-line" onClick={refresh} disabled={loading}><RefreshCw className={`size-5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" /> Yangilash</button>
        <button className="btn btn-line" onClick={onLogout}><LogOut className="size-5" aria-hidden="true" /> Chiqish</button>
      </header>

      <dl className="card mt-6 grid grid-cols-2 gap-y-5 p-5 text-center sm:grid-cols-3 lg:grid-cols-6">
        {[['Foydalanuvchi', totals.users], ['Bugun faol', totals.today], ['7 kunda faol', totals.week], ['O‘tilgan dars', totals.lessons], ['Suhbat xabari', totals.chats], ['Test aniqligi', `${totals.accuracy}%`]].map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse"><dt className="text-sm text-mist">{label}</dt><dd className="font-display text-3xl font-bold tabular-nums">{value}</dd></div>
        ))}
      </dl>

      <section className="mt-6" aria-labelledby="services">
        <h2 id="services" className="text-xl font-bold">Xizmatlar holati</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {services.map((s) => (
            <li key={s.name} className="card flex items-start gap-3 p-4">
              {s.ok ? <CircleCheck className="size-5 shrink-0 text-jade" aria-label="Ishlayapti" /> : <CircleAlert className="size-5 shrink-0 text-ember" aria-label="E’tibor kerak" />}
              <span><span className="block font-semibold">{s.name}</span><span className="text-sm text-mist">{s.note}</span></span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6" aria-labelledby="users">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="users" className="mr-auto text-xl font-bold">Foydalanuvchilar</h2>
          <label className="card flex w-full items-center gap-2 px-3 sm:w-72"><Search className="size-5 text-mist" aria-hidden="true" /><input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Qidirish" placeholder="Ism yoki email" className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none placeholder:text-mist" /></label>
        </div>
        <div className="card mt-3 overflow-x-auto">
          <table className="w-full min-w-[62rem] text-left text-sm">
            <thead className="text-mist"><tr>{['Ism', 'Kirish turi', 'Unvon', 'XP', 'Streak', 'Dars', 'Suhbat', 'Test', 'Oxirgi faollik', 'Amallar'].map((h, i) => <th key={h} scope="col" className={`px-4 py-3 font-medium ${i > 2 && i < 8 ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-line">
                  <td className="max-w-56 px-4 py-3"><span className="block truncate font-semibold">{u.name}</span>{u.blocked && <span className="font-semibold text-rose">Bloklangan</span>}{u.contact && <span className="block truncate text-mist">{u.contact}</span>}</td>
                  <td className="px-4 py-3">{u.provider}</td>
                  <td className="px-4 py-3">{u.level}</td>
                  {[u.xp, u.streak, u.stats.lessons, u.stats.chats, `${u.stats.quizCorrect}/${u.stats.quizTotal}`].map((v, i) => <td key={i} className="px-4 py-3 text-right tabular-nums">{v}</td>)}
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">{u.lastActive ?? 'Hali yo‘q'}</td>
                  <td className="whitespace-nowrap px-4 py-2">
                    {u.admin ? <span className="text-sand">Admin</span> : (
                      <span className="flex gap-1">
                        <button onClick={() => setDialog({ user: u })} className={`flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 font-semibold hover:bg-panel ${u.blocked ? 'text-jade' : 'text-rose'}`}>{u.blocked ? <LockOpen className="size-4" aria-hidden="true" /> : <Ban className="size-4" aria-hidden="true" />}{u.blocked ? 'Ochish' : 'Bloklash'}</button>
                        {u.hasPassword && <button onClick={() => showLink(u)} aria-label={`${u.name}: parolni tiklash havolasi`} title="Parolni tiklash havolasi" className="grid size-10 place-items-center rounded-lg text-gold hover:bg-panel"><KeyRound className="size-4" /></button>}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!users.length && <p className="p-6 text-center text-mist">{needle ? 'Bunday foydalanuvchi topilmadi.' : 'Hali foydalanuvchi yo‘q.'}</p>}
        </div>
      </section>
      {dialog && <UserDialog key={dialog.user.id} {...dialog} onClose={() => setDialog(null)} onChanged={reload} />}
    </main>
  );
}

export default function AdminPage() {
  const [data, setData] = useState(undefined); // undefined: tekshirilmoqda, null: kirilmagan

  const load = useCallback(async () => {
    try {
      setData(await api('/admin/overview'));
    } catch {
      setData(null);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const logout = async () => {
    try {
      await api('/admin/logout', { body: {} });
      setData(null);
    } catch (err) {
      fx.error(err);
    }
  };

  return (
    <>
      {data === undefined && <p role="status" className="grid min-h-dvh place-items-center text-mist">Yuklanmoqda…</p>}
      {data === null && <Login onDone={load} />}
      {data && <Panel data={data} reload={load} onLogout={logout} />}
      <FxLayer />
    </>
  );
}
