'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setInitData } from '@/lib/api';
import { fx } from '@/lib/fx';
import { setServerVoice, speaker } from '@/lib/speaker';
import { initTelegram } from '@/lib/telegram';

export const TEACHERS = {
  'teacher-f': { id: 'teacher-f', name: 'Madina', kind: 'Qiz bola ovozi' },
  'teacher-m': { id: 'teacher-m', name: 'Sardor', kind: 'O‘g‘il bola ovozi' },
};

const Context = createContext(null);
export const useApp = () => useContext(Context);

export function AppProvider({ children }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [blocked, setBlocked] = useState(false);
  const [needLogin, setNeedLogin] = useState(false);
  const [teacherId, setTeacherId] = useState('teacher-f');

  const load = useCallback(async () => {
    try {
      const saved = localStorage.getItem('tarixai-teacher');
      if (TEACHERS[saved]) setTeacherId(saved);
    } catch {
      // xotira yopiq bo'lsa standart ovoz qoladi
    }
    try {
      const telegram = await initTelegram();
      if (telegram) setInitData(telegram.initData);
      const [me, health] = await Promise.all([api('/me'), api('/health')]);
      setServerVoice(health.voice);
      setData({ profile: me.profile, today: me.today, ai: health.ai, telegram, account: me.account });
      setNeedLogin(false);
      setBlocked(false);
    } catch (err) {
      if (!['LOGIN_REQUIRED', 'BLOCKED'].includes(err.code)) setError(err.message);
    }
  }, []);

  useEffect(() => {
    const askLogin = () => {
      speaker.stop();
      setData(null);
      setBlocked(false);
      setNeedLogin(true);
    };
    const showBlocked = () => {
      speaker.stop();
      setData(null);
      setNeedLogin(false);
      setBlocked(true);
    };
    addEventListener('tarixai-blocked', showBlocked);
    addEventListener('tarixai-login', askLogin);
    load();
    return () => {
      removeEventListener('tarixai-login', askLogin);
      removeEventListener('tarixai-blocked', showBlocked);
    };
  }, [load]);

  /** Server javobidagi {profile, reward} ni qo'llaydi */
  const applyOutcome = useCallback(({ profile, reward }) => {
    setData((d) => ({ ...d, profile: { ...profile, name: d.profile.name } }));
    fx.reward(reward);
  }, []);

  const chooseTeacher = (id) => {
    setTeacherId(id);
    try {
      localStorage.setItem('tarixai-teacher', id);
    } catch {
      // tanlov faqat shu seans uchun amal qiladi
    }
  };

  const retry = () => {
    setError(null);
    load();
  };

  return <Context value={{ ...data, ready: Boolean(data), error, needLogin, blocked, retry, applyOutcome, reload: load, teacher: TEACHERS[teacherId], chooseTeacher }}>{children}</Context>;
}
