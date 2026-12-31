import type { Question } from '../data/types';

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function normalizeDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/[٫,]/g, '.')
    .replace(/\s+/g, '')
    .trim();
}

export function checkAnswer(q: Question, value: string): boolean {
  if (q.type === 'choice') return value === q.answer;
  const expected = q.answer.split('|');
  const norm = normalizeDigits(value);
  const val = Number(norm);
  if (norm !== '' && !Number.isNaN(val)) {
    for (const e of expected) {
      const en = Number(normalizeDigits(e));
      if (!Number.isNaN(en) && Math.abs(en - val) < 1e-9) return true;
    }
  }
  return expected.some((e) => normalizeDigits(e) === norm);
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

export function faNumber(n: number | string): string {
  return String(n).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
}
