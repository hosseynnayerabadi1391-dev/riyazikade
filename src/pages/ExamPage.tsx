import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CHAPTERS } from '../data';
import type { Concept, Question } from '../data/types';
import { addExam, markToday } from '../lib/store';
import { checkAnswer, faNumber, formatDuration } from '../lib/grade';
import { MathText } from '../lib/math';
import { LevelChip } from '../components/ui';
import { Confetti } from '../components/Confetti';

interface ExamItem {
  concept: Concept;
  question: Question;
}

type Phase = 'setup' | 'running' | 'result';

function buildExam(chapterIds: number[], count: number): ExamItem[] {
  const pool: ExamItem[] = [];
  for (const ch of CHAPTERS) {
    if (!chapterIds.includes(ch.id)) continue;
    for (const concept of ch.concepts) {
      for (const question of concept.questions) pool.push({ concept, question });
    }
  }
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const picked = shuffled.slice(0, Math.min(count, shuffled.length));
  return picked.sort((a, b) => {
    const order = ['zero', 'book', 'gifted', 'sampad'];
    return order.indexOf(a.question.level) - order.indexOf(b.question.level);
  });
}

export default function ExamPage() {
  const [phase, setPhase] = useState<Phase>('setup');
  const [selectedChapters, setSelectedChapters] = useState<number[]>(CHAPTERS.map((c) => c.id));
  const [count, setCount] = useState(10);
  const [minutes, setMinutes] = useState(10);
  const [items, setItems] = useState<ExamItem[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [current, setCurrent] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const savedRef = useRef(false);
  const liveRef = useRef({ answers, current, items, index, elapsed });
  liveRef.current = { answers, current, items, index, elapsed };

  const availableCount = useMemo(
    () =>
      CHAPTERS.filter((c) => selectedChapters.includes(c.id)).reduce(
        (acc, c) => acc + c.concepts.reduce((a, k) => a + k.questions.length, 0),
        0
      ),
    [selectedChapters]
  );

  function toggleChapter(id: number) {
    setSelectedChapters((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function start() {
    const exam = buildExam(selectedChapters, count);
    if (!exam.length) return;
    setItems(exam);
    setIndex(0);
    setAnswers({});
    setCurrent('');
    setSecondsLeft(minutes * 60);
    setElapsed(0);
    savedRef.current = false;
    setPhase('running');
  }

  useEffect(() => {
    if (phase !== 'running') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => s - 1);
      setElapsed((e) => e + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  function finish() {
    if (phase !== 'running') return;
    if (savedRef.current) {
      setPhase('result');
      return;
    }
    savedRef.current = true;
    const live = liveRef.current;
    const finalAnswers = live.current !== '' ? { ...live.answers, [live.items[live.index]?.question.id ?? '']: live.current } : live.answers;
    setAnswers(finalAnswers);
    let score = 0;
    for (const item of live.items) {
      const given = finalAnswers[item.question.id];
      if (given !== undefined && checkAnswer(item.question, given)) score += 1;
    }
    addExam({
      date: new Date().toISOString(),
      title: `آزمون ${faNumber(live.items.length)} سؤالی`,
      score,
      total: live.items.length,
      seconds: live.elapsed,
    });
    markToday('exam');
    setPhase('result');
  }

  useEffect(() => {
    if (phase === 'running' && secondsLeft <= 0) finish();
  }, [secondsLeft, phase]);

  function nextQuestion() {
    if (current !== '') {
      setAnswers((prev) => ({ ...prev, [items[index].question.id]: current }));
    }
    setCurrent('');
    if (index + 1 >= items.length) {
      finish();
    } else {
      setIndex((i) => i + 1);
    }
  }

  function resetExam() {
    setPhase('setup');
    setItems([]);
    setAnswers({});
    setCurrent('');
    setIndex(0);
  }

  if (phase === 'setup') {
    return (
      <div className="page">
        <header className="page-header">
          <div className="page-header-icon">📝</div>
          <div className="page-header-text">
            <h1>آزمون‌ساز هوشمند</h1>
            <p>فصل‌های دلخواهت را انتخاب کن، تعداد سؤال و زمان را تعیین کن و خودت را بسنج.</p>
          </div>
        </header>

        <section className="panel">
          <h2>۱. انتخاب فصل‌ها</h2>
          <div className="chapter-checks">
            {CHAPTERS.map((ch) => (
              <label key={ch.id} className={`chapter-check${selectedChapters.includes(ch.id) ? ' checked' : ''}`}>
                <input type="checkbox" checked={selectedChapters.includes(ch.id)} onChange={() => toggleChapter(ch.id)} />
                <span className="chapter-check-icon" style={{ color: ch.color }}>
                  {ch.icon}
                </span>
                <span>
                  <b>فصل {faNumber(ch.id)}: {ch.title}</b>
                  <small>{faNumber(ch.concepts.reduce((a, c) => a + c.questions.length, 0))} سؤال</small>
                </span>
              </label>
            ))}
          </div>
          <div className="lab-actions">
            <button className="btn btn-ghost btn-sm" onClick={() => setSelectedChapters(CHAPTERS.map((c) => c.id))}>
              انتخاب همه
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setSelectedChapters([])}>
              پاک کردن
            </button>
            <span className="muted">{faNumber(availableCount)} سؤال در دسترس است.</span>
          </div>
        </section>

        <section className="panel">
          <h2>۲. تعداد سؤال و زمان</h2>
          <div className="exam-options">
            <div>
              <span className="option-label">تعداد سؤال</span>
              <div className="chip-row">
                {[5, 10, 15].map((n) => (
                  <button key={n} className={`chip${count === n ? ' active' : ''}`} onClick={() => setCount(n)}>
                    {faNumber(n)} سؤال
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="option-label">زمان آزمون</span>
              <div className="chip-row">
                {[5, 10, 15, 20].map((m) => (
                  <button key={m} className={`chip${minutes === m ? ' active' : ''}`} onClick={() => setMinutes(m)}>
                    {faNumber(m)} دقیقه
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="question-actions">
            <button className="btn btn-primary btn-lg" disabled={!selectedChapters.length || availableCount === 0} onClick={start}>
              شروع آزمون 🚀
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (phase === 'running') {
    const item = items[index];
    const q = item.question;
    const answeredCount = Object.keys(answers).length + (current !== '' ? 1 : 0);
    return (
      <div className="page">
        <header className="exam-head">
          <div>
            <span className="badge">آزمون در جریان</span>
            <h1>
              سؤال {faNumber(index + 1)} از {faNumber(items.length)}
            </h1>
          </div>
          <div className="exam-timer">
            <span className="timer-icon">⏱️</span>
            <b>{faNumber(formatDuration(secondsLeft))}</b>
            <small>باقی‌مانده</small>
          </div>
        </header>
        <div className="exam-progress">
          <div style={{ width: `${(answeredCount / items.length) * 100}%` }} />
        </div>

        <section className="question-card">
          <div className="question-top">
            <LevelChip level={q.level} />
            <span className="question-num">{item.concept.title}</span>
          </div>
          <p className="question-prompt">
            <MathText text={q.prompt} />
          </p>
          {q.type === 'choice' ? (
            <div className="choices">
              {q.choices?.map((choice, i) => (
                <button key={i} className={`choice${current === String(i) ? ' picked' : ''}`} onClick={() => setCurrent(String(i))}>
                  <span className="choice-letter">{['الف', 'ب', 'ج', 'د'][i]}</span>
                  <span className="choice-text">
                    <MathText text={choice} />
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="number-answer">
              <label htmlFor="exam-answer">پاسخ خود را وارد کن:</label>
              <input
                id="exam-answer"
                type="text"
                inputMode="decimal"
                placeholder="پاسخ عددی"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') nextQuestion();
                }}
              />
            </div>
          )}
          <div className="question-actions">
            <button className="btn btn-primary btn-lg" onClick={nextQuestion}>
              {index + 1 >= items.length ? 'پایان و دیدن کارنامه 🎉' : 'سؤال بعدی ←'}
            </button>
            <button className="btn btn-ghost" onClick={finish}>
              پایان زودهنگام
            </button>
          </div>
        </section>
      </div>
    );
  }

  const score = items.filter((it) => {
    const given = answers[it.question.id];
    return given !== undefined && checkAnswer(it.question, given);
  }).length;
  const percent = Math.round((score / Math.max(1, items.length)) * 100);

  return (
    <div className="page">
      {percent >= 50 && <Confetti />}
      <div className="result-card">
        <div className="result-emoji">{percent >= 80 ? '🏆' : percent >= 50 ? '💪' : '🌱'}</div>
        <h1>کارنامه آزمون</h1>
        <div className="result-score" style={{ color: '#22d3ee' }}>
          {faNumber(percent)}٪
        </div>
        <div className="result-meta">
          <div className="readout">
            <span className="readout-label">پاسخ درست</span>
            <span className="readout-value">{faNumber(score)}</span>
          </div>
          <div className="readout">
            <span className="readout-label">کل سؤال‌ها</span>
            <span className="readout-value">{faNumber(items.length)}</span>
          </div>
          <div className="readout">
            <span className="readout-label">زمان صرف‌شده</span>
            <span className="readout-value">{faNumber(formatDuration(elapsed))}</span>
          </div>
          <div className="readout">
            <span className="readout-label">XP کسب‌شده</span>
            <span className="readout-value">{faNumber(Math.round((score / Math.max(1, items.length)) * 40) + 10)}</span>
          </div>
        </div>

        <div className="result-review">
          <h2>مرور کامل پاسخ‌ها</h2>
          {items.map((it, i) => {
            const given = answers[it.question.id];
            const correct = given !== undefined && checkAnswer(it.question, given);
            return (
              <div key={`${it.concept.id}-${it.question.id}`} className={`review-item ${correct ? 'correct' : 'wrong'}`}>
                <div className="review-head">
                  <span className="review-num">{faNumber(i + 1)}</span>
                  <LevelChip level={it.question.level} />
                  <span className="review-concept">{it.concept.title}</span>
                  <span className={`review-status ${correct ? 'ok' : 'no'}`}>{correct ? 'درست' : given === undefined ? 'بی‌پاسخ' : 'نادرست'}</span>
                </div>
                <p>
                  <MathText text={it.question.prompt} />
                </p>
                <p className="review-explain">
                  <strong>پاسخ درست: </strong>
                  {it.question.type === 'choice'
                    ? it.question.choices?.[Number(it.question.answer)]
                    : faNumber(it.question.answer)}
                  <br />
                  <strong>توضیح: </strong>
                  <MathText text={it.question.explanation} />
                </p>
                <Link to={`/concept/${it.concept.id}`} className="review-link">
                  مرور درسنامه {it.concept.title} ←
                </Link>
              </div>
            );
          })}
        </div>

        <div className="result-actions">
          <button className="btn btn-primary" onClick={resetExam}>
            آزمون جدید
          </button>
          <Link className="btn btn-ghost" to="/ai">
            🤖 برنامه مطالعه بعدی
          </Link>
        </div>
      </div>
    </div>
  );
}
