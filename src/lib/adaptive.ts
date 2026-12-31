import type { Concept, Question } from '../data/types';
import { LEVEL_ORDER } from '../data/types';
import type { AppState } from './store';
import { conceptMastery, getQuestionStat, hasSeenQuestion } from './store';
import { localAnswer } from './localTutor';

export function pickQuestions(concept: Concept, state: AppState, count = 5): Question[] {
  const scored = concept.questions.map((q, idx) => {
    const stat = getQuestionStat(state, concept.id, q.id);
    let score = 0;
    if (!stat) score = 50;
    else if (!stat.lastCorrect) score = 90;
    else score = 10;
    score += (4 - LEVEL_ORDER.indexOf(q.level)) * 5;
    return { q, score, idx };
  });
  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  const picked = scored.slice(0, count).map((s) => s.q);
  picked.sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level));
  return picked;
}

export interface ConceptRecommendation {
  concept: Concept;
  mastery: number;
  status: 'شروع‌نشده' | 'نیاز به تمرین' | 'در حال پیشرفت' | 'تسلط خوب';
}

export function recommendConcepts(concepts: Concept[], state: AppState, limit = 3): ConceptRecommendation[] {
  const list: ConceptRecommendation[] = concepts.map((concept) => {
    const mastery = conceptMastery(state, concept.id);
    const stat = state.conceptStats[concept.id];
    let status: ConceptRecommendation['status'];
    if (!stat || stat.seen === 0) status = 'شروع‌نشده';
    else if (mastery < 40) status = 'نیاز به تمرین';
    else if (mastery < 75) status = 'در حال پیشرفت';
    else status = 'تسلط خوب';
    return { concept, mastery, status };
  });
  list.sort((a, b) => {
    const aStarted = state.conceptStats[a.concept.id]?.seen ?? 0;
    const bStarted = state.conceptStats[b.concept.id]?.seen ?? 0;
    if (aStarted > 0 && bStarted === 0) return -1;
    if (aStarted === 0 && bStarted > 0) return 1;
    return a.mastery - b.mastery;
  });
  return list.slice(0, limit);
}

export function weakConcepts(concepts: Concept[], state: AppState, limit = 3): Concept[] {
  return concepts
    .filter((c) => (state.conceptStats[c.id]?.seen ?? 0) > 0)
    .sort((a, b) => conceptMastery(state, a.id) - conceptMastery(state, b.id))
    .slice(0, limit);
}

export function wrongTags(state: AppState, concepts: Concept[]): Array<{ concept: Concept; question: Question; attempts: number }> {
  const out: Array<{ concept: Concept; question: Question; attempts: number }> = [];
  for (const concept of concepts) {
    for (const q of concept.questions) {
      const stat = getQuestionStat(state, concept.id, q.id);
      if (stat && !stat.lastCorrect) out.push({ concept, question: q, attempts: stat.attempts });
    }
  }
  return out;
}

export interface PlanTask {
  title: string;
  description: string;
  to: string;
  icon: string;
  minutes: number;
}

export function buildStudyPlan(state: AppState, concepts: Concept[]): PlanTask[] {
  const tasks: PlanTask[] = [];
  const recs = recommendConcepts(concepts, state, 3);
  const first = recs[0]?.concept ?? concepts[0];
  const started = (first && (state.conceptStats[first.id]?.seen ?? 0) > 0) || !recs[0];
  const target = started ? first : concepts[0];
  tasks.push({
    title: started ? `مرور مفهوم ${target.title}` : `شروع از مفهوم ${target.title}`,
    description: started
      ? 'درسنامه را سریع مرور کن و سپس تمرین‌های سطح بعدی را حل کن.'
      : 'با درسنامه و آزمایشگاه تعاملی شروع کن تا مفهوم را از پایه بفهمی.',
    to: `/concept/${target.id}`,
    icon: '📘',
    minutes: 15,
  });

  const wrong = wrongTags(state, concepts);
  if (wrong.length) {
    const w = wrong[0];
    tasks.push({
      title: `تصحیح اشتباه در ${w.concept.title}`,
      description: 'سؤالی که اخیراً اشتباه پاسخ دادی را دوباره حل کن و توضیح آن را بخوان.',
      to: `/practice/${w.concept.id}`,
      icon: '🎯',
      minutes: 10,
    });
  } else {
    const second = recs[1]?.concept ?? concepts[1] ?? concepts[0];
    tasks.push({
      title: `تمرین تطبیقی ${second.title}`,
      description: '۵ سؤال متنوع از سطح کتاب درسی تا سمپاد را حل کن.',
      to: `/practice/${second.id}`,
      icon: '✏️',
      minutes: 12,
    });
  }

  tasks.push({
    title: 'کاوش در آزمایشگاه تعاملی',
    description: 'یک آزمایشگاه را باز کن، پارامترها را تغییر بده و نتیجه را در ذهن بساز.',
    to: '/labs',
    icon: '🔬',
    minutes: 8,
  });

  tasks.push({
    title: 'آزمونک ۱۰ سؤالی',
    description: 'با یک آزمونک زمان‌دار، تسلط خودت را بسنج و کارنامه ببین.',
    to: '/exam',
    icon: '📝',
    minutes: 15,
  });

  return tasks;
}

export function answerTutor(question: string, name = ''): { reply: string; conceptId?: string } {
  const res = localAnswer(question, name);
  return { reply: res.reply, conceptId: res.conceptId };
}

export function isAnswered(state: AppState, conceptId: string, questionId: string): boolean {
  return hasSeenQuestion(state, conceptId, questionId);
}
