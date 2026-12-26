'use client';

import { useState } from 'react';
import { AppProvider, useApp } from '@/components/AppProvider';
import Background from '@/components/Background';
import ChatTab from '@/components/ChatTab';
import Dashboard from '@/components/Dashboard';
import FxLayer from '@/components/FxLayer';
import Gate from '@/components/Gate';
import LessonTab from '@/components/LessonTab';
import LoginScreen from '@/components/LoginScreen';
import LiveCall from '@/components/LiveCall';
import Nav from '@/components/Nav';
import QuizTab from '@/components/QuizTab';
import { api } from '@/lib/api';
import { fx } from '@/lib/fx';
import { sfx, unlockAudio } from '@/lib/audio';
import { speaker } from '@/lib/speaker';
import { haptic } from '@/lib/telegram';

const TABS = { home: Dashboard, lesson: LessonTab, chat: ChatTab, quiz: QuizTab };

function Shell() {
  const { ready, error, needLogin, blocked, retry, reload } = useApp();
  const [tab, setTab] = useState('home');
  const [live, setLive] = useState(false);
  const [visited, setVisited] = useState(['home']);

  const open = (next) => {
    if (next === tab) return;
    unlockAudio();
    sfx.tap();
    haptic();
    speaker.stop();
    setTab(next);
    setVisited((v) => (v.includes(next) ? v : [...v, next]));
    window.scrollTo({ top: 0 });
  };

  const openLive = () => {
    unlockAudio();
    sfx.tap();
    speaker.stop();
    setLive(true);
  };

  return (
    <>
      <Background />
      <Gate open={ready || needLogin || blocked || Boolean(error)} />
      {error && (
        <main className="relative grid min-h-dvh place-items-center p-6 text-center">
          <div className="card max-w-sm p-6">
            <h1 className="text-2xl">Darvoza ochilmadi</h1>
            <p className="mt-2 text-mist">{error}</p>
            <button className="btn btn-gold mt-5" onClick={retry}>Qayta urinish</button>
          </div>
        </main>
      )}
      {blocked && (
        <main className="relative grid min-h-dvh place-items-center p-6 text-center">
          <div className="card max-w-sm p-6">
            <h1 className="text-2xl font-bold">Akkaunt bloklangan</h1>
            <p className="mt-2 text-mist">Admin bu akkauntga kirishni yopgan. Xato deb o‘ylasangiz, adminga murojaat qiling.</p>
            <button className="btn btn-line mt-5" onClick={() => api('/auth/logout', { body: {} }).then(reload).catch(fx.error)}>Boshqa akkaunt bilan kirish</button>
          </div>
        </main>
      )}
      {needLogin && !error && <LoginScreen />}
      {ready && (
        <>
          <main className="relative mx-auto max-w-lg px-4 pb-[calc(var(--nav)+1.5rem)] pt-4 lg:max-w-5xl lg:pb-10 lg:pl-32 lg:pr-6 lg:pt-8">
            {visited.map((name) => {
              const Tab = TABS[name];
              return (
                <section key={name} hidden={name !== tab}>
                  <Tab active={name === tab} open={open} openLive={openLive} />
                </section>
              );
            })}
          </main>
          <Nav tab={tab} open={open} />
          {live && <LiveCall onClose={() => setLive(false)} />}
        </>
      )}
      <FxLayer />
    </>
  );
}

export default function Page() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
