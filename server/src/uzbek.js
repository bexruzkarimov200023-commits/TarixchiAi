// Matnni ovozga tayyorlash: raqam, sana, rim raqami va qisqartmalarni so'z bilan yozadi
const UNITS = ['', 'bir', 'ikki', 'uch', 'to‘rt', 'besh', 'olti', 'yetti', 'sakkiz', 'to‘qqiz'];
const TENS = ['', 'o‘n', 'yigirma', 'o‘ttiz', 'qirq', 'ellik', 'oltmish', 'yetmish', 'sakson', 'to‘qson'];
const SCALES = [[1_000_000, 'million'], [1000, 'ming'], [100, 'yuz']];

export function numberToWords(n) {
  if (n === 0) return 'nol';
  const words = [];
  for (const [size, name] of SCALES) {
    const count = Math.floor(n / size);
    if (count) words.push(numberToWords(count), name);
    n %= size;
  }
  words.push(TENS[Math.floor(n / 10)], UNITS[n % 10]);
  return words.filter(Boolean).join(' ');
}

export const ordinal = (n) => {
  const w = numberToWords(n);
  return w + (/[aeiou]$/.test(w) ? 'nchi' : 'inchi');
};

const ROMAN = { I: 1, V: 5, X: 10 };
const roman = (s) => [...s].reduce((sum, c, i) => sum + (ROMAN[c] < (ROMAN[s[i + 1]] ?? 0) ? -ROMAN[c] : ROMAN[c]), 0);

export function speakable(text) {
  return text
    .replace(/mil\.\s*avv\./gi, 'miloddan avvalgi')
    .replace(/\bDTM\b/g, 'de-te-em')
    .replace(/[«»“”"*_#]/g, '')
    .replace(/\b([IVX]+)(?:\s+|-)(?=asr)/g, (_, r) => `${ordinal(roman(r))} `)
    // Hukmdor nomlari: "Kir II" -> "Kir ikkinchi" ("V. Vyatkin" kabi ism bosh harflariga tegmaydi)
    .replace(/(?<=[a-z‘’] )([IVX]{2,}|[IVX](?!\.))\b/g, (_, r) => ordinal(roman(r)))
    .replace(/\b(\d{1,9})\s*[–—-]\s*(\d{1,9})-(?=\p{L})/gu, (_, a, b) => `${ordinal(+a)}, ${ordinal(+b)} `)
    .replace(/\b(\d{1,9})-(?=\p{L})/gu, (_, n) => `${ordinal(+n)} `)
    .replace(/\b(\d{1,9})\s*%/g, (_, n) => `${numberToWords(+n)} foiz`)
    .replace(/\b\d{1,9}\b/g, (n) => numberToWords(+n))
    .replace(/\s*[–—]\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}
