import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CHAPTERS, SPECIAL_CONCEPTS } from '../data';
import type { Concept, Question } from '../data/types';
import { checkAnswer, faNumber } from '../lib/grade';
import { MathText } from '../lib/math';
import { markToday, markVisited, recordAnswer, todayKey, useAppState } from '../lib/store';
import { Confetti } from '../components/Confetti';
import { Icon } from '../components/Icon';
import { LevelChip, PageHeader } from '../components/ui';

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface DailyItem {
  concept: Concept;
  question: Question;
}

function buildDaily(dateKey: string): DailyItem[] {
  const rng = mulberry32(hashString(dateKey));
  const pool = [...SPECIAL_CONCEPTS].sort(() => rng() - 0.5).slice(0, 3);
  const items: DailyItem[] = [];
  for (const concept of pool) {
    const candidates = concept.questions.filter((q) => q.level !== 'zero');
    if (!candidates.length) continue;
    const q = candidates[Math.floor(rng() * candidates.length)];
    items.push({ concept, question: q });
  }
  return items;
}

function todayFa(): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  } catch {
    return '';
  }
}

export default function DailyPage() {
  const state = useAppState();
  const dateKey = todayKey();
  const items = useMemo(() => buildDaily(dateKey), [dateKey]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState('');
  const [feedback, setFeedback] = useState<null | { correct: boolean; xp: number }>(null);
  const [results, setResults] = useState<Array<{ correct: boolean }>>([]);
  const [finished, setFinished] = useState(false);
  const alreadyDone = state.visited.includes(`daily:${dateKey}`);

  const item = items[index];
  const total = items.length;

  function submit() {
    if (!item || feedback) return;
    if (selected === '' || (item.question.type === 'number' && !selected.trim())) return;
    const correct = checkAnswer(item.question, selected);
    const xp = recordAnswer(item.concept.id, item.question.id, correct, item.question.level);
    setFeedback({ correct, xp });
    setResults((prev) => [...prev, { correct }]);
  }

  function next() {
    setFeedback(null);
    setSelected('');
    if (index + 1 >= total) {
      markVisited(`daily:${dateKey}`);
      markToday('daily');
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
    }
  }

  function restart() {
    setIndex(0);
    setSelected('');
    setFeedback(null);
    setResults([]);
    setFinished(false);
  }

  if (finished) {
    const correctCount = results.filter((r) => r.correct).length;
    return (
      <div className="page">
        <Confetti />
        <div className="result-card">
          <div className="result-emoji">🎉</div>
          <h1>چالش امروز کامل شد!</h1>
          <p>
            {faNumber(correctCount)} پاسخ درست از {faNumber(total)} سؤال. فردا چالش تازه‌ای با سؤال‌های جدید منتظرت است.
          </p>
          <div className="result-meta">
            <div className="readout">
              <span className="readout-label">پاسخ درست</span>
              <span className="readout-value">{faNumber(correctCount)}</span>
            </div>
            <div className="readout">
              <span className="readout-label">روز پیوسته</span>
              <span className="readout-value">{faNumber(state.streak)}</span>
            </div>
            <div className="readout">
              <span className="readout-label">XP کل</span>
              <span className="readout-value">{faNumber(state.xp)}</span>
            </div>
            <div className="readout">
              <span className="readout-label">نشان جدید</span>
              <span className="readout-value">📅 چالش‌گر</span>
            </div>
          </div>
          <div className="result-actions">
            <Link to="/roadmap" className="btn btn-primary">
              <Icon name="compass" size={18} /> ادامه در نقشه راه
            </Link>
            <Link to="/exam" className="btn btn-ghost">
              <Icon name="clipboard" size={18} /> آزمون‌ساز
            </Link>
            <button className="btn btn-ghost" onClick={restart}>
              <Icon name="refresh" size={18} /> تکرار چالش
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        title="چالش روزانه"
        subtitle={`${todayFa()} • هر روز ۳ سؤال از مفاهیم پرچالش پایه نهم، با XP کامل`}
        icon={<Icon name="calendar" size={26} />}
        color="#f59e0b"
      >
        {alreadyDone && (
          <span className="badge platform-status live">
            <Icon name="check" size={14} /> امروز کامل شده
          </span>
        )}
      </PageHeader>

      <div className="daily-strip">
        {items.map((it, i) => {
          const done = i < index || (i === index && Boolean(feedback));
          const ok = results[i]?.correct;
          return (
            <div key={it.question.id} className={`daily-step${i === index ? ' current' : ''}${done ? ' done' : ''}`}>
              <span className={`daily-dot${done ? (ok ? ' ok' : ' no') : ''}`}>{done ? (ok ? '✓' : '✕') : faNumber(i + 1)}</span>
              <span className="daily-step-title">{it.concept.title}</span>
            </div>
          );
        })}
      </div>

      <section className="question-card">
        <div className="question-top">
          <div className="question-tags">
            <LevelChip level={item.question.level} />
            <Link to={`/concept/${item.concept.id}`} className="badge">
              {item.concept.icon} {item.concept.title}
            </Link>
          </div>
          <span className="question-num">
            سؤال {faNumber(index + 1)} از {faNumber(total)}
          </span>
        </div>
        <p className="question-prompt">
          <MathText text={item.question.prompt} />
        </p>
        {item.question.type === 'choice' ? (
          <div className="choices">
            {item.question.choices?.map((choice, i) => {
              const isPicked = selected === String(i);
              const isCorrectChoice = String(i) === item.question.answer;
              let cls = 'choice';
              if (isPicked) cls += ' picked';
              if (feedback) {
                if (isCorrectChoice) cls += ' correct';
                else if (isPicked) cls += ' wrong';
                cls += ' locked';
              }
              return (
                <button key={i} className={cls} disabled={Boolean(feedback)} onClick={() => setSelected(String(i))}>
                  <span className="choice-letter">{['الف', 'ب', 'ج', 'د'][i]}</span>
                  <span className="choice-text">
                    <MathText text={choice} />
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="number-answer">
            <label htmlFor="daily-answer">پاسخ خود را وارد کن:</label>
            <input
              id="daily-answer"
              type="text"
              inputMode="decimal"
              placeholder="پاسخ عددی"
              value={selected}
              disabled={Boolean(feedback)}
              onChange={(e) => setSelected(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submit();
              }}
            />
          </div>
        )}
        {!feedback ? (
          <div className="question-actions">
            <button className="btn btn-primary btn-lg" onClick={submit} disabled={selected === ''}>
              ثبت پاسخ
            </button>
          </div>
        ) : (
          <div className={`feedback ${feedback.correct ? 'correct' : 'wrong'}`}>
            <div className="feedback-head">
              {feedback.correct ? (
                <>
                  <strong>✅ آفرین! درست بود.</strong>
                  <span className="xp-gain">+{faNumber(feedback.xp)} XP</span>
                </>
              ) : (
                <>
                  <strong>❌ اشتباه بود؛ توضیح را بخوان.</strong>
                  {item.question.type === 'choice' && <span>پاسخ درست: {['الف', 'ب', 'ج', 'د'][Number(item.question.answer)]}</span>}
                  {item.question.type === 'number' && <span>پاسخ درست: {faNumber(item.question.answer)}</span>}
                </>
              )}
            </div>
            <div className="feedback-explain">
              <strong>توضیح: </strong>
              <MathText text={item.question.explanation} />
            </div>
            <button className="btn btn-primary" onClick={next}>
              {index + 1 >= total ? 'پایان چالش 🎉' : 'سؤال بعدی ←'}
            </button>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>
          <Icon name="bulb" size={18} /> چرا چالش روزانه؟
        </h2>
        <p className="muted">
          مطالعه کوتاه و روزانه اثر بیشتری از مطالعه طولانی و پراکنده دارد. سؤال‌های این بخش از میان ۱۲ مفهوم پرچالش پایه نهم انتخاب می‌شوند و هر روز به‌صورت خودکار تغییر می‌کنند.
        </p>
        <div className="chapter-chips">
          {CHAPTERS.map((ch) => (
            <Link key={ch.id} to={`/chapter/${ch.id}`} className="chip">
              {ch.icon} {ch.title}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
