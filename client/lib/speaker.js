import { api } from './api';
import { audioContext, unlockAudio } from './audio';

/**
 * Ovozli o'qish: serverdagi o'zbekcha ovoz, u bo'lmasa brauzerning Web Speech API si.
 * status: idle | loading | playing | paused.  progress: 0..1 (karaoke matn uchun).
 */
const IDLE = { status: 'idle', id: null, progress: 0 };

let state = IDLE;
let serverVoice = false; // serverda ovoz xizmati yoqilganmi
let token = 0; // har yangi speak/stop oldingisini bekor qiladi
let current = null; // { text, pause, resume, dispose, finish }
let analyser = null;
let input = null; // ovozni tiniqlashtiruvchi zanjir boshi
const listeners = new Set();
const cache = new Map();

const update = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

export const setServerVoice = (enabled) => {
  serverVoice = enabled;
};

/** Ovoz xizmati har bo'lak boshi va oxiriga ~1 soniya jimlik qo'shadi. Tabiiy nafas pauzasini qoldirib, qolganini tashlaymiz. */
function trim(buffer) {
  const data = buffer.getChannelData(0);
  const rate = buffer.sampleRate;
  let first = 0;
  let last = data.length - 1;
  while (first < last && Math.abs(data[first]) < 0.008) first += 1;
  while (last > first && Math.abs(data[last]) < 0.008) last -= 1;
  const from = Math.max(0, first / rate - 0.08);
  return { buffer, from, duration: Math.min(buffer.duration, last / rate + 0.24) - from };
}

function loadAudio(text, voice) {
  const key = `${voice}\n${text}`;
  if (!cache.has(key)) {
    const job = api('/voice/tts', { body: { text, voice }, as: 'buffer' }).then((data) => audioContext().decodeAudioData(data)).then(trim);
    job.catch(() => cache.delete(key));
    cache.set(key, job);
    if (cache.size > 40) cache.delete(cache.keys().next().value);
  }
  return cache.get(key);
}

/* ---------- 1-dvigatel: server ovozi (Web Audio) ---------- */

/** Birinchi bo'lak qisqa (tez boshlanadi), keyingilari uzun: ohang gapdan gapga ravon o'tadi */
function splitText(text) {
  const chunks = [];
  for (const sentence of text.match(/[^.!?]+[.!?]*[»”"]?\s*/g) ?? [text]) {
    if (chunks.length && chunks.at(-1).length + sentence.length <= (chunks.length === 1 ? 170 : 420)) chunks[chunks.length - 1] += sentence;
    else chunks.push(sentence);
  }
  return chunks;
}

async function playServer(text, voice, my) {
  const chunks = splitText(text);
  const load = (i) => i < chunks.length && loadAudio(chunks[i], voice).catch(() => {});
  load(1);
  let clip = await loadAudio(chunks[0], voice); // xato bo'lsa chaqiruvchi zaxira ovozga o'tadi
  if (my !== token) return;

  const ctx = audioContext();
  if (!analyser) {
    analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.78;
    analyser.connect(ctx.destination);
    // Tiniqlik: past g'uvillashni kesamiz, undoshlarni ko'taramiz, balandlikni tekislaymiz
    const node = (type, frequency, gain = 0) => {
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = frequency;
      f.gain.value = gain;
      return f;
    };
    input = node('highpass', 85);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -22;
    comp.ratio.value = 2;
    input.connect(node('peaking', 2800, 2.5)).connect(node('highshelf', 6500, 1.5)).connect(comp).connect(analyser);
  }
  let source = null;
  let timer;
  let index = 0;
  let offset = 0;
  let startedAt = 0;
  let paused = false;
  let doneChars = 0;

  const halt = () => {
    clearInterval(timer);
    if (!source) return;
    source.onended = null;
    source.stop();
    source.disconnect();
    source = null;
  };
  const start = () => {
    load(index + 1);
    load(index + 2);
    source = ctx.createBufferSource();
    source.buffer = clip.buffer;
    source.connect(input);
    source.onended = advance;
    startedAt = ctx.currentTime - offset;
    const { duration } = clip;
    source.start(0, clip.from + offset, Math.max(0.01, duration - offset));
    timer = setInterval(() => {
      const part = Math.min(1, (ctx.currentTime - startedAt) / duration);
      update({ progress: (doneChars + part * chunks[index].length) / text.length });
    }, 90);
    update({ status: 'playing' });
  };
  const advance = async () => {
    if (my !== token) return;
    halt();
    doneChars += chunks[index].length;
    index += 1;
    offset = 0;
    clip = null;
    if (index >= chunks.length) return current.finish(true);
    try {
      const loaded = await loadAudio(chunks[index], voice);
      if (my !== token) return;
      clip = loaded;
      if (!paused) start();
    } catch {
      if (my === token) current.finish(false, 'no-voice');
    }
  };
  current.pause = () => {
    paused = true;
    if (source) offset = Math.min(clip.duration, ctx.currentTime - startedAt);
    halt();
  };
  current.resume = () => {
    paused = false;
    update({ status: 'playing' });
    if (clip) start();
  };
  current.dispose = halt;
  start();
}

/* ---------- 2-dvigatel: brauzer ovozi (Web Speech API) ---------- */

function pickVoice() {
  const voices = speechSynthesis.getVoices();
  // O'zbekcha ovoz kam uchraydi, talaffuzi eng yaqin tillar: turk va ozarbayjon
  for (const lang of ['uz', 'tr', 'az']) {
    const found = voices.find((v) => v.lang.toLowerCase().startsWith(lang));
    if (found) return found;
  }
  return null;
}

function playSpeech(text, my) {
  const parts = text.match(/[^.!?…]+[.!?…]*[»”"]?\s*/g) ?? [text];
  const starts = parts.map((_, i) => parts.slice(0, i).join('').length / text.length);
  const voice = pickVoice();
  // Ingliz yoki rus ovozi o'zbekchani buzib o'qiydi: undan ko'ra matnning o'zi yaxshi
  if (!voice && speechSynthesis.getVoices().length) return current.finish(false, 'no-voice');
  let index = 0;
  let run = 0;
  let watchdog;

  const say = () => {
    if (my !== token) return;
    if (index >= parts.length) return current.finish(true);
    const mine = ++run;
    const alive = () => my === token && mine === run;
    const u = new SpeechSynthesisUtterance(parts[index]);
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? 'uz-UZ';
    u.rate = 0.95;
    // Ba'zi qurilmalarda ovoz bor deb ko'rinadi, lekin hech qachon boshlanmaydi
    watchdog = setTimeout(() => alive() && current.finish(false, 'no-voice'), 5000);
    u.onstart = () => {
      clearTimeout(watchdog);
      if (alive()) update({ status: 'playing', progress: starts[index] });
    };
    u.onboundary = (e) => alive() && update({ progress: Math.min(1, starts[index] + e.charIndex / text.length) });
    u.onend = () => {
      if (!alive()) return;
      index += 1;
      say();
    };
    u.onerror = () => {
      clearTimeout(watchdog);
      if (alive()) current.finish(false, 'no-voice');
    };
    current.utterance = u; // Chrome'da obyekt xotiradan erta o'chmasligi uchun
    speechSynthesis.speak(u);
  };
  const halt = () => {
    run += 1;
    clearTimeout(watchdog);
    speechSynthesis.cancel();
  };
  current.pause = halt; // davom ettirilganda shu gap boshidan o'qiladi
  current.resume = () => {
    update({ status: 'playing' });
    say();
  };
  current.dispose = halt;
  say();
}

/* ---------- Umumiy boshqaruv ---------- */

export const speaker = {
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: () => state,
  getServerSnapshot: () => IDLE,

  /**
   * Matnni o'qiydi. Natija: 'ended' (oxirigacha), 'stopped' (to'xtatildi) yoki 'no-voice'.
   */
  speak(text, { voice, id = text } = {}) {
    speaker.stop();
    unlockAudio();
    const my = ++token;
    return new Promise((resolve) => {
      current = {
        finish(ok, reason) {
          current?.dispose?.();
          current = null;
          token += 1;
          update({ status: 'idle', progress: ok ? 1 : 0 });
          resolve(ok ? 'ended' : (reason ?? 'stopped'));
        },
      };
      update({ status: 'loading', id, progress: 0 });

      const fallback = () => {
        if (my !== token) return;
        if ('speechSynthesis' in window) playSpeech(text, my);
        else current.finish(false, 'no-voice');
      };
      if (serverVoice && audioContext()) {
        playServer(text, voice, my).catch(fallback);
      } else fallback();
    });
  },

  /** Keyingi bo'lak kutdirmasligi uchun oldindan yuklab qo'yadi */
  preload(text, voice) {
    if (serverVoice && audioContext()) loadAudio(splitText(text)[0], voice).catch(() => {});
  },

  toggle() {
    if (!current) return;
    if (state.status === 'playing') {
      current.pause();
      update({ status: 'paused' });
    } else if (state.status === 'paused') {
      unlockAudio();
      current.resume();
    }
  },

  stop() {
    current?.finish(false);
  },

  /** Visualizer uchun chastotalar (0..1). AI ovozida haqiqiy, brauzer ovozida taqlid. */
  levels(out, time) {
    const n = out.length;
    if (state.status !== 'playing') {
      for (let i = 0; i < n; i++) out[i] = 0.05 + 0.035 * Math.sin(time / 700 + i * 0.5);
    } else if (analyser && current && !current.utterance) {
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      for (let i = 0; i < n; i++) out[i] = data[Math.floor((i / n) * data.length * 0.7)] / 255;
    } else {
      for (let i = 0; i < n; i++) {
        out[i] = 0.18 + 0.6 * Math.abs(Math.sin(time / 170 + i * 0.9) * Math.sin(time / 410 + i * 0.37) * Math.cos(time / 1100 + i));
      }
    }
    return out;
  },
};
