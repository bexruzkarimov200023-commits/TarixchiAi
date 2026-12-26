import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { noteFailure, openaiVoiceReady, synthesize as openaiSpeech } from './ai.js';
import { config } from './config.js';
import { speakable } from './uzbek.js';

/**
 * Ovozlar. Asosiy: Microsoft'ning o'zbekcha neyron ovozlari (kalit kerak emas).
 * Zaxira: OpenAI TTS (o'zbek tilini rasman qo'llamaydi, talaffuzi sun'iyroq).
 */
const MADINA = 'uz-UZ-MadinaNeural';
const SARDOR = 'uz-UZ-SardorNeural';
const VOICES = {
  // Pitch o'zgartirilmaydi: neyron ovozni sun'iylashtiradi. Farq faqat sur'atda.
  'teacher-f': { name: MADINA, rate: '-3%', openai: 'nova' },
  'teacher-m': { name: SARDOR, rate: '-2%', openai: 'onyx' },
  'amir-temur': { name: SARDOR, rate: '-9%', openai: 'onyx' },
  jaloliddin: { name: SARDOR, rate: '+3%', openai: 'echo' },
  navoiy: { name: SARDOR, rate: '-7%', openai: 'fable' },
  ulugbek: { name: SARDOR, rate: '-3%', openai: 'alloy' },
  tomaris: { name: MADINA, rate: '-7%', openai: 'shimmer' },
};

export const isVoice = (id) => Object.hasOwn(VOICES, id);
export const voiceEnabled = () => config.ttsProvider === 'uzbek' || (config.ttsProvider === 'openai' && openaiVoiceReady());

const escapeXml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const FIRST_SOUND_MS = 3000; // ulanish ba'zan osilib qoladi: tovush kelmasa darhol qayta ulanamiz
const HEDGE_MS = 1100;
const STALL_MS = 4000;
const ATTEMPTS = 4;
const CHUNK = 600;

/** Gap chegaralari bo'yicha qisqa bo'laklar: parallel tayyorlanadi, uzilsa faqat bittasi qaytariladi */
export function splitSpeech(text) {
  const chunks = [];
  for (const sentence of text.match(/[^.!?]+[.!?]*\s*/g) ?? [text]) {
    if (chunks.length && chunks.at(-1).length + sentence.length <= CHUNK) chunks[chunks.length - 1] += sentence;
    else chunks.push(sentence);
  }
  return chunks.map((c) => c.trim()).filter((c) => /[\p{L}\p{N}]/u.test(c));
}

async function requestChunk(text, voice, onSound) {
  const tts = new MsEdgeTTS();
  let timer;
  let expire;
  const timeout = new Promise((_, reject) => {
    expire = () => reject(new Error('ovoz xizmati javob bermadi'));
  });
  const watch = (ms) => {
    clearTimeout(timer);
    timer = setTimeout(expire, ms);
  };
  const work = async () => {
    await tts.setMetadata(voice.name, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(escapeXml(text), { rate: voice.rate });
    const parts = [];
    for await (const part of audioStream) {
      parts.push(part);
      onSound();
      watch(STALL_MS);
    }
    const audio = Buffer.concat(parts);
    if (!audio.length) throw new Error('bo‘sh audio qaytdi');
    return audio;
  };
  watch(FIRST_SOUND_MS);
  try {
    return await Promise.race([work(), timeout]);
  } finally {
    clearTimeout(timer);
    tts.close();
  }
}

/** Birinchi ulanish sekin bo'lsa, zaxira ulanish ochiladi va qaysi biri oldin tugasa, o'sha olinadi */
function hedgedChunk(text, voice) {
  let timer;
  let backup = false;
  const first = requestChunk(text, voice, () => clearTimeout(timer));
  const second = new Promise((resolve, reject) => {
    timer = setTimeout(() => {
      backup = true;
      requestChunk(text, voice, () => {}).then(resolve, reject);
    }, HEDGE_MS);
    first.catch((err) => !backup && reject(err)); // birinchisi zaxira ochilmasdan yiqilsa, kutib qolmaymiz
  });
  return Promise.any([first, second]).finally(() => clearTimeout(timer));
}

async function chunkWithRetry(text, voice) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await hedgedChunk(text, voice);
    } catch (err) {
      if (attempt >= ATTEMPTS) throw err.errors?.[0] ?? err;
      await new Promise((r) => setTimeout(r, 150 * attempt));
    }
  }
}

async function uzbekSpeech(text, voice) {
  const chunks = splitSpeech(text);
  if (!chunks.length) throw new Error('o‘qiladigan matn yo‘q');
  const audio = new Array(chunks.length);
  let next = 0;
  const worker = async () => {
    while (next < chunks.length) {
      const i = next++;
      audio[i] = await chunkWithRetry(chunks[i], voice);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return Buffer.concat(audio); // bir xil bitreytdagi MP3 bo'laklarini ketma-ket ulash mumkin
}

/** Matnni MP3 ga aylantiradi */
export async function speak(text, voiceId) {
  const voice = VOICES[voiceId];
  text = speakable(text);
  if (config.ttsProvider === 'uzbek') {
    try {
      return await uzbekSpeech(text, voice);
    } catch (err) {
      noteFailure('uzbek-tts', err);
      if (!openaiVoiceReady()) throw err;
    }
  }
  return openaiSpeech(text, voice.openai);
}
