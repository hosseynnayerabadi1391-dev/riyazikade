import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { aiChat, SOLVER_SYSTEM, withPersianGuard, type AiMessage } from '../lib/ai';
import { solveLocally } from '../lib/mathEngine';
import { bestConcept, localAnswer } from '../lib/localTutor';
import { fileToDataUrl } from '../lib/image';
import { markToday, markVisited } from '../lib/store';
import { faNumber } from '../lib/grade';
import { Markdown, stripMathForSpeech } from '../components/Markdown';
import { PageHeader } from '../components/ui';
import { Icon } from '../components/Icon';

type SolveMode = 'full' | 'hint' | 'concept';

const MODES: Array<{ id: SolveMode; label: string; icon: 'checkCircle' | 'bulb' | 'book'; hint: string }> = [
  { id: 'full', label: 'حل کامل', icon: 'checkCircle', hint: 'حل گام‌به‌گام با پاسخ نهایی' },
  { id: 'hint', label: 'فقط راهنمایی', icon: 'bulb', hint: 'بدون گفتن جواب؛ خودم حل می‌کنم' },
  { id: 'concept', label: 'توضیح مفهوم', icon: 'book', hint: 'مفهوم پشت سؤال را یاد بگیرم' },
];

const EXAMPLES = [
  'معادله ۳x − ۷ = ۲x + ۵ را حل کن.',
  'نامعادله ۲x − ۳ < ۵ را حل کن.',
  'حاصل (۲x + ۳)² را با اتحاد حساب کن.',
  'حاصل √۷۲ + √۳۲ را ساده کن.',
  'حجم مخروطی با شعاع ۳ و ارتفاع ۷ را حساب کن.',
  'حاصل تقسیم x² + ۵x + ۶ بر x + ۲ را به دست آور.',
];

interface SolveRecord {
  id: string;
  date: number;
  question: string;
  answer: string;
  mode: SolveMode;
}

const HISTORY_KEY = 'mathkade:solver:v1';

function loadHistory(): SolveRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SolveRecord[];
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

function modeSystem(mode: SolveMode): string {
  if (mode === 'hint') {
    return `${SOLVER_SYSTEM}\nمهم: پاسخ نهایی را ننویس! فقط صورت سؤال را بازنویسی کن، سپس با ۲ تا ۴ راهنمای مرحله‌ای (بدون گفتن جواب) مسیر حل را نشان بده و در پایان بپرس «حالا خودت ادامه بده؛ جوابت چیست؟».`;
  }
  if (mode === 'concept') {
    return `${SOLVER_SYSTEM}\nمهم: ابتدا مفهوم ریاضی پشت سؤال را ساده و شهودی توضیح بده، سپس مسیر حل را نشان بده و در پایان پاسخ نهایی را بیاور.`;
  }
  return SOLVER_SYSTEM;
}

export default function SolverPage() {
  const [mode, setMode] = useState<SolveMode>('full');
  const [question, setQuestion] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const [source, setSource] = useState<'ai' | 'local' | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<SolveRecord[]>(() => loadHistory());
  const [similar, setSimilar] = useState('');
  const [similarLoading, setSimilarLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [preview, setPreview] = useState<SolveRecord | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const answerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    markVisited('solver');
    return () => abortRef.current?.abort();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 12)));
    } catch {
      // ignore storage errors
    }
  }, [history]);

  useEffect(() => {
    if (streaming && answerRef.current) answerRef.current.scrollTop = answerRef.current.scrollHeight;
  }, [answer, streaming]);

  async function onPickImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setImage(await fileToDataUrl(file, 1200, 0.86));
    } catch {
      setError('خواندن تصویر ممکن نشد.');
    }
  }

  function pushHistory(q: string, text: string) {
    const rec: SolveRecord = {
      id: `s${Date.now()}`,
      date: Date.now(),
      question: q || 'مسئله تصویری',
      answer: text,
      mode,
    };
    setHistory((prev) => [rec, ...prev].slice(0, 12));
  }

  async function solve(textOverride?: string, imageOverride?: string | null) {
    if (streaming) return;
    const q = (textOverride ?? question).trim();
    const img = imageOverride === undefined ? image : imageOverride;
    if (!q && !img) {
      setError('صورت سؤال را بنویس یا عکس آن را پیوست کن.');
      return;
    }
    setError('');
    setAnswer('');
    setSimilar('');
    setPreview(null);
    setSource(null);

    if (!img) {
      const local = solveLocally(q, mode);
      if (local) {
        setAnswer(local.markdown);
        setSource('local');
        pushHistory(q, local.markdown);
        markToday('solver');
        return;
      }
    }

    setStreaming(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const messages: AiMessage[] = [
      { role: 'system', content: modeSystem(mode) },
      { role: 'user', content: q || 'این تصویر را بررسی کن و مسئله را حل کن.' },
    ];
    try {
      const result = await aiChat(messages, {
        signal: ctrl.signal,
        imageDataUrl: img ?? undefined,
        maxTokens: 1800,
        onDelta: (_d, full) => setAnswer(full),
      });
      setAnswer(result.text);
      setSource('ai');
      pushHistory(q, result.text);
      markToday('solver');
    } catch (err) {
      const aborted = err instanceof DOMException && err.name === 'AbortError';
      if (!aborted) {
        const local = localAnswer(q, '');
        if (local.kind !== 'unknown' && local.kind !== 'help') {
          const text = `${local.reply}\n\n> سرویس‌های هوش مصنوعی آنلاین در این لحظه در دسترس نبودند؛ این راه‌حل را موتور آفلاین ریاضی‌کده ساخته است.`;
          setAnswer(text);
          setSource('local');
          pushHistory(q, text);
          markToday('solver');
        } else {
          setError(
            'حل‌کننده آنلاین در این لحظه در دسترس نبود (سرویس‌های رایگان سهمیه روزانه‌شان تمام شده یا اینترنت قطع است). صورت مسئله را به‌شکل معادله یا عبارت ریاضی بنویس تا موتور آفلاین در لحظه حلش کند، یا چند دقیقه بعد دوباره تلاش کن. برای حل تصویری هم می‌توانی در تنظیمات هوش مصنوعی کلید Gemini را وارد کنی.'
          );
        }
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
    }
  }

  async function explainWithAi() {
    if (streaming) return;
    const q = question.trim();
    if (!q) return;
    const prev = answer;
    setError('');
    setSimilar('');
    setStreaming(true);
    setAnswer('');
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const result = await aiChat(
        [
          { role: 'system', content: modeSystem(mode) },
          { role: 'user', content: q },
        ],
        {
          signal: ctrl.signal,
          maxTokens: 1800,
          onDelta: (_d, full) => setAnswer(full),
        }
      );
      setAnswer(result.text);
      setSource('ai');
      pushHistory(q, result.text);
    } catch (err) {
      const aborted = err instanceof DOMException && err.name === 'AbortError';
      setAnswer(prev);
      if (!aborted) setError('سرویس آنلاین در این لحظه در دسترس نبود؛ همان راه‌حل موتور آفلاین نمایش داده می‌شود. چند دقیقه بعد دوباره امتحان کن.');
    } finally {
      abortRef.current = null;
      setStreaming(false);
    }
  }

  async function makeSimilar() {
    if (similarLoading || streaming) return;
    const base = (preview?.question || question || '').trim();
    if (!base) {
      setError('اول یک سؤال را حل کن یا بنویس تا سؤال مشابه بسازم.');
      return;
    }
    setSimilarLoading(true);
    setError('');
    try {
      const result = await aiChat(
        [
          {
            role: 'system',
            content: withPersianGuard(
              'You are a 9th-grade Persian math teacher. Write ONLY ONE new similar practice question (same level or slightly harder) in Persian with LaTeX. Do NOT include the answer or solution. Output only the question text.'
            ),
          },
          { role: 'user', content: `این سؤال را ببین و یک سؤال مشابه بساز:\n${base}` },
        ],
        { maxTokens: 400, temperature: 0.8 }
      );
      setSimilar(result.text.trim());
    } catch {
      const best = bestConcept(base);
      if (best) {
        const pool = best.concept.questions.filter((x) => x.prompt !== base);
        const pick = pool[Math.floor(Math.random() * pool.length)] ?? best.concept.questions[0];
        if (pick) {
          setSimilar(`${pick.prompt}\n\n> این سؤال مشابه از بانک سؤال «${best.concept.title}» انتخاب شد (موتور آفلاین).`);
          return;
        }
      }
      setError('ساخت سؤال مشابه ممکن نشد؛ دوباره امتحان کن.');
    } finally {
      setSimilarLoading(false);
    }
  }

  function speak(text: string) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(stripMathForSpeech(text));
    u.lang = 'fa-IR';
    window.speechSynthesis.speak(u);
  }

  async function copyAnswer() {
    try {
      await navigator.clipboard.writeText(answer);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  }

  const shown = preview?.answer ?? answer;

  return (
    <div className="page solver-page">
      <PageHeader
        title="حل‌کننده هوشمند"
        subtitle="صورت مسئله را بنویس یا **عکس آن را بگیر** تا گام‌به‌گام حل شود. معادله‌ها، رادیکال‌ها، درصد و فرمول‌های هندسه حتی **بدون اینترنت و در لحظه** با موتور آفلاین ریاضی‌کده حل می‌شوند."
        icon={<Icon name="brain" size={26} />}
        color="#22d3ee"
      />

      <div className="solver-grid">
        <section className="panel solver-input-panel">
          <div className="mode-row">
            {MODES.map((m) => (
              <button key={m.id} className={`mode-card${mode === m.id ? ' active' : ''}`} onClick={() => setMode(m.id)} title={m.hint}>
                <Icon name={m.icon} size={18} />
                <b>{m.label}</b>
                <small>{m.hint}</small>
              </button>
            ))}
          </div>

          <div className="form-row">
            <label htmlFor="solver-question">صورت سؤال</label>
            <textarea
              id="solver-question"
              rows={4}
              value={question}
              placeholder="مثلاً: معادله ۲x + ۵ = ۱۳ را حل کن…"
              onChange={(e) => setQuestion(e.target.value)}
            />
          </div>

          {image ? (
            <div className="solver-image-preview">
              <img src={image} alt="عکس مسئله" />
              <button className="icon-btn danger" aria-label="حذف تصویر" onClick={() => setImage(null)}>
                <Icon name="close" size={16} />
              </button>
            </div>
          ) : null}

          <div className="solver-actions">
            <button className="btn btn-primary btn-lg" onClick={() => solve()} disabled={streaming || (!question.trim() && !image)}>
              <Icon name={streaming ? 'clock' : 'wand'} size={18} /> {streaming ? 'در حال حل…' : 'حل کن'}
            </button>
            <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
              <Icon name="camera" size={17} /> عکس مسئله
            </button>
            <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={onPickImage} />
            {streaming && (
              <button className="btn btn-ghost" onClick={() => abortRef.current?.abort()}>
                <Icon name="stop" size={16} /> توقف
              </button>
            )}
          </div>

          <div className="example-chips">
            <span className="muted small">نمونه سؤال:</span>
            {EXAMPLES.map((ex) => (
              <button key={ex} className="chip" onClick={() => setQuestion(ex)}>
                {ex}
              </button>
            ))}
          </div>
        </section>

        <section className="panel solver-answer-panel">
          <div className="solver-answer-head">
            <h2>
              <Icon name="sparkles" size={18} /> راه‌حل
              {source === 'local' && !streaming && <span className="local-badge">موتور آفلاین</span>}
              {source === 'ai' && !streaming && <span className="local-badge ai">هوش مصنوعی</span>}
            </h2>
            {shown && !streaming && (
              <div className="solver-answer-actions">
                <button className="chat-action" onClick={copyAnswer}>
                  <Icon name={copied ? 'check' : 'copy'} size={14} /> {copied ? 'کپی شد' : 'کپی'}
                </button>
                <button className="chat-action" onClick={() => speak(shown)}>
                  <Icon name="volume" size={14} /> بخوان
                </button>
                {source === 'local' && (
                  <button className="chat-action" onClick={explainWithAi}>
                    <Icon name="sparkles" size={14} /> توضیح با هوش مصنوعی
                  </button>
                )}
                <button className="chat-action" onClick={makeSimilar} disabled={similarLoading}>
                  <Icon name="refresh" size={14} /> {similarLoading ? 'در حال ساخت…' : 'سؤال مشابه'}
                </button>
              </div>
            )}
          </div>

          <div className="solver-answer-body" ref={answerRef}>
            {shown ? (
              <>
                {preview && (
                  <div className="solver-preview-banner">
                    <span>در حال مشاهده راه‌حل ذخیره‌شده</span>
                    <button className="chat-action" onClick={() => setPreview(null)}>
                      <Icon name="close" size={14} /> بستن
                    </button>
                  </div>
                )}
                {preview && <p className="solver-preview-q">{preview.question}</p>}
                <Markdown text={shown} />
                {streaming && <span className="typing-caret" />}
              </>
            ) : streaming ? (
              <div className="solver-loading">
                <div className="orbit-loader">
                  <span />
                  <span />
                  <span />
                </div>
                <p>حل‌کننده هوشمند دارد مسئله را مرحله‌به‌مرحله حل می‌کند…</p>
              </div>
            ) : (
              <div className="empty-state compact">
                <div className="empty-illustration">
                  <Icon name="brain" size={34} />
                </div>
                <h3>آماده حل هر مسئله‌ای هستم!</h3>
                <p>صورت سؤال را بنویس یا عکسش را بگیر؛ راه‌حل کامل با مراحل و نکته آزمونی اینجا نوشته می‌شود. معادله‌ها، رادیکال‌ها، درصد و فرمول‌های هندسه حتی بدون اینترنت و در لحظه حل می‌شوند.</p>
              </div>
            )}
          </div>

          {similar && (
            <div className="similar-card">
              <div className="similar-head">
                <b>
                  <Icon name="target" size={15} /> سؤال مشابه برای تمرین
                </b>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setQuestion(similar);
                    solve(similar, null);
                  }}
                  disabled={streaming}
                >
                  حلش کن
                </button>
              </div>
              <Markdown text={similar} />
            </div>
          )}

          {error && (
            <div className="chat-error">
              <Icon name="bulb" size={15} /> {error}
            </div>
          )}
        </section>
      </div>

      {history.length > 0 && (
        <section className="panel">
          <div className="section-head compact">
            <div>
              <h2>
                <Icon name="clock" size={18} /> سؤال‌های اخیر
              </h2>
              <p>آخرین مسئله‌هایی که حل کردی؛ برای مرور دوباره روی هرکدام بزن.</p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => setHistory([])}>
              <Icon name="trash" size={14} /> پاک کردن
            </button>
          </div>
          <div className="solver-history">
            {history.map((h) => (
              <button
                key={h.id}
                className="solver-history-item"
                onClick={() => {
                  setPreview(h);
                  setQuestion(h.question);
                  setAnswer('');
                }}
              >
                <span className="solver-history-q">{h.question}</span>
                <small>{new Date(h.date).toLocaleDateString('fa-IR')} • {MODES.find((m) => m.id === h.mode)?.label}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="panel ai-inline-cta">
        <div>
          <h3>می‌خواهی بیشتر تمرین کنی؟</h3>
          <p>با هوش مصنوعی یک آزمون اختصاصی از مبحثی که در آن ضعیف‌تری بساز، یا با مربی گفتگو کن.</p>
        </div>
        <div className="ai-inline-cta-actions">
          <Link to="/quizgen" className="btn btn-primary">
            <Icon name="brain" size={16} /> آزمون‌ساز هوشمند
          </Link>
          <Link to="/ai" className="btn btn-ghost">
            <Icon name="chat" size={16} /> گفتگو با مربی
          </Link>
        </div>
      </div>
      <p className="muted center small">تعداد سؤال‌های ذخیره‌شده در تاریخچه: {faNumber(history.length)}</p>
    </div>
  );
}
