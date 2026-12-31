import type { Chapter, Concept, Question } from './types';
import { chaptersA } from './partA';
import { chaptersB } from './partB';
import { EXTRA_QUESTIONS } from './extraQuestions';
import { EXTRA_CONCEPTS, EXTRA_TIPS } from './extraContent';
export { FORMULAS } from './formulas';
export type { FormulaItem } from './formulas';

const EXTRA_LABS: Record<string, string[]> = {
  'sets-probability': ['probability'],
  inequalities: ['inequality'],
  identities: ['algebra'],
  roots: ['roots'],
};

const RAW_CHAPTERS: Chapter[] = [...chaptersA, ...chaptersB];

export const CHAPTERS: Chapter[] = RAW_CHAPTERS.map((ch) => {
  const concepts = [...ch.concepts, ...(EXTRA_CONCEPTS[ch.id] ?? [])];
  return {
    ...ch,
    concepts: concepts.map((concept) => {
      const labs = [...(concept.lab ? [concept.lab] : []), ...(EXTRA_LABS[concept.id] ?? [])];
      return {
        ...concept,
        questions: [...concept.questions, ...(EXTRA_QUESTIONS[concept.id] ?? [])],
        tips: [...(concept.tips ?? []), ...(EXTRA_TIPS[concept.id] ?? [])],
        labs,
      };
    }),
  };
});

export const ALL_CONCEPTS: Concept[] = CHAPTERS.flatMap((c) => c.concepts);

export function getChapter(id: number): Chapter | undefined {
  return CHAPTERS.find((c) => c.id === id);
}

export function getConcept(id: string): Concept | undefined {
  return ALL_CONCEPTS.find((c) => c.id === id);
}

export function getChapterOfConcept(conceptId: string): Chapter | undefined {
  return CHAPTERS.find((c) => c.concepts.some((k) => k.id === conceptId));
}

export function getQuestion(conceptId: string, questionId: string): Question | undefined {
  return getConcept(conceptId)?.questions.find((q) => q.id === questionId);
}

export const SPECIAL_CONCEPTS = ALL_CONCEPTS.filter((c) => c.special);

export interface LabInfo {
  key: string;
  conceptId: string;
  title: string;
  description: string;
  icon: string;
}

export const LABS: LabInfo[] = [
  {
    key: 'sets',
    conceptId: 'sets-probability',
    title: 'آزمایشگاه مجموعه‌ها و احتمال',
    description: 'با جابه‌جایی تعداد اعضای مجموعه‌ها، نمودار ون و احتمال‌ها را زنده ببین.',
    icon: '🎲',
  },
  {
    key: 'probability',
    conceptId: 'sets-probability',
    title: 'آزمایشگاه تاس و احتمال تجربی',
    description: 'تاس را پرتاب کن، حالت‌ها را بشمار و بسامد مشاهده‌شده را با احتمال نظری مقایسه کن.',
    icon: '🎯',
  },
  {
    key: 'absolute',
    conceptId: 'absolute-value',
    title: 'آزمایشگاه قدر مطلق',
    description: 'فاصله نقطه‌ها روی محور اعداد و قدر مطلق آن‌ها را کاوش کن.',
    icon: '📏',
  },
  {
    key: 'similarity',
    conceptId: 'similarity',
    title: 'آزمایشگاه تشابه',
    description: 'با تغییر نسبت تشابه، تغییر ضلع‌های متناظر مثلث‌ها را ببین.',
    icon: '🔺',
  },
  {
    key: 'roots',
    conceptId: 'roots',
    title: 'آزمایشگاه توان و ریشه',
    description: 'با تغییر عدد، مربع و ریشه آن را ببین و رابطه آن‌ها را کشف کن.',
    icon: '√',
  },
  {
    key: 'algebra',
    conceptId: 'identities',
    title: 'آزمایشگاه اتحاد مربع مجموع',
    description: 'مربع بزرگ را به چهار قسمت تقسیم کن و اتحاد $(a+b)^2$ را با چشم ببین.',
    icon: '🧮',
  },
  {
    key: 'line',
    conceptId: 'line-equation',
    title: 'آزمایشگاه معادله خط',
    description: 'شیب و عرض از مبدأ را تغییر بده و خط را زنده روی صفحه حرکت بده.',
    icon: '📈',
  },
  {
    key: 'system',
    conceptId: 'linear-systems',
    title: 'آزمایشگاه دستگاه معادله‌ها',
    description: 'دو خط را جابه‌جا کن و نقطه تقاطع یا موازی‌بودن آن‌ها را ببین.',
    icon: '⚖️',
  },
  {
    key: 'inequality',
    conceptId: 'inequalities',
    title: 'آزمایشگاه نامعادله‌ها',
    description: 'ضرایب نامعادله را تغییر بده و مجموعه جواب را روی محور اعداد ببین.',
    icon: '↔️',
  },
  {
    key: 'solids',
    conceptId: 'pyramid-cone',
    title: 'آزمایشگاه سه‌بعدی حجم‌ها',
    description: 'مخروط، هرم و کره را در فضای سه‌بعدی بچرخان، اندازه‌ها را تغییر بده و حتی در واقعیت افزوده ببین.',
    icon: '🧊',
  },
];

export function getLab(key: string): LabInfo | undefined {
  return LABS.find((l) => l.key === key);
}
