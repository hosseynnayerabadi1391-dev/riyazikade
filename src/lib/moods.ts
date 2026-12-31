export interface Mood {
  id: string;
  label: string;
  a: string;
  b: string;
  c: string;
}

export const MOODS: Mood[] = [
  { id: 'blue', label: 'آبی کلاسیک', a: '#2563eb', b: '#3b82f6', c: '#60a5fa' },
  { id: 'violet', label: 'بنفش', a: '#7c3aed', b: '#8b5cf6', c: '#a78bfa' },
  { id: 'teal', label: 'فیروزه‌ای', a: '#0d9488', b: '#14b8a6', c: '#2dd4bf' },
  { id: 'amber', label: 'کهربایی', a: '#d97706', b: '#f59e0b', c: '#fbbf24' },
  { id: 'rose', label: 'صورتی', a: '#e11d48', b: '#f43f5e', c: '#fb7185' },
];

export function getMood(id: string): Mood {
  return MOODS.find((m) => m.id === id) ?? MOODS[0];
}
