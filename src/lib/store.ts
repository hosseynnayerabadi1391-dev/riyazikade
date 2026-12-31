import { useSyncExternalStore } from 'react';

export type LevelKey = 'zero' | 'book' | 'gifted' | 'sampad';

export interface QuestionStat {
  attempts: number;
  correct: number;
  lastCorrect: boolean;
}

export interface ConceptStat {
  seen: number;
  correct: number;
  mastery: number;
}

export interface ExamRecord {
  date: string;
  title: string;
  score: number;
  total: number;
  seconds: number;
}

export interface AppState {
  name: string;
  xp: number;
  streak: number;
  lastActive: string;
  todayDate: string;
  todayCount: number;
  dailyGoal: number;
  answered: Record<string, QuestionStat>;
  conceptStats: Record<string, ConceptStat>;
  badges: string[];
  visited: string[];
  examHistory: ExamRecord[];
  dailyCounts: Record<string, number>;
  mood: string;
  gameBest: { speed: number; game24: number };
  onboarded: boolean;
  todayFlags: string[];
  missionsClaimed: { date: string; ids: string[] };
  lastConcept?: { id: string; date: number };
}

export interface RewardDetail {
  xp: number;
  label: string;
  levelUp?: boolean;
  level?: number;
  levelTitle?: string;
}

const STORAGE_KEY = 'mathkade:v1';

export function todayKey(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function yesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

const defaultState = (): AppState => ({
  name: '',
  xp: 0,
  streak: 0,
  lastActive: '',
  todayDate: todayKey(),
  todayCount: 0,
  dailyGoal: 10,
  answered: {},
  conceptStats: {},
  badges: [],
  visited: [],
  examHistory: [],
  dailyCounts: {},
  mood: 'blue',
  gameBest: { speed: 0, game24: 0 },
  onboarded: false,
  todayFlags: [],
  missionsClaimed: { date: '', ids: [] },
});

function emitReward(detail: RewardDetail) {
  try {
    window.dispatchEvent(new CustomEvent<RewardDetail>('mathkade:reward', { detail }));
  } catch {
    // non-browser environment
  }
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return { ...defaultState(), ...parsed };
  } catch {
    return defaultState();
  }
}

let state: AppState = load();
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage may be unavailable (private mode); keep in memory
  }
}

function emit() {
  persist();
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export const BADGES = [
  { id: 'first-step', title: 'اولین قدم', desc: 'اولین سؤال را پاسخ دادی', icon: '🌱' },
  { id: 'ten-correct', title: 'ده‌گانه', desc: '۱۰ پاسخ درست ثبت کردی', icon: '🎯' },
  { id: 'fifty-correct', title: 'کهکشان‌دان', desc: '۵۰ پاسخ درست ثبت کردی', icon: '🌟' },
  { id: 'streak-3', title: 'آتشین', desc: '۳ روز پیوسته فعال بودی', icon: '🔥' },
  { id: 'lab-explorer', title: 'کاوشگر', desc: 'از یک آزمایشگاه تعاملی بازدید کردی', icon: '🔬' },
  { id: 'exam-taker', title: 'آزمون‌ده', desc: 'اولین آزمون را دادی', icon: '📝' },
  { id: 'mastery-50', title: 'نیمه‌حرفه‌ای', desc: 'میانگین تسلط بالای ۵۰٪', icon: '⚡' },
  { id: 'mastery-80', title: 'استاد', desc: 'میانگین تسلط بالای ۸۰٪', icon: '👑' },
  { id: 'lab-master', title: 'استاد آزمایشگاه', desc: 'از هر ۱۰ آزمایشگاه تعاملی بازدید کردی', icon: '🧪' },
  { id: 'daily-3', title: 'چالش‌گر', desc: 'چالش روزانه را کامل کردی', icon: '📅' },
  { id: 'formula-fan', title: 'فرمول‌دان', desc: 'فرمول‌نامه را باز کردی', icon: '∑' },
  { id: 'presenter', title: 'ارائه‌دهنده', desc: 'حالت ارائه را اجرا کردی', icon: '🎤' },
  { id: 'ai-friend', title: 'هم‌صحبت هوشمند', desc: 'با مربی هوش مصنوعی گفتگو کردی', icon: '💬' },
  { id: 'solver', title: 'حل‌کننده هوشمند', desc: 'از حل‌کننده هوش مصنوعی کمک گرفتی', icon: '🧠' },
  { id: 'quiz-maker', title: 'آزمون‌ساز هوشمند', desc: 'با هوش مصنوعی آزمون ساختی', icon: '🧩' },
  { id: 'artist', title: 'هنرمند ریاضی', desc: 'با هوش مصنوعی تصویر ریاضی ساختی', icon: '🎨' },
  { id: 'whiteboard', title: 'تخته هوشمند', desc: 'روی تخته هوشمند نوشتی یا رسم کردی', icon: '🖊️' },
  { id: 'gamer', title: 'بازی‌باز', desc: 'در بازی‌های ریاضی شرکت کردی', icon: '🎮' },
  { id: 'speedster', title: 'برق‌ریاضی', desc: 'در چالش سرعت ۱۵ پاسخ درست زدی', icon: '⚡' },
  { id: 'master24', title: 'استاد ۲۴', desc: 'یک معمای ۲۴ را حل کردی', icon: '🃏' },
  { id: 'geometer', title: 'کاوشگر هندسه', desc: 'در کاوشگر هندسه تعاملی کاوش کردی', icon: '📐' },
  { id: 'stargazer', title: 'کهکشان‌گرد', desc: 'در کهکشان دانش قدم زدی', icon: '🌌' },
  { id: 'function-explorer', title: 'کاوشگر معادله خط', desc: 'نمودار توابع را در کاوشگر معادله خط تغییر دادی', icon: '📈' },
  { id: 'mission-first', title: 'مأموریت‌شناس', desc: 'اولین مأموریت روزانه را کامل کردی', icon: '🎯' },
];

export const LEVELS = [
  { min: 0, title: 'تازه‌کار' },
  { min: 200, title: 'کاوشگر' },
  { min: 500, title: 'حل‌کننده' },
  { min: 1000, title: 'استدلال‌گر' },
  { min: 2000, title: 'سمپادی' },
];

export function levelInfo(xp: number) {
  let idx = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].min) idx = i;
  }
  const current = LEVELS[idx];
  const next = LEVELS[idx + 1];
  const progress = next ? Math.round(((xp - current.min) / (next.min - current.min)) * 100) : 100;
  return { level: idx + 1, title: current.title, next: next ? next.min : null, progress: Math.max(0, Math.min(100, progress)) };
}

function totalCorrect(s: AppState): number {
  return Object.values(s.answered).reduce((acc, q) => acc + q.correct, 0);
}

function avgMastery(s: AppState): number {
  const vals = Object.values(s.conceptStats).filter((c) => c.seen > 0);
  if (!vals.length) return 0;
  return Math.round(vals.reduce((a, c) => a + c.mastery, 0) / vals.length);
}

function computeBadges(s: AppState): string[] {
  const earned = new Set(s.badges);
  const correct = totalCorrect(s);
  if (Object.keys(s.answered).length >= 1) earned.add('first-step');
  if (correct >= 10) earned.add('ten-correct');
  if (correct >= 50) earned.add('fifty-correct');
  if (s.streak >= 3) earned.add('streak-3');
  const labCount = s.visited.filter((v) => v.startsWith('lab:')).length;
  if (labCount >= 1) earned.add('lab-explorer');
  if (labCount >= 10) earned.add('lab-master');
  if (s.visited.some((v) => v.startsWith('daily:'))) earned.add('daily-3');
  if (s.visited.includes('formulas')) earned.add('formula-fan');
  if (s.visited.includes('present')) earned.add('presenter');
  if (s.visited.includes('ai-chat')) earned.add('ai-friend');
  if (s.visited.includes('solver')) earned.add('solver');
  if (s.visited.includes('quizgen')) earned.add('quiz-maker');
  if (s.visited.includes('art')) earned.add('artist');
  if (s.visited.includes('board')) earned.add('whiteboard');
  if (s.visited.includes('games')) earned.add('gamer');
  if (s.visited.includes('explore')) earned.add('geometer');
  if (s.visited.includes('galaxy')) earned.add('stargazer');
  if (s.visited.includes('functions')) earned.add('function-explorer');
  if ((s.missionsClaimed?.ids?.length ?? 0) >= 1) earned.add('mission-first');
  if ((s.gameBest?.speed ?? 0) >= 15) earned.add('speedster');
  if ((s.gameBest?.game24 ?? 0) >= 1) earned.add('master24');
  if (s.examHistory.length >= 1) earned.add('exam-taker');
  if (avgMastery(s) >= 50) earned.add('mastery-50');
  if (avgMastery(s) >= 80) earned.add('mastery-80');
  return Array.from(earned);
}

function touchDay(s: AppState): AppState {
  const today = todayKey();
  if (s.todayDate === today) return s;
  const next: AppState = { ...s, todayDate: today, todayCount: 0, todayFlags: [] };
  if (s.lastActive !== today) {
    next.streak = s.lastActive === yesterdayKey() ? s.streak + 1 : 1;
  }
  return next;
}

export function recordAnswer(conceptId: string, questionId: string, correct: boolean, level: LevelKey) {
  let next: AppState = touchDay({ ...state });
  const beforeLevel = levelInfo(state.xp).level;
  const key = `${conceptId}:${questionId}`;
  const prevQ = next.answered[key] ?? { attempts: 0, correct: 0, lastCorrect: false };
  const gain = correct ? (level === 'sampad' ? 22 : level === 'gifted' ? 18 : 12) : 3;
  next.xp = next.xp + gain;
  next.todayCount = next.todayCount + 1;
  next.lastActive = todayKey();
  next.dailyCounts = { ...next.dailyCounts, [todayKey()]: (next.dailyCounts[todayKey()] ?? 0) + 1 };
  next.answered = {
    ...next.answered,
    [key]: {
      attempts: prevQ.attempts + 1,
      correct: prevQ.correct + (correct ? 1 : 0),
      lastCorrect: correct,
    },
  };
  const prevC = next.conceptStats[conceptId] ?? { seen: 0, correct: 0, mastery: 0 };
  const delta = correct ? (level === 'sampad' ? 16 : level === 'gifted' ? 14 : 11) : -6;
  const mastery = Math.max(0, Math.min(100, prevC.mastery + delta));
  next.conceptStats = {
    ...next.conceptStats,
    [conceptId]: { seen: prevC.seen + 1, correct: prevC.correct + (correct ? 1 : 0), mastery },
  };
  next.badges = computeBadges(next);
  state = next;
  emit();
  const afterLi = levelInfo(next.xp);
  emitReward({
    xp: gain,
    label: correct ? 'پاسخ درست' : 'تلاش خوب',
    levelUp: afterLi.level > beforeLevel,
    level: afterLi.level,
    levelTitle: afterLi.title,
  });
  return gain;
}

export function markVisited(key: string) {
  if (state.visited.includes(key)) return;
  const next = { ...state, visited: [...state.visited, key] };
  next.badges = computeBadges(next);
  state = next;
  emit();
}

export function addExam(record: ExamRecord) {
  let next = touchDay({ ...state });
  const beforeLevel = levelInfo(state.xp).level;
  next.lastActive = todayKey();
  next.examHistory = [record, ...next.examHistory].slice(0, 20);
  const gain = Math.round((record.score / Math.max(1, record.total)) * 40) + 10;
  next.xp = next.xp + gain;
  next.dailyCounts = { ...next.dailyCounts, [todayKey()]: (next.dailyCounts[todayKey()] ?? 0) + record.total };
  next.badges = computeBadges(next);
  state = next;
  emit();
  const afterLi = levelInfo(next.xp);
  emitReward({
    xp: gain,
    label: record.title || 'آزمون',
    levelUp: afterLi.level > beforeLevel,
    level: afterLi.level,
    levelTitle: afterLi.title,
  });
}

export function awardXp(amount: number, label: string) {
  let next: AppState = touchDay({ ...state });
  const beforeLevel = levelInfo(state.xp).level;
  next.lastActive = todayKey();
  next.xp = next.xp + Math.max(0, Math.round(amount));
  next.badges = computeBadges(next);
  state = next;
  emit();
  const afterLi = levelInfo(next.xp);
  emitReward({
    xp: Math.round(amount),
    label,
    levelUp: afterLi.level > beforeLevel,
    level: afterLi.level,
    levelTitle: afterLi.title,
  });
}

export function markToday(flag: string) {
  const next = touchDay({ ...state });
  if (next.todayFlags.includes(flag)) return;
  state = { ...next, todayFlags: [...next.todayFlags, flag], lastActive: todayKey() };
  emit();
}

export function setLastConcept(id: string) {
  if (state.lastConcept?.id === id) return;
  state = { ...state, lastConcept: { id, date: Date.now() } };
  emit();
}

export interface MissionDef {
  id: string;
  title: string;
  desc: string;
  icon: string;
  xp: number;
  target: number;
  to: string;
  progress: (s: AppState) => number;
}

const flagCount = (s: AppState, flags: string[]) => flags.filter((f) => (s.todayFlags ?? []).includes(f)).length;

export const MISSIONS: MissionDef[] = [
  {
    id: 'practice',
    title: 'سه سؤال پاسخ بده',
    desc: 'در تمرین، آزمون، آزمون‌ساز هوشمند یا چالش روزانه',
    icon: '✏️',
    xp: 20,
    target: 3,
    to: '/daily',
    progress: (s) => Math.min(3, s.todayCount),
  },
  {
    id: 'lesson',
    title: 'یک مفهوم را مطالعه کن',
    desc: 'درسنامه یک مفهوم را باز کن و یاد بگیر',
    icon: '📘',
    xp: 20,
    target: 1,
    to: '/galaxy',
    progress: (s) => Math.min(1, flagCount(s, ['lesson'])),
  },
  {
    id: 'lab',
    title: 'یک آزمایشگاه یا کاوشگر را امتحان کن',
    desc: 'آزمایشگاه تعاملی، کاوشگر هندسه یا کاوشگر معادله خط',
    icon: '🔬',
    xp: 15,
    target: 1,
    to: '/labs',
    progress: (s) => Math.min(1, flagCount(s, ['lab', 'explore', 'functions'])),
  },
  {
    id: 'ai',
    title: 'از هوش مصنوعی کمک بگیر',
    desc: 'یک گفتگو با مربی هوشمند یا حل مسئله با حل‌کننده',
    icon: '🤖',
    xp: 15,
    target: 1,
    to: '/ai',
    progress: (s) => Math.min(1, flagCount(s, ['ai', 'solver'])),
  },
  {
    id: 'game',
    title: 'یک بازی ریاضی بزن',
    desc: 'چالش سرعت یا معمای ۲۴',
    icon: '🎮',
    xp: 15,
    target: 1,
    to: '/games',
    progress: (s) => Math.min(1, flagCount(s, ['game'])),
  },
];

export function isMissionClaimed(s: AppState, id: string): boolean {
  return s.missionsClaimed?.date === todayKey() && (s.missionsClaimed?.ids ?? []).includes(id);
}

export function claimMission(id: string): boolean {
  const def = MISSIONS.find((m) => m.id === id);
  if (!def) return false;
  const next = touchDay({ ...state });
  const claimedIds = next.missionsClaimed?.date === todayKey() ? next.missionsClaimed.ids : [];
  if (claimedIds.includes(id)) return false;
  if (def.progress(next) < def.target) return false;
  state = { ...next, missionsClaimed: { date: todayKey(), ids: [...claimedIds, id] }, lastActive: todayKey() };
  emit();
  awardXp(def.xp, `مأموریت: ${def.title}`);
  return true;
}

export function recordGame(game: 'speed' | 'game24', score: number) {
  const prevBest = state.gameBest ?? { speed: 0, game24: 0 };
  const best = Math.max(prevBest[game] ?? 0, score);
  const next: AppState = { ...state, gameBest: { ...prevBest, [game]: best } };
  next.badges = computeBadges(next);
  state = next;
  emit();
}

export function setMood(mood: string) {
  state = { ...state, mood };
  emit();
}

export function setOnboarded(value: boolean) {
  state = { ...state, onboarded: value };
  emit();
}

export function setName(name: string) {
  state = { ...state, name };
  emit();
}

export function setDailyGoal(goal: number) {
  state = { ...state, dailyGoal: Math.max(1, goal) };
  emit();
}

export function resetProgress() {
  state = { ...defaultState(), name: state.name, mood: state.mood, onboarded: true };
  emit();
}

export function overallStats(s: AppState) {
  return {
    correct: totalCorrect(s),
    answered: Object.keys(s.answered).length,
    mastery: avgMastery(s),
  };
}

export function conceptMastery(s: AppState, conceptId: string): number {
  return s.conceptStats[conceptId]?.mastery ?? 0;
}

export function hasSeenQuestion(s: AppState, conceptId: string, questionId: string): boolean {
  return Boolean(s.answered[`${conceptId}:${questionId}`]);
}

export function getQuestionStat(s: AppState, conceptId: string, questionId: string): QuestionStat | undefined {
  return s.answered[`${conceptId}:${questionId}`];
}
