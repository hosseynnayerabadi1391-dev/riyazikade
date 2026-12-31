import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ALL_CONCEPTS, CHAPTERS, getConcept } from '../data';
import { aiJson, withPersianGuard } from '../lib/ai';
import { addExam, markToday, markVisited, useAppState } from '../lib/store';
import { faNumber } from '../lib/grade';
import { MathText } from '../lib/math';
import { normalizeMathDelims } from '../components/Markdown';
import { Confetti } from '../components/Confetti';
import { PageHeader } from '../components/ui';
import { Icon } from '../components/Icon';

interface QuizQ {
  q: string;
  options: string[];
  answer: number;
  explain?: string;
}

type Difficulty = 'easy' | 'medium' | 'hard';
type Phase = 'setup' | 'loading' | 'quiz' | 'result';

const DIFFICULTIES: Array<{ id: Difficulty; label: string; desc: string }> = [
  { id: 'easy', label: 'آسان', desc: 'سطح کتاب درسی' },
  { id: 'medium', label: 'متوسط', desc: 'تیزهوشان' },
  { id: 'hard', label: 'چالشی', desc: 'سمپاد' },
];

const LOADING_MESSAGES = [
  'هوش مصنوعی دارد از مبحث انتخابی سؤال طراحی می‌کند…',
  'گزینه‌های انحرافی را با دقت می‌چیند…',
  'سطح سؤال‌ها را با پایه نهم تطبیق می‌دهد…',
  'توضیح راه‌حل هر سؤال را می‌نویسد…',
];

function normalizeQuestions(raw: unknown): QuizQ[] {
  const obj = raw as { questions?: unknown } | null;
  if (!obj || !Array.isArray(obj.questions)) return [];
  const out: QuizQ[] = [];
  for (const item of obj.questions) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.q !== 'string' || !rec.q.trim()) continue;
    if (!Array.isArray(rec.options)) continue;
    const opts = rec.options.map((o) => String(o ?? '').trim()).filter(Boolean).slice(0, 4);
    if (opts.length < 4) continue;
    if (new Set(opts).size < 4) continue;
    let ans = typeof rec.answer === 'number' ? rec.answer : Number(rec.answer);
    if (!Number.isInteger(ans) || ans < 0 || ans >= 4) {
      const byText = opts.findIndex((o) => o === String(rec.answer ?? '').trim());
      if (byText < 0) continue;
      ans = byText;
    }
    out.push({
      q: rec.q.trim(),
      options: opts,
      answer: ans,
      explain: typeof rec.explain === 'string' && rec.explain.trim() ? rec.explain.trim() : undefined,
    });
  }
  return out;
}

export default function QuizGenPage() {
  const state = useAppState();
  const [conceptId, setConceptId] = useState('exponents');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [count, setCount] = useState(5);
  const [phase, setPhase] = useState<Phase>('setup');
  const [questions, setQuestions] = useState<QuizQ[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Array<number | null>>([]);
  const [seconds, setSeconds] = useState(0);
  const [source, setSource] = useState<'ai' | 'bank'>('ai');
  const [error, setError] = useState('');
  const [loadingMsg, setLoadingMsg] = useState(0);
  const [review, setReview] = useState(false);
  const startRef = useRef(0);

  const concept = getConcept(conceptId) ?? ALL_CONCEPTS[0];
  const chapter = CHAPTERS.find((c) => c.id === concept.chapterId);

  const conceptsByChapter = useMemo(() => {
    return CHAPTERS.map((ch) => ({ chapter: ch, concepts: ch.concepts }));
  }, []);

  useEffect(() => {
    markVisited('quizgen');
  }, []);

  useEffect(() => {
    if (phase !== 'loading') return undefined;
    const timer = window.setInterval(() => setLoadingMsg((m) => (m + 1) % LOADING_MESSAGES.length), 2200);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'quiz') return undefined;
    const timer = window.setInterval(() => setSeconds(Math.round((Date.now() - startRef.current) / 1000)), 500);
    return () => window.clearInterval(timer);
  }, [phase]);

  function bankFallback(): QuizQ[] {
    const levels: Record<Difficulty, string[]> = {
      easy: ['zero', 'book'],
      medium: ['book', 'gifted'],
      hard: ['gifted', 'sampad'],
    };
    const choice = (c: typeof concept) => c.questions.filter((q) => q.type === 'choice' && q.choices);
    const chapter = CHAPTERS.find((c) => c.id === concept.chapterId);
    const chapterConcepts = chapter?.concepts ?? [];
    const inLevel = (list: typeof concept.questions) => list.filter((q) => levels[difficulty].includes(q.level));
    const otherLevel = (list: typeof concept.questions) => list.filter((q) => !levels[difficulty].includes(q.level));
    const own = choice(concept);
    const siblings = chapterConcepts.filter((c) => c.id !== concept.id).flatMap((c) => choice(c));
    const rest = ALL_CONCEPTS.filter((c) => c.chapterId !== concept.chapterId).flatMap((c) => choice(c));
    const ordered = [...inLevel(own), ...otherLevel(own), ...inLevel(siblings), ...otherLevel(siblings), ...rest];
    const seen = new Set<string>();
    const picked = ordered.filter((q) => {
      if (seen.has(q.prompt)) return false;
      seen.add(q.prompt);
      return true;
    });
    const head = picked.slice(0, Math.min(count, 2));
    const tail = picked.slice(head.length).sort(() => Math.random() - 0.5);
    const chosen = [...head, ...tail].slice(0, count);
    return chosen.map((q) => ({
      q: q.prompt,
      options: q.choices ?? [],
      answer: Number(q.answer),
      explain: q.explanation,
    }));
  }

  async function start() {
    setError('');
    setPhase('loading');
    setReview(false);
    setLoadingMsg(0);
    const diffLabel = DIFFICULTIES.find((d) => d.id === difficulty)?.label ?? 'متوسط';
    const prompt = [
      `مبحث: «${concept.title}» — ${concept.tagline} (ریاضی پایه نهم ایران، فصل ${chapter?.id}: ${chapter?.title})`,
      `سطح سؤال‌ها: ${diffLabel} (${DIFFICULTIES.find((d) => d.id === difficulty)?.desc})`,
      `تعداد: دقیقاً ${count} سؤال چهارگزینه‌ای`,
      '',
      'خروجی را فقط به این شکل JSON بده:',
      '{"questions":[{"q":"صورت سؤال","options":["گزینه ۱","گزینه ۲","گزینه ۳","گزینه ۴"],"answer":0,"explain":"توضیح کوتاه راه‌حل"}]}',
      '',
      'قواعد:',
      '- answer شماره گزینه درست از ۰ تا ۳ است.',
      '- چهار گزینه باید کاملاً متمایز باشند و فقط یکی درست باشد.',
      '- صورت سؤال‌ها دقیق، بدون ابهام و مطابق کتاب ریاضی نهم ایران باشد.',
      '- عبارت‌های ریاضی را با LaTeX داخل $...$ بنویس (مثلاً $x^2+2x$).',
      '- سؤال‌ها با هم تکراری نباشند و از ساده به سخت مرتب باشند.',
      '- توضیح هر سؤال (explain) حداکثر یک جمله کوتاه باشد تا خروجی کامل و معتبر بماند.',
      '- خروجی را مستقیم با { شروع کن و با } تمام کن؛ هیچ متن اضافه‌ای قبل یا بعد از JSON ننویس.',
    ].join('\n');

    let qs: QuizQ[] = [];
    let usedBank = false;
    try {
      const { data } = await aiJson<{ questions: unknown }>(
        [
          {
            role: 'system',
            content: withPersianGuard(
              'تو طراح سؤال آزمون ریاضی پایه نهم ایران هستی. سؤال‌ها فقط از کتاب ریاضی نهم و مطابق درسنامه همین مفهوم باشند (بدون مباحث خارج از کتاب مثل معادله درجه دوم، دلتا، قضیه باقیمانده، اتحاد مکعب، توان کسری، عکس نقیض، خط‌های عمود و مساحت جانبی مخروط). سؤال‌ها و گزینه‌ها و توضیح‌ها باید کاملاً فارسی باشند. دقت ریاضی بالا داشته باش و فقط JSON معتبر برگردان.'
            ),
          },
          { role: 'user', content: prompt },
        ],
        { maxTokens: 1800, temperature: 0.6 }
      );
      qs = normalizeQuestions(data);
    } catch {
      qs = [];
    }
    if (!qs.length) {
      qs = bankFallback();
      usedBank = true;
    }
    if (!qs.length) {
      setError('ساخت آزمون ممکن نشد. لطفاً دوباره تلاش کن.');
      setPhase('setup');
      return;
    }
    setQuestions(qs);
    setSource(usedBank ? 'bank' : 'ai');
    markToday('quizgen');
    setIndex(0);
    setPicked(null);
    setAnswers(new Array(qs.length).fill(null));
    setSeconds(0);
    startRef.current = Date.now();
    setPhase('quiz');
  }

  function choose(optIndex: number) {
    if (picked !== null) return;
    setPicked(optIndex);
    setAnswers((prev) => {
      const next = [...prev];
      next[index] = optIndex;
      return next;
    });
  }

  function next() {
    if (index + 1 >= questions.length) {
      const score = answers.reduce<number>((acc, a, i) => acc + (a === questions[i].answer ? 1 : 0), 0);
      const elapsed = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
      addExam({
        date: new Date().toISOString(),
        title: `آزمون هوشمند: ${concept.title}`,
        score,
        total: questions.length,
        seconds: elapsed,
      });
      setPhase('result');
      return;
    }
    setIndex((i) => i + 1);
    setPicked(null);
  }

  function restart() {
    setPhase('setup');
    setQuestions([]);
    setAnswers([]);
    setIndex(0);
    setPicked(null);
    setReview(false);
    setError('');
  }

  const score = answers.reduce<number>((acc, a, i) => acc + (a === questions[i]?.answer ? 1 : 0), 0);
  const percent = questions.length ? Math.round((score / questions.length) * 100) : 0;
  const current = questions[index];
  const answeredCount = answers.filter((a) => a !== null).length;

  return (
    <div className="page quizgen-page">
      <PageHeader
        title="آزمون‌ساز هوشمند"
        subtitle="مبحث و سطح را انتخاب کن؛ **هوش مصنوعی رایگان** همان لحظه یک آزمون چهارگزینه‌ای اختصاصی با پاسخ تشریحی برایت می‌سازد."
        icon={<Icon name="brain" size={26} />}
        color="#7c5cff"
      />

      {phase === 'setup' && (
        <section className="panel quiz-setup">
          <div className="quiz-setup-grid">
            <div className="form-row">
              <label htmlFor="qg-concept">مبحث</label>
              <select id="qg-concept" value={conceptId} onChange={(e) => setConceptId(e.target.value)}>
                {conceptsByChapter.map(({ chapter: ch, concepts }) => (
                  <optgroup key={ch.id} label={`فصل ${ch.id}: ${ch.title}`}>
                    {concepts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div className="form-row">
              <label>سطح دشواری</label>
              <div className="mode-row three">
                {DIFFICULTIES.map((d) => (
                  <button key={d.id} className={`mode-card${difficulty === d.id ? ' active' : ''}`} onClick={() => setDifficulty(d.id)}>
                    <b>{d.label}</b>
                    <small>{d.desc}</small>
                  </button>
                ))}
              </div>
            </div>
            <div className="form-row">
              <label>تعداد سؤال</label>
              <div className="count-row">
                {[3, 5, 8].map((n) => (
                  <button key={n} className={`count-chip${count === n ? ' active' : ''}`} onClick={() => setCount(n)}>
                    {faNumber(n)} سؤال
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="quiz-preview-row">
            <span className="chapter-icon" style={{ background: `${chapter?.color}22`, color: chapter?.color }}>
              {concept.icon}
            </span>
            <div>
              <b>{concept.title}</b>
              <small>{concept.tagline}</small>
            </div>
            <Link to={`/concept/${concept.id}`} className="btn btn-ghost btn-sm">
              مرور درسنامه
            </Link>
          </div>

          {error && (
            <div className="chat-error">
              <Icon name="bulb" size={15} /> {error}
            </div>
          )}

          <div className="quiz-start-row">
            <button className="btn btn-primary btn-lg" onClick={start}>
              <Icon name="sparkles" size={18} /> ساخت آزمون با هوش مصنوعی
            </button>
            <span className="muted small">رایگان • بدون کلید • با پاسخ تشریحی</span>
          </div>
        </section>
      )}

      {phase === 'loading' && (
        <section className="panel quiz-loading">
          <div className="orbit-loader large">
            <span />
            <span />
            <span />
          </div>
          <h2>در حال طراحی آزمون اختصاصی تو…</h2>
          <p>{LOADING_MESSAGES[loadingMsg]}</p>
          <div className="quiz-loading-steps">
            <span className="active">انتخاب مبحث</span>
            <span className="active">تولید سؤال‌ها</span>
            <span>چیدن گزینه‌ها</span>
            <span>نوشتن توضیح</span>
          </div>
        </section>
      )}

      {phase === 'quiz' && current && (
        <>
          <div className="quiz-topbar panel">
            <div className="quiz-progress-text">
              سؤال {faNumber(index + 1)} از {faNumber(questions.length)}
            </div>
            <div className="quiz-progress-track">
              <div className="quiz-progress-fill" style={{ width: `${((index + (picked !== null ? 1 : 0)) / questions.length) * 100}%` }} />
            </div>
            <div className="quiz-meta">
              <span className="pill">
                <Icon name="clock" size={13} /> {faNumber(Math.floor(seconds / 60))}:{faNumber(String(seconds % 60).padStart(2, '0'))}
              </span>
              <span className="pill">
                <Icon name="check" size={13} /> {faNumber(answers.filter((a, i) => a !== null && a === questions[i].answer).length)} درست
              </span>
            </div>
          </div>

          <section className="panel quiz-card">
            <div className="quiz-source">
              {source === 'ai' ? (
                <span className="ai-badge">
                  <Icon name="sparkles" size={13} /> ساخته‌شده با هوش مصنوعی
                </span>
              ) : (
                <span className="ai-badge bank">
                  <Icon name="book" size={13} /> بانک سؤال ریاضی‌کده (حالت آفلاین)
                </span>
              )}
            </div>
            <h2 className="quiz-question">
              <MathText text={normalizeMathDelims(current.q)} />
            </h2>
            <div className="choices quiz-choices">
              {current.options.map((opt, i) => {
                let cls = 'choice';
                if (picked !== null) {
                  if (i === current.answer) cls += ' correct';
                  else if (i === picked) cls += ' wrong';
                  cls += ' locked';
                }
                return (
                  <button key={i} className={cls} onClick={() => choose(i)} disabled={picked !== null}>
                    <span className="choice-key">{faNumber(i + 1)}</span>
                    <MathText text={normalizeMathDelims(opt)} />
                  </button>
                );
              })}
            </div>

            {picked !== null && (
              <div className={`feedback ${picked === current.answer ? 'correct' : 'wrong'}`}>
                <div className="feedback-head">
                  <Icon name={picked === current.answer ? 'checkCircle' : 'bulb'} size={18} />
                  <b>{picked === current.answer ? 'آفرین! درست بود 🎉' : `پاسخ درست: گزینه ${faNumber(current.answer + 1)}`}</b>
                </div>
                {current.explain && (
                  <p>
                    <MathText text={normalizeMathDelims(current.explain)} />
                  </p>
                )}
                <button className="btn btn-primary" onClick={next}>
                  {index + 1 >= questions.length ? 'دیدن کارنامه' : 'سؤال بعدی'} <Icon name="arrowLeft" size={16} />
                </button>
              </div>
            )}
          </section>
        </>
      )}

      {phase === 'result' && (
        <>
          <Confetti trigger={percent >= 60} />
          <section className="panel quiz-result result-card">
            <div className="quiz-result-ring">
              <svg viewBox="0 0 120 120" width="140" height="140">
                <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="10" />
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke={percent >= 80 ? '#34d399' : percent >= 50 ? '#f59e0b' : '#fb7185'}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 50}
                  strokeDashoffset={2 * Math.PI * 50 * (1 - percent / 100)}
                  transform="rotate(-90 60 60)"
                />
                <text x="60" y="66" textAnchor="middle" className="quiz-result-percent">
                  {faNumber(percent)}٪
                </text>
              </svg>
            </div>
            <h1>کارنامه آزمون هوشمند</h1>
            <p className="quiz-result-sub">
              {score} از {questions.length} پاسخ درست در مبحث «{concept.title}» • زمان: {faNumber(Math.floor(seconds / 60))}:{faNumber(String(seconds % 60).padStart(2, '0'))}
            </p>
            <p className="quiz-result-msg">
              {percent >= 80
                ? 'فوق‌العاده بود! این مبحث را خوب بلدی؛ سراغ سطح چالشی‌تر برو. 🌟'
                : percent >= 50
                  ? 'خوب بود! با مرور نکته‌های اشتباه، به تسلط کامل می‌رسی. 💪'
                  : 'اشکالی ندارد؛ درسنامه و مثال‌های این مبحث را ببین و دوباره امتحان کن. 🌱'}
            </p>
            <div className="quiz-result-actions">
              <button className="btn btn-primary" onClick={restart}>
                <Icon name="refresh" size={16} /> آزمون جدید
              </button>
              <button className="btn btn-ghost" onClick={() => setReview((r) => !r)}>
                <Icon name="book" size={16} /> {review ? 'بستن مرور' : 'مرور پاسخ‌ها'}
              </button>
              <Link to={`/concept/${concept.id}`} className="btn btn-ghost">
                <Icon name="target" size={16} /> درسنامه مبحث
              </Link>
            </div>
          </section>

          {review && (
            <section className="panel quiz-review">
              <h2>
                <Icon name="book" size={18} /> مرور سؤال‌ها
              </h2>
              {questions.map((q, i) => {
                const a = answers[i];
                const ok = a === q.answer;
                return (
                  <div key={i} className={`quiz-review-item${ok ? ' ok' : ' bad'}`}>
                    <div className="quiz-review-head">
                      <span className={`review-dot${ok ? ' ok' : ' bad'}`}>{ok ? '✓' : '✗'}</span>
                      <b>سؤال {faNumber(i + 1)}</b>
                    </div>
                    <p className="quiz-review-q">
                      <MathText text={normalizeMathDelims(q.q)} />
                    </p>
                    <p className="quiz-review-opt">
                      پاسخ تو: {a !== null ? <MathText text={normalizeMathDelims(q.options[a])} /> : 'بدون پاسخ'}
                      {!ok && (
                        <>
                          {' '}
                          • پاسخ درست: <MathText text={normalizeMathDelims(q.options[q.answer])} />
                        </>
                      )}
                    </p>
                    {q.explain && (
                      <p className="quiz-review-explain">
                        <MathText text={normalizeMathDelims(q.explain)} />
                      </p>
                    )}
                  </div>
                );
              })}
            </section>
          )}
        </>
      )}

      <p className="muted center small">
        {faNumber(answeredCount)} پاسخ ثبت‌شده در این آزمون • مبحث: {concept.title} • سطح: {DIFFICULTIES.find((d) => d.id === difficulty)?.label}
      </p>
    </div>
  );
}
