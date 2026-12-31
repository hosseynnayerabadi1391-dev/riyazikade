import type { CSSProperties } from 'react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getChapterOfConcept, getConcept } from '../data';
import { LEVEL_LABELS } from '../data/types';
import { pickQuestions } from '../lib/adaptive';
import { checkAnswer, faNumber } from '../lib/grade';
import { MathText } from '../lib/math';
import { conceptMastery, recordAnswer, useAppState } from '../lib/store';
import { LevelChip, MasteryBar } from '../components/ui';
import { Confetti } from '../components/Confetti';

interface ResultRow {
  questionId: string;
  correct: boolean;
  given: string;
  xp: number;
}

export default function PracticePage() {
  const { id } = useParams();
  const state = useAppState();
  const concept = id ? getConcept(id) : undefined;
  const chapter = concept ? getChapterOfConcept(concept.id) : undefined;
  const questions = useMemo(() => (concept ? pickQuestions(concept, state, 5) : []), [concept?.id]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState('');
  const [feedback, setFeedback] = useState<null | { correct: boolean; xp: number }>(null);
  const [results, setResults] = useState<ResultRow[]>([]);
  const [finished, setFinished] = useState(false);

  if (!concept || !chapter) {
    return (
      <div className="page">
        <div className="empty-state">
          <h2>مفهوم پیدا نشد</h2>
          <Link to="/" className="btn btn-primary">
            بازگشت به داشبورد
          </Link>
        </div>
      </div>
    );
  }

  const q = questions[index];
  const accent = chapter.color;
  const total = questions.length;
  const correctCount = results.filter((r) => r.correct).length;
  const mastery = conceptMastery(state, concept.id);

  function submit() {
    if (!q || feedback) return;
    if (q.type === 'number' && !selected.trim()) return;
    if (q.type === 'choice' && selected === '') return;
    const correct = checkAnswer(q, selected);
    const xp = recordAnswer(concept!.id, q.id, correct, q.level);
    setFeedback({ correct, xp });
    setResults((prev) => [...prev, { questionId: q.id, correct, given: selected, xp }]);
  }

  function next() {
    setFeedback(null);
    setSelected('');
    if (index + 1 >= total) {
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
    const percent = Math.round((correctCount / Math.max(1, total)) * 100);
    const wrong = results.filter((r) => !r.correct);
    return (
      <div className="page">
        {percent >= 50 && <Confetti />}
        <div className="result-card">
          <div className="result-emoji">{percent >= 80 ? '🏆' : percent >= 50 ? '💪' : '🌱'}</div>
          <h1>{percent >= 80 ? 'فوق‌العاده بود!' : percent >= 50 ? 'خوب بود، ادامه بده!' : 'شروع خوبی بود!'}</h1>
          <p>
            در تمرین <strong>{concept.title}</strong> به {faNumber(correctCount)} سؤال از {faNumber(total)} سؤال درست پاسخ دادی.
          </p>
          <div className="result-score" style={{ color: accent }}>
            {faNumber(percent)}٪
          </div>
          <div className="result-meta">
            <div className="readout">
              <span className="readout-label">پاسخ درست</span>
              <span className="readout-value">{faNumber(correctCount)}</span>
            </div>
            <div className="readout">
              <span className="readout-label">پاسخ نادرست</span>
              <span className="readout-value">{faNumber(total - correctCount)}</span>
            </div>
            <div className="readout">
              <span className="readout-label">تسلط فعلی</span>
              <span className="readout-value">{faNumber(Math.round(mastery))}٪</span>
            </div>
            <div className="readout">
              <span className="readout-label">XP این تمرین</span>
              <span className="readout-value">{faNumber(results.reduce((a, r) => a + r.xp, 0))}</span>
            </div>
          </div>
          {wrong.length > 0 && (
            <div className="result-review">
              <h2>مرور اشتباه‌ها</h2>
              {wrong.map((w) => {
                const question = concept.questions.find((qq) => qq.id === w.questionId);
                if (!question) return null;
                return (
                  <div key={w.questionId} className="review-item wrong">
                    <p>
                      <MathText text={question.prompt} />
                    </p>
                    <p className="review-explain">
                      <strong>راه‌حل: </strong>
                      <MathText text={question.explanation} />
                    </p>
                  </div>
                );
              })}
            </div>
          )}
          <div className="result-actions">
            <button className="btn btn-primary" onClick={restart}>
              🔁 تمرین دوباره
            </button>
            <Link className="btn btn-ghost" to={`/concept/${concept.id}`}>
              📘 بازگشت به درسنامه
            </Link>
            <Link className="btn btn-ghost" to="/ai">
              🤖 برنامه بعدی
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="breadcrumb">
        <Link to="/">داشبورد</Link>
        <span>/</span>
        <Link to={`/concept/${concept.id}`}>{concept.title}</Link>
        <span>/</span>
        <span>تمرین تطبیقی</span>
      </div>

      <header className="practice-head" style={{ '--accent': accent } as CSSProperties}>
        <div>
          <h1>تمرین تطبیقی: {concept.title}</h1>
          <div className="practice-meta">
            <span>سؤال {faNumber(index + 1)} از {faNumber(total)}</span>
            <span>تسلط: {faNumber(Math.round(mastery))}٪</span>
          </div>
        </div>
        <div className="practice-progress">
          <div className="practice-progress-bar">
            <div style={{ width: `${((index + (feedback ? 1 : 0)) / total) * 100}%`, background: accent }} />
          </div>
        </div>
      </header>

      <section className="question-card">
        <div className="question-top">
          <LevelChip level={q.level} />
          <span className="question-num">سؤال {faNumber(index + 1)}</span>
        </div>
        <p className="question-prompt">
          <MathText text={q.prompt} />
        </p>

        {q.type === 'choice' ? (
          <div className="choices">
            {q.choices?.map((choice, i) => {
              const isPicked = selected === String(i);
              const isCorrectChoice = String(i) === q.answer;
              let cls = 'choice';
              if (isPicked) cls += ' picked';
              if (feedback) {
                if (isCorrectChoice) cls += ' correct';
                else if (isPicked) cls += ' wrong';
                cls += ' locked';
              }
              return (
                <button
                  key={i}
                  className={cls}
                  disabled={Boolean(feedback)}
                  onClick={() => setSelected(String(i))}
                >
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
            <label htmlFor="answer-input">پاسخ خود را وارد کن:</label>
            <input
              id="answer-input"
              type="text"
              inputMode="decimal"
              placeholder="مثلاً ۱۲ یا -۳"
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
            <button className="btn btn-primary btn-lg" onClick={submit} disabled={q.type === 'number' ? !selected.trim() : selected === ''}>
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
                  <strong>❌ اشتباه بود، اشکالی ندارد!</strong>
                  {q.type === 'choice' && <span>پاسخ درست: {['الف', 'ب', 'ج', 'د'][Number(q.answer)]}</span>}
                  {q.type === 'number' && <span>پاسخ درست: {faNumber(q.answer)}</span>}
                </>
              )}
            </div>
            <div className="feedback-explain">
              <strong>توضیح: </strong>
              <MathText text={q.explanation} />
            </div>
            <button className="btn btn-primary" onClick={next}>
              {index + 1 >= total ? 'دیدن نتیجه 🎉' : 'سؤال بعدی ←'}
            </button>
          </div>
        )}
      </section>

      <section className="panel practice-side">
        <h2>📊 وضعیت این مفهوم</h2>
        <MasteryBar value={mastery} color={accent} />
        <p className="muted">
          سؤال‌ها بر اساس سطح (از صفر تا سمپاد) و پاسخ‌های قبلی تو انتخاب شده‌اند. پاسخ نادرست، سؤال را در جلسات بعد زودتر تکرار می‌کند.
        </p>
        <div className="level-preview-grid">
          {(['zero', 'book', 'gifted', 'sampad'] as const).map((lv) => (
            <div key={lv} className={`level-preview-item level-${lv}`}>
              <span className={`chip chip-level level-${lv}`}>{LEVEL_LABELS[lv]}</span>
              <b>{faNumber(concept.questions.filter((qq) => qq.level === lv).length)}</b>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
