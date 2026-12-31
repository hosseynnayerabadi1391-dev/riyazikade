import type { LevelKey } from '../lib/store';

export interface Question {
  id: string;
  level: LevelKey;
  prompt: string;
  type: 'choice' | 'number';
  choices?: string[];
  answer: string;
  explanation: string;
  tag?: string;
}

export interface TheorySection {
  title: string;
  body: string;
  formula?: string;
}

export interface Example {
  problem: string;
  steps: string[];
}

export interface Concept {
  id: string;
  chapterId: number;
  title: string;
  tagline: string;
  special: boolean;
  icon: string;
  lab?: string;
  labs?: string[];
  tips?: string[];
  objectives: string[];
  theory: TheorySection[];
  examples: Example[];
  questions: Question[];
}

export interface Chapter {
  id: number;
  title: string;
  subtitle: string;
  color: string;
  icon: string;
  concepts: Concept[];
}

export const LEVEL_LABELS: Record<LevelKey, string> = {
  zero: 'از صفر',
  book: 'کتاب درسی',
  gifted: 'تیزهوشان',
  sampad: 'سمپاد',
};

export const LEVEL_ORDER: LevelKey[] = ['zero', 'book', 'gifted', 'sampad'];
