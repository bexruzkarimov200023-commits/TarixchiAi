'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { audioContext, sfx, unlockAudio } from './audio';
import { fx } from './fx';
import { speaker } from './speaker';
import { haptic } from './telegram';
import { toWav } from './wav';

const TICK = 50;
const SILENCE = 1200; // shuncha jimlikdan keyin gap tugadi deb hisoblanadi
const MAX_TURN = 30_000;
const IDLE_RESET = 15_000;

/**
 * Ustoz bilan qo'ng'iroq: ustoz gapiradi -> mikrofon o'zi tinglaydi -> jimlikda javob yuboriladi -> ...
 * phase: idle | connecting | speaking | listening | hearing | thinking
 */
export function useLive({ ai, teacher, greeting, onOutcome }) {
  const [phase, setPhase] = useState('idle');
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [muted, setMuted] = useState(false);
  const [micOff, setMicOff] = useState(false);
  const [startedAt, setStartedAt] = useState(0);
  const session = useRef(null);
  const level = useRef(0);

  const release = useCallback(() => {
    const s = session.current;
    session.current = null;
    level.current = 0;
    if (!s) return null;
    s.alive = false;
    s.cancel?.();
    s.submit?.(null);
    s.node?.disconnect();
    s.stream?.getTracks().forEach((t) => t.stop());
    speaker.stop();
    return s;
  }, []);
  useEffect(() => () => void release(), [release]);

  const disableMic = (s, text) => {
    s.micOff = true;
    setMicOff(true);
    fx.toast(text);
  };

  /* --- 1-usul: MediaRecorder + jimlikni aniqlash + server STT --- */
  const openStream = async (s) => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    if (!s.alive) return stream.getTracks().forEach((t) => t.stop());
    const ctx = audioContext();
    s.stream = stream;
    s.node = ctx.createMediaStreamSource(stream);
    s.meter = ctx.createAnalyser();
    s.meter.fftSize = 1024;
    s.node.connect(s.meter);
  };

  const listenServer = (s, done) => {
    const data = new Uint8Array(s.meter.fftSize);
    let recorder, chunks, floor = 0.01, loud = 0, silent = 0, total = 0, started = false, closed = false;
    const record = () => {
      const mine = [];
      chunks = mine;
      recorder = new MediaRecorder(s.stream);
      recorder.ondataavailable = (e) => e.data.size && mine.push(e.data);
      recorder.start();
      total = 0;
    };
    const finish = () => {
      clearInterval(clock);
      closed = true;
      level.current = 0;
      const blobs = chunks;
      recorder.onstop = async () => {
        if (!s.alive) return;
        setPhase('thinking');
        try {
          const body = new FormData();
          body.append('audio', await toWav(new Blob(blobs, { type: recorder.mimeType })), 'ovoz');
          const { text } = await api('/voice/stt', { body });
          s.failures = 0;
          done(text);
        } catch (err) {
          if (!s.alive) return;
          if (err.code === 'AI_DISABLED') s.server = false; // brauzerning o'z nutq tanishiga o'tamiz
          else if (++s.failures >= 3) disableMic(s, 'Ovozni tanib bo‘lmayapti. Yozib suhbatlashishingiz mumkin.');
          else fx.error(err);
          done('');
        }
      };
      recorder.stop();
    };
    const clock = setInterval(() => {
      s.meter.getByteTimeDomainData(data);
      let sum = 0;
      for (const v of data) sum += ((v - 128) / 128) ** 2;
      const rms = Math.sqrt(sum / data.length);
      level.current = Math.min(1, rms * 5);
      total += TICK;
      const speech = rms > Math.max(0.018, floor * 2.6);
      if (!speech) floor += (rms - floor) * (rms < floor ? 0.3 : 0.03);
      loud = speech ? loud + TICK : Math.max(0, loud - TICK / 2);
      silent = speech ? 0 : silent + TICK;
      if (!started && loud >= 150) {
        started = true;
        setPhase('hearing');
      }
      if (started && (silent >= SILENCE || total >= MAX_TURN)) finish();
      else if (!started && total >= IDLE_RESET) {
        recorder.stop();
        record();
      }
    }, TICK);
    record();
    return () => {
      if (closed) return;
      closed = true;
      clearInterval(clock);
      level.current = 0;
      if (recorder.state !== 'inactive') recorder.stop();
    };
  };

  /* --- 2-usul: brauzerning nutq tanishi --- */
  const listenBrowser = (s, done) => {
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) {
      disableMic(s, 'Bu qurilmada ovozni tanish ishlamaydi. Yozib suhbatlashishingiz mumkin.');
      done('');
      return () => {};
    }
    const r = new Recognition();
    r.lang = 'uz-UZ';
    r.interimResults = true;
    let text = '';
    let error = null;
    const begun = Date.now();
    r.onresult = (e) => {
      text = Array.from(e.results, (x) => x[0].transcript).join(' ').trim();
      setPhase('hearing');
      setDraft(text);
    };
    r.onerror = (e) => {
      error = e.error;
    };
    r.onend = () => {
      const quick = Date.now() - begun < 700;
      s.failures = text ? 0 : quick || (error && error !== 'no-speech') ? s.failures + 1 : s.failures;
      if (['not-allowed', 'service-not-allowed', 'language-not-supported', 'audio-capture'].includes(error) || s.failures >= 3) {
        disableMic(s, error === 'not-allowed' ? 'Mikrofonga ruxsat berilmadi. Yozib suhbatlashishingiz mumkin.' : 'Ovozni tanib bo‘lmayapti. Yozib suhbatlashishingiz mumkin.');
      }
      setTimeout(() => done(text), text ? 0 : 350);
    };
    r.start();
    return () => {
      r.onresult = r.onerror = r.onend = null;
      r.abort();
    };
  };

  /** Bitta gapni kutadi: ovoz, yozma matn ('' — eshitilmadi, null — suhbat tugadi) */
  const listen = (s) =>
    new Promise((resolve) => {
      let over = false;
      const done = (text) => {
        if (over) return;
        over = true;
        s.cancel?.();
        s.cancel = s.submit = s.arm = null;
        setDraft('');
        resolve(text);
      };
      s.submit = done;
      s.arm = () => {
        s.cancel?.();
        s.cancel = null;
        if (over || s.muted || s.micOff) return;
        const stop = (s.server ? listenServer : listenBrowser)(s, done);
        if (over) stop();
        else s.cancel = stop;
      };
      setPhase('listening');
      s.arm();
    });

  const say = async (s, text) => {
    s.history.push({ role: 'assistant', content: text });
    setMessages([...s.history]);
    setPhase('speaking');
    const result = await speaker.speak(text, { voice: teacher, id: `live:${s.history.length - 1}` });
    if (result === 'no-voice' && s.alive) fx.toast('Ovoz ijro etilmadi. Javob ekranda yozilgan.');
  };

  const start = async () => {
    if (session.current) return;
    unlockAudio();
    haptic('medium');
    const s = { alive: true, history: [], failures: 0, correct: 0, wrong: 0, muted: false, micOff: false };
    s.server = ai && Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
    session.current = s;
    setMessages([]);
    setMuted(false);
    setMicOff(false);
    setPhase('connecting');
    setStartedAt(Date.now());
    if (s.server) {
      try {
        await openStream(s);
      } catch {
        if (s.alive) disableMic(s, 'Mikrofonga ruxsat berilmadi. Yozib suhbatlashishingiz mumkin.');
      }
    }
    if (!s.alive) return;
    sfx.record();
    await say(s, greeting);

    while (s.alive) {
      const text = await listen(s);
      if (!s.alive) break;
      if (!text) continue;
      const history = [...s.history];
      s.history.push({ role: 'user', content: text });
      setMessages([...s.history]);
      setPhase('thinking');
      try {
        const r = await api('/chat/teacher', { body: { message: text, history, teacher } });
        onOutcome(r);
        if (!s.alive) break;
        if (r.mark) s[r.mark] += 1;
        if (r.mark === 'correct') {
          sfx.correct();
          haptic('success');
          fx.burst();
        }
        await say(s, r.reply);
      } catch (err) {
        s.history = history;
        setMessages(history);
        fx.error(err);
      }
    }
  };

  /** Qo'ng'iroqni tugatadi va suhbat natijasini qaytaradi */
  const stop = () => {
    const s = release();
    setPhase('idle');
    return s && { history: s.history, correct: s.correct, wrong: s.wrong, seconds: Math.round((Date.now() - startedAt) / 1000) };
  };

  const toggleMute = () => {
    const s = session.current;
    if (!s) return;
    s.muted = !s.muted;
    level.current = 0;
    s.stream?.getAudioTracks().forEach((t) => (t.enabled = !s.muted));
    setMuted(s.muted);
    s.arm?.();
  };

  const send = (text) => {
    const s = session.current;
    if (!s?.submit) return false;
    s.submit(text);
    return true;
  };

  return { phase, messages, draft, muted, micOff, startedAt, level, start, stop, toggleMute, send, interrupt: () => speaker.stop() };
}
