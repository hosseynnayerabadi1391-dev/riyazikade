import { ALL_CONCEPTS, getConcept } from '../data';
import type { Concept } from '../data/types';
import { solveLocally } from './mathEngine';

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\u200e\u200f]/g, '')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function trimText(text: string, max = 420): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastStop = Math.max(cut.lastIndexOf('.'), cut.lastIndexOf('؛'), cut.lastIndexOf('،'));
  return (lastStop > max * 0.5 ? cut.slice(0, lastStop + 1) : cut.trim()) + ' …';
}

const STOP_WORDS = new Set([
  'است', 'هست', 'چیست', 'چیه', 'را', 'به', 'از', 'در', 'با', 'که', 'این', 'آن', 'برای', 'چه', 'چطور', 'چگونه', 'توضیح', 'بده', 'کن',
  'کنم', 'کنید', 'حل', 'حساب', 'حاصل', 'مثال', 'بزن', 'می', 'شود', 'شده', 'یک', 'و', 'یا', 'اما', 'اگر', 'هم', 'تا', 'روی', 'من', 'میخواهم',
  'میخوام', 'لطفا', 'باره', 'مورد', 'درباره', 'چند', 'بود', 'باشد', 'کن', 'کنی', 'کردن', 'ساده', 'بگو', 'بگویید', 'دارد', 'داریم',
]);

function tokens(s: string): string[] {
  return normalize(s)
    .split(' ')
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function scoreConcept(concept: Concept, qNorm: string, qTokens: string[]): number {
  let score = 0;
  const titleNorm = normalize(concept.title);
  if (titleNorm && qNorm.includes(titleNorm)) score += 12;
  const titleTokens = tokens(concept.title);
  for (const t of titleTokens) {
    if (t.length >= 3 && qNorm.includes(t)) score += 5;
  }
  const taglineTokens = tokens(concept.tagline);
  for (const t of taglineTokens) {
    if (t.length >= 4 && qNorm.includes(t)) score += 2;
  }
  for (const sec of concept.theory) {
    const st = tokens(sec.title);
    for (const t of st) {
      if (t.length >= 4 && qNorm.includes(t)) score += 2;
    }
  }
  for (const tip of concept.tips ?? []) {
    const tt = tokens(tip);
    for (const t of tt) {
      if (t.length >= 5 && qNorm.includes(t)) score += 1;
    }
  }
  for (const obj of concept.objectives) {
    const ot = tokens(obj);
    for (const t of ot) {
      if (t.length >= 5 && qNorm.includes(t)) score += 1;
    }
  }
  for (const qt of qTokens) {
    if (titleTokens.includes(qt)) score += 2;
  }
  return score;
}

export function bestConcept(question: string): { concept: Concept; score: number } | null {
  const qNorm = normalize(question);
  if (!qNorm) return null;
  const qTokens = tokens(question);
  let best: { concept: Concept; score: number } | null = null;
  for (const concept of ALL_CONCEPTS) {
    const score = scoreConcept(concept, qNorm, qTokens);
    if (!best || score > best.score) best = { concept, score };
  }
  if (!best || best.score < 4) return null;
  return best;
}

export function explainConcept(concept: Concept, opts: { compact?: boolean } = {}): string {
  const parts: string[] = [];
  parts.push(`## ${concept.title}`);
  parts.push(`_${concept.tagline}_`);
  const theory = concept.theory.slice(0, opts.compact ? 1 : 2);
  if (theory.length) {
    parts.push('');
    parts.push('### درسنامه کوتاه');
    for (const sec of theory) {
      parts.push(`**${sec.title}:** ${trimText(sec.body, opts.compact ? 300 : 430)}`);
      if (sec.formula) parts.push(`$$${sec.formula}$$`);
    }
  }
  const formulas = concept.theory.filter((s) => s.formula).slice(0, 3);
  if (formulas.length > 1) {
    parts.push('');
    parts.push('### فرمول‌های کلیدی');
    for (const f of formulas) {
      parts.push(`- **${f.title}:** $${f.formula}$`);
    }
  }
  const example = concept.examples[0];
  if (example) {
    parts.push('');
    parts.push('### مثال حل‌شده');
    parts.push(`**صورت:** ${example.problem}`);
    example.steps.slice(0, 4).forEach((s, i) => parts.push(`${i + 1}. ${s}`));
  }
  const tips = (concept.tips ?? []).slice(0, 3);
  if (tips.length) {
    parts.push('');
    parts.push('### نکته آزمونی');
    tips.forEach((t) => parts.push(`- ${t}`));
  }
  parts.push('');
  parts.push(`> این پاسخ از موتور آفلاین ریاضی‌کده ساخته شد. درسنامه کامل، مثال‌های بیشتر و آزمایشگاه تعاملی «${concept.title}» در صفحه همین مفهوم در دسترس است.`);
  return parts.join('\n');
}

const GREETING_RE = /^(سلام|درود|های|hi|hello|سلام علیکم|صبح بخیر|شب بخیر)/i;
const HELP_RE = /(چه کار|چیکار|چی کار|راهنما|کمک|چطور کار|قابلیت|امکانات)/;

function helpReply(name: string): string {
  return [
    `سلام ${name || 'دانش‌آموز عزیز'}! 👋`,
    '',
    'من مربی آفلاین ریاضی‌کده هستم. حتی بدون اینترنت می‌توانم:',
    '',
    '- **مسئله‌ها را گام‌به‌گام حل کنم:** معادله خطی، نامعادله، دستگاه دو معادله، ساده‌سازی و جمع رادیکال‌ها، اتحادها و تجزیه، عبارت‌های عددی و فرمول‌های هندسه کتاب نهم (حجم هرم، مخروط و کره، مساحت کره، فیثاغورث و…).',
    '- **مفهوم‌ها را توضیح دهم:** هر یک از ۱۶ مفهوم ریاضی نهم را با تعریف، فرمول، مثال حل‌شده و نکته آزمونی مرور کنم.',
    '',
    'مثلاً بنویس: «معادله ۲x + ۳ = ۱۱ را حل کن» یا «قدر مطلق را توضیح بده».',
  ].join('\n');
}

export interface LocalAnswer {
  reply: string;
  conceptId?: string;
  kind: 'math' | 'concept' | 'help' | 'unknown';
}

export function localAnswer(question: string, name = ''): LocalAnswer {
  const q = (question || '').trim();
  if (!q) {
    return { reply: 'سؤالت را بنویس تا راهنمایی‌ات کنم؛ مثلاً بپرس «معادله ۲x + ۳ = ۱۱ را حل کن» یا «قدر مطلق را توضیح بده».', kind: 'unknown' };
  }
  if (GREETING_RE.test(q) && q.length < 30) {
    return {
      reply: `سلام ${name || 'دانش‌آموز عزیز'}! 👋\n\nچه مفهومی را تمرین کنیم؟ می‌توانی یک مسئله بفرستی تا گام‌به‌گام حلش کنم، یا نام یک مبحث را بپرس تا توضیحش بدهم.`,
      kind: 'help',
    };
  }
  if (HELP_RE.test(q) && q.length < 60) {
    return { reply: helpReply(name), kind: 'help' };
  }
  const solved = solveLocally(q, 'full');
  if (solved) {
    return { reply: solved.markdown, conceptId: solved.conceptId, kind: 'math' };
  }
  const best = bestConcept(q);
  if (best) {
    return { reply: explainConcept(best.concept), conceptId: best.concept.id, kind: 'concept' };
  }
  if (/(سمپاد|تیزهوشان|آزمون|امتحان|نکته)/.test(q)) {
    return {
      reply: [
        '## نکته‌های طلایی برای آزمون سمپاد و امتحان',
        '',
        '- **قدر مطلق:** قدر مطلق یعنی فاصله از صفر؛ قدر مطلق عدد مثبت برابر خودش، صفر برابر صفر و عدد منفی برابر قرینه آن است. برای عبارت‌های داخل قدر مطلق اول علامت آن را مشخص کن (گاهی با مقدار تقریبی مثل $\\sqrt{2} \\approx 1.41$).',
        '- **رادیکال‌ها:** بزرگ‌ترین مربع کامل را جدا کن؛ $\\sqrt{72} = 6\\sqrt{2}$ و یادت باشد $\\sqrt{a^2} = |a|$.',
        '- **اتحادها:** $(a+b)^2$، $(a-b)^2$، $a^2-b^2=(a-b)(a+b)$ و $(x+a)(x+b)=x^2+(a+b)x+ab$ را حفظ باش؛ در محاسبه‌های ذهنی مثل $99^2$ معجزه می‌کنند.',
        '- **معادله خط:** شیب $m = \\dfrac{y_2-y_1}{x_2-x_1}$ و دو خط موازی شیب برابر دارند؛ عرض از مبدأ $b$ محل برخورد خط با محور $y$هاست.',
        '- **دستگاه معادله‌ها:** روش حذفی سریع‌تر است؛ اگر دو خط شیب برابر و عرض از مبدأ متفاوت داشته باشند، دستگاه جواب ندارد.',
        '- **نامعادله‌ها:** با ضرب یا تقسیم در عدد منفی، جهت علامت را عوض کن و مجموعه جواب را با نماد $\\{x \\in \\mathbb{R} \\mid \\cdots\\}$ بنویس.',
        '- **تشابه:** در شکل‌های متشابه زاویه‌های متناظر برابرند و نسبت همه ضلع‌های متناظر برابر نسبت تشابه $k$ است.',
        '- **حجم‌ها:** مخروط و هرم یک‌سومِ استوانه و منشور با همان قاعده و ارتفاع‌اند؛ حجم کره $\\dfrac{4}{3}\\pi r^3$ و مساحت سطحش $4\\pi r^2$.',
        '- **زمان و دقت:** سؤال‌های ساده را اول بزن، جواب‌ها را در برگه بنویس و در پایان یک بار دیگر علامت‌ها را کنترل کن.',
        '',
        '> این نکته‌ها از موتور آفلاین ریاضی‌کده است؛ برای توضیح هر مبحث، نام آن را بپرس (مثلاً «قدر مطلق را توضیح بده»).',
      ].join('\n'),
      kind: 'concept',
    };
  }
  const fallbackConcept = getConcept('absolute-value');
  const hint = fallbackConcept ? `\n\nاگر منظور تو مفهوم دیگری است، نام آن را دقیق‌تر بنویس؛ مثلاً «قدر مطلق»، «تشابه»، «اتحادها»، «معادله خط» یا «حجم مخروط».` : '';
  return {
    reply:
      'این سؤال را با موتور آفلاین نتوانستم دقیق تشخیص بدهم. می‌توانی صورت مسئله را به‌صورت یک معادله یا عبارت ریاضی بنویسی (مثلاً «معادله ۲x + ۵ = ۱۳ را حل کن» یا «حاصل ۳ × (۴ + ۲)») یا نام مبحث را بپرسی.' +
      hint,
    kind: 'unknown',
  };
}
