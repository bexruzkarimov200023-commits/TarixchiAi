'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { audioContext, sfx, unlockAudio } from './audio';
import { fx } from './fx';
import { speaker } from './speaker';
import { haptic } from './telegram';
import { toWav } from './wav';

const MAX_SECONDS = 60;
const TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];

const micError = (err) =>
  new Error(
    err?.name === 'NotAllowedError' || err?.name === 'not-allowed' ? 'Mikrofonga ruxsat berilmadi. Sozlamalardan ruxsat bering yoki yozib yuboring.'
    : err?.name === 'NotFoundError' ? 'Mikrofon topilmadi. Javobni yozib yuborishingiz mumkin.'
    : 'Mikrofonni yoqib bo‘lmadi. Javobni yozib yuboring.',
  );

/**
 * Mikrofon: MediaRecorder -> /api/voice/stt. AI o'chiq bo'lsa brauzerning o'z nutq tanishi sinab ko'riladi.
 * status: idle | starting | recording | processing
 */
export function useRecorder({ ai, active, onText }) {
  const [status, setStatus] = useState('idle');
  const [seconds, setSeconds] = useState(0);
  const [serverDown, setServerDown] = useState(false);
  const session = useRef(null);
  const level = useRef(0);
  const onTextRef = useRef(onText);
  useEffect(() => {
    onTextRef.current = onText;
  });

  const cleanup = useCallback(() => {
    const s = session.current;
    session.current = null;
    level.current = 0;
    if (!s) return;
    clearInterval(s.clock);
    cancelAnimationFrame(s.raf);
    s.node?.disconnect();
    s.stream?.getTracks().forEach((t) => t.stop());
    if (s.recorder) s.recorder.onstop = null;
    if (s.recognition) {
      s.recognition.onresult = s.recognition.onerror = s.recognition.onend = null;
      s.recognition.abort();
    }
  }, []);
  useEffect(() => cleanup, [cleanup]);
  useEffect(() => {
    if (active) return;
    // Boshqa sahifaga o'tilganda mikrofon yoniq qolmasin
    cleanup();
    setStatus((s) => (s === 'processing' ? s : 'idle'));
  }, [active, cleanup]);

  const fail = useCallback((err) => {
    cleanup();
    setStatus('idle');
    fx.error(err);
  }, [cleanup]);

  const stop = useCallback(() => {
    const s = session.current;
    if (s?.recorder?.state === 'recording') s.recorder.stop();
    s?.recognition?.stop();
  }, []);

  const startClock = (s) => {
    setSeconds(0);
    const begun = Date.now();
    s.clock = setInterval(() => {
      const passed = Math.floor((Date.now() - begun) / 1000);
      setSeconds(passed);
      if (passed >= MAX_SECONDS) stop();
    }, 250);
  };

  const startRecorder = async (s) => {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('unsupported');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    if (session.current !== s) return stream.getTracks().forEach((t) => t.stop());
    s.stream = stream;

    const ctx = audioContext();
    if (ctx) {
      s.node = ctx.createMediaStreamSource(stream);
      const meter = ctx.createAnalyser();
      meter.fftSize = 256;
      s.node.connect(meter);
      const data = new Uint8Array(meter.fftSize);
      const measure = () => {
        meter.getByteTimeDomainData(data);
        level.current = Math.min(1, Math.sqrt(data.reduce((sum, v) => sum + ((v - 128) / 128) ** 2, 0) / data.length) * 4);
        s.raf = requestAnimationFrame(measure);
      };
      measure();
    }

    const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks = [];
    s.recorder = recorder;
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = async () => {
      const type = (recorder.mimeType || mimeType || 'audio/webm').split(';')[0];
      cleanup();
      setStatus('processing');
      try {
        const body = new FormData();
        body.append('audio', await toWav(new Blob(chunks, { type })), 'ovoz');
        const { text } = await api('/voice/stt', { body });
        onTextRef.current(text);
      } catch (err) {
        if (err.code === 'AI_DISABLED') {
          setServerDown(true);
          err.message = 'AI ovoz tanish ishlamayapti. Mikrofonni yana bosing (brauzer orqali) yoki yozib yuboring.';
        }
        fx.error(err);
      } finally {
        setStatus('idle');
      }
    };
    recorder.start();
    startClock(s);
    setStatus('recording');
  };

  const startRecognition = (s, Recognition) => {
    const recognition = new Recognition();
    s.recognition = recognition;
    recognition.lang = 'uz-UZ';
    let text = '';
    recognition.onstart = () => {
      startClock(s);
      setStatus('recording');
    };
    recognition.onresult = (e) => {
      text = Array.from(e.results, (r) => r[0].transcript).join(' ').trim();
    };
    recognition.onerror = (e) => fail(e.error === 'no-speech' ? new Error('Ovozingiz eshitilmadi. Yana urinib ko‘ring.') : micError({ name: e.error }));
    recognition.onend = () => {
      cleanup();
      setStatus('idle');
      if (text) onTextRef.current(text);
      else fx.toast('Ovozingiz eshitilmadi. Yana urinib ko‘ring.');
    };
    recognition.start();
  };

  const toggle = async () => {
    if (status === 'recording') {
      haptic('medium');
      return stop();
    }
    if (status !== 'idle' || session.current) return;
    speaker.stop();
    unlockAudio();
    haptic('medium');
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    const useServer = ai && !serverDown;
    if (!useServer && !Recognition) return fx.toast('Bu qurilmada ovozni tanish hozircha ishlamaydi. Javobni yozib yuboring.');

    const s = {};
    session.current = s;
    setStatus('starting');
    try {
      if (useServer) await startRecorder(s);
      else startRecognition(s, Recognition);
      if (session.current === s) sfx.record();
    } catch (err) {
      if (session.current === s) fail(micError(err));
    }
  };

  return { status, seconds, level, toggle };
}
