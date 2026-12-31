import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ALL_CONCEPTS, CHAPTERS, getConcept } from '../data';
import { answerTutor, buildStudyPlan, weakConcepts } from '../lib/adaptive';
import { conceptMastery, markToday, markVisited, useAppState } from '../lib/store';
import { faNumber } from '../lib/grade';
import {
  aiChat,
  buildTutorSystem,
  PROVIDER_LABELS,
  TUTOR_MODES,
  useAiSettings,
  type AiMessage,
  type TutorMode,
} from '../lib/ai';
import { fileToDataUrl } from '../lib/image';
import { Markdown, stripMathForSpeech } from '../components/Markdown';
import { AiSettingsModal } from '../components/AiSettings';
import { MasteryBar, PageHeader } from '../components/ui';
import { Icon } from '../components/Icon';

interface ChatItem {
  role: 'user' | 'assistant';
  text: string;
  provider?: string;
  offline?: boolean;
  image?: string;
  conceptId?: string;
  greeting?: boolean;
}

interface ChatSession {
  id: string;
  title: string;
  updated: number;
  messages: ChatItem[];
}

const CHATS_KEY = 'mathkade:chats:v1';

function newId(): string {
  return `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

function greeting(name: string): ChatItem {
  return {
    role: 'assistant',
    greeting: true,
    provider: 'مربی هوشمند',
    text: `سلام ${name || 'دانش‌آموز عزیز'}! 👋\n\nمن **مربی هوشمند ریاضی‌کده** هستم و با هوش مصنوعی رایگان (بدون نیاز به کلید) کمکت می‌کنم. می‌توانی:\n\n- هر مفهوم ریاضی نهم را ساده بپرسی\n- یک مسئله را برای حل گام‌به‌گام بفرستی\n- عکس مسئله را بفرستی تا حلش کنم\n- یا از دکمه‌های سریع پایین شروع کنی`,
  };
}

function freshSession(name: string): ChatSession {
  return { id: newId(), title: 'گفتگوی جدید', updated: Date.now(), messages: [greeting(name)] };
}

function loadSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(CHATS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatSession[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s) => s && typeof s.id === 'string' && Array.isArray(s.messages)).slice(0, 20);
  } catch {
    return [];
  }
}

const QUICK_QUESTIONS = [
  'قدر مطلق را ساده توضیح بده',
  'معادله ۲x+۵=۱۳ را گام‌به‌گام حل کن',
  'شکل‌های متشابه و نسبت تشابه را توضیح بده',
  'حجم مخروط چطور حساب می‌شود؟',
  'اتحاد مربع مجموع را با مثال توضیح بده',
  'برای آزمون سمپاد چه نکته‌هایی مهم است؟',
];

const AI_TOOLS: Array<{ to: string; title: string; desc: string; icon: 'camera' | 'brain'; color: string }> = [
  { to: '/solver', title: 'حل‌کننده سؤال', desc: 'مسئله را بنویس یا عکس بگیر تا گام‌به‌گام حل شود', icon: 'camera', color: '#22d3ee' },
  { to: '/quizgen', title: 'آزمون‌ساز هوشمند', desc: 'هوش مصنوعی از هر مبحثی که بخواهی سؤال می‌سازد', icon: 'brain', color: '#7c5cff' },
];

export default function AIPage() {
  const state = useAppState();
  const aiSettings = useAiSettings();
  const [params] = useSearchParams();
  const plan = useMemo(() => buildStudyPlan(state, ALL_CONCEPTS), [state]);
  const weak = useMemo(() => weakConcepts(ALL_CONCEPTS, state, 3), [state]);

  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const loaded = loadSessions();
    return loaded.length ? loaded : [freshSession(state.name)];
  });
  const [activeId, setActiveId] = useState<string>(() => {
    const loaded = loadSessions();
    return loaded[0]?.id ?? '';
  });
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<TutorMode>('simple');
  const [streaming, setStreaming] = useState(false);
  const [streamText, setStreamText] = useState('');
  const [error, setError] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const sendRef = useRef<(text?: string, img?: string | null) => void>(() => undefined);
  const autoSent = useRef(false);

  const active = sessions.find((s) => s.id === activeId) ?? sessions[0];

  useEffect(() => {
    if (!active && sessions.length) setActiveId(sessions[0].id);
  }, [active, sessions]);

  useEffect(() => {
    try {
      localStorage.setItem(CHATS_KEY, JSON.stringify(sessions.slice(0, 20)));
    } catch {
      // storage full or unavailable
    }
  }, [sessions]);

  useEffect(() => {
    markVisited('ai');
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [active?.messages.length, streamText, streaming, activeId]);

  useEffect(() => {
    const q = params.get('q');
    if (q && !autoSent.current) {
      autoSent.current = true;
      const timer = window.setTimeout(() => sendRef.current(q), 450);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [params]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  function updateSession(id: string, updater: (s: ChatSession) => ChatSession) {
    setSessions((prev) => prev.map((s) => (s.id === id ? updater(s) : s)));
  }

  function startNewChat() {
    if (streaming) abortRef.current?.abort();
    const s = freshSession(state.name);
    setSessions((prev) => [s, ...prev].slice(0, 20));
    setActiveId(s.id);
    setStreamText('');
    setError('');
    setInput('');
    setImage(null);
    textareaRef.current?.focus({ preventScroll: true });
  }

  function removeSession(id: string) {
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (!next.length) {
        const s = freshSession(state.name);
        setActiveId(s.id);
        return [s];
      }
      if (id === activeId) setActiveId(next[0].id);
      return next;
    });
  }

  function detectConceptId(question: string, reply: string): string | undefined {
    const hit = answerTutor(`${question} ${reply}`).conceptId;
    return hit && getConcept(hit) ? hit : undefined;
  }

  async function send(text?: string, imgOverride?: string | null) {
    if (streaming) return;
    const q = (text ?? input).trim();
    const img = imgOverride === undefined ? image : imgOverride;
    if (!q && !img) return;
    const sessionId = active?.id ?? newId();
    const baseMessages = active?.messages ?? [greeting(state.name)];
    const userItem: ChatItem = { role: 'user', text: q || 'این تصویر را بررسی کن', image: img ?? undefined };
    const nextMessages = [...baseMessages, userItem];
    const title = (active?.title === 'گفتگوی جدید' || !active?.title) && q ? q.slice(0, 42) : active?.title ?? 'گفتگوی جدید';

    setSessions((prev) => {
      const exists = prev.some((s) => s.id === sessionId);
      if (exists) {
        return prev.map((s) => (s.id === sessionId ? { ...s, title, updated: Date.now(), messages: nextMessages } : s));
      }
      return [{ id: sessionId, title, updated: Date.now(), messages: nextMessages }, ...prev].slice(0, 20);
    });
    if (sessionId !== activeId) setActiveId(sessionId);
    setInput('');
    setImage(null);
    setError('');
    setStreamText('');
    setStreaming(true);
    markVisited('ai-chat');
    markToday('ai');

    const history = nextMessages
      .filter((m) => !m.greeting)
      .slice(-12)
      .map<AiMessage>((m) => ({ role: m.role, content: m.text }));
    const messages: AiMessage[] = [{ role: 'system', content: buildTutorSystem(state.name, mode) }, ...history];

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const result = await aiChat(messages, {
        signal: ctrl.signal,
        imageDataUrl: img ?? undefined,
        onDelta: (_delta, full) => setStreamText(full),
      });
      const assistant: ChatItem = {
        role: 'assistant',
        text: result.text,
        provider: result.label,
        conceptId: detectConceptId(q, result.text),
      };
      updateSession(sessionId, (s) => ({ ...s, updated: Date.now(), messages: [...s.messages, assistant] }));
      setStreamText('');
    } catch (err) {
      const aborted = err instanceof DOMException && err.name === 'AbortError';
      if (aborted) {
        const partial = streamText.trim();
        if (partial) {
          updateSession(sessionId, (s) => ({
            ...s,
            updated: Date.now(),
            messages: [...s.messages, { role: 'assistant', text: `${partial}\n\n_(پاسخ متوقف شد)_`, provider: 'متوقف‌شده' }],
          }));
        }
        setStreamText('');
      } else {
        const local = answerTutor(q, state.name);
        const fallback: ChatItem = {
          role: 'assistant',
          text: `${local.reply}\n\n> سرویس‌های هوش مصنوعی آنلاین در این لحظه در دسترس نبودند (احتمالاً سهمیه روزانه رایگان تمام شده یا اینترنت قطع است)؛ این پاسخ را موتور آفلاین ریاضی‌کده ساخته است. چند دقیقه بعد دوباره امتحان کن یا از «تنظیمات هوش مصنوعی» کلید شخصی‌ات را وارد کن.`,
          provider: PROVIDER_LABELS.local,
          offline: true,
          conceptId: local.conceptId && getConcept(local.conceptId) ? local.conceptId : undefined,
        };
        updateSession(sessionId, (s) => ({ ...s, updated: Date.now(), messages: [...s.messages, fallback] }));
        setError('سرویس آنلاین در دسترس نبود؛ پاسخ از موتور آفلاین نمایش داده شد.');
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
      textareaRef.current?.focus({ preventScroll: true });
    }
  }

  sendRef.current = send;

  function stop() {
    abortRef.current?.abort();
  }

  async function onPickImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = await fileToDataUrl(file, 1100, 0.85);
      setImage(data);
    } catch {
      setError('خواندن تصویر ممکن نشد.');
    }
  }

  function startListening() {
    const w = window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setError('مرورگر تو از ورودی صوتی پشتیبانی نمی‌کند؛ می‌توانی تایپ کنی.');
      return;
    }
    try {
      const rec = new SR();
      rec.lang = 'fa-IR';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev: any) => {
        const t: string = ev.results?.[0]?.[0]?.transcript ?? '';
        if (t) setInput((prev) => (prev ? `${prev} ${t}` : t));
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  }

  function speak(text: string) {
    if (!('speechSynthesis' in window)) {
      setError('مرورگر تو از خواندن صوتی پشتیبانی نمی‌کند.');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(stripMathForSpeech(text));
    utter.lang = 'fa-IR';
    utter.rate = 0.98;
    window.speechSynthesis.speak(utter);
  }

  async function copyText(text: string, index: number) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(index);
      window.setTimeout(() => setCopied(null), 1600);
    } catch {
      setError('کپی در این مرورگر ممکن نشد.');
    }
  }

  const providerLabel =
    aiSettings.provider === 'auto' ? 'هوش مصنوعی رایگان • بدون کلید' : PROVIDER_LABELS[aiSettings.provider];

  return (
    <div className="page ai-page">
      <PageHeader
        title="مربی هوشمند ریاضی‌کده"
        subtitle="چت‌بات ریاضی با **هوش مصنوعی رایگان** — توضیح ساده، حل گام‌به‌گام، تحلیل عکس مسئله و ساخت برنامه مطالعه؛ همه به زبان فارسی."
        icon={<Icon name="robot" size={26} />}
        color="#7c5cff"
      >
        <span className="ai-status-chip">
          <span className="status-dot" /> {providerLabel}
        </span>
      </PageHeader>

      <div className="ai-tool-strip">
        {AI_TOOLS.map((t) => (
          <Link key={t.to} to={t.to} className="ai-tool-card" style={{ ['--accent' as string]: t.color }}>
            <span className="ai-tool-icon">
              <Icon name={t.icon} size={20} />
            </span>
            <span>
              <b>{t.title}</b>
              <small>{t.desc}</small>
            </span>
          </Link>
        ))}
      </div>

      <section className="ai-layout">
        <aside className="panel ai-side">
          <button className="btn btn-primary btn-block" onClick={startNewChat}>
            <Icon name="plus" size={16} /> گفتگوی جدید
          </button>
          <div className="ai-sessions">
            {sessions.map((s) => (
              <div key={s.id} className={`ai-session${s.id === active?.id ? ' active' : ''}`}>
                <button className="ai-session-main" onClick={() => setActiveId(s.id)}>
                  <Icon name="chat" size={15} />
                  <span>{s.title}</span>
                </button>
                <button className="ai-session-del" aria-label="حذف گفتگو" onClick={() => removeSession(s.id)}>
                  <Icon name="trash" size={14} />
                </button>
              </div>
            ))}
          </div>
          <button className="btn btn-ghost btn-sm btn-block" onClick={() => setSettingsOpen(true)}>
            <Icon name="settings" size={15} /> تنظیمات هوش مصنوعی
          </button>
        </aside>

        <div className="panel ai-main">
          <div className="ai-main-head">
            <div className="ai-modes" role="tablist" aria-label="حالت پاسخ">
              {TUTOR_MODES.map((m) => (
                <button key={m.id} role="tab" aria-selected={mode === m.id} className={`mode-chip${mode === m.id ? ' active' : ''}`} onClick={() => setMode(m.id)} title={m.hint}>
                  {m.label}
                </button>
              ))}
            </div>
            <button className="icon-btn" onClick={() => setSettingsOpen(true)} aria-label="تنظیمات">
              <Icon name="settings" size={17} />
            </button>
          </div>

          <div className="chat-scroll" ref={scrollRef}>
            {(active?.messages ?? []).map((m, i) => (
              <div key={i} className={`chat-msg ${m.role === 'user' ? 'user' : 'tutor'}`}>
                <span className="chat-avatar">
                  {m.role === 'user' ? (state.name ? state.name.slice(0, 1) : '🙋') : <Icon name="robot" size={17} />}
                </span>
                <div className="chat-bubble">
                  {m.image && <img src={m.image} alt="تصویر مسئله" className="chat-image" />}
                  {m.role === 'user' ? (
                    <p className="chat-user-text">{m.text}</p>
                  ) : (
                    <>
                      <Markdown text={m.text} />
                      <div className="chat-meta">
                        <span className={`chat-provider${m.offline ? ' offline' : ''}`}>{m.provider ?? 'مربی هوشمند'}</span>
                        {!m.greeting && (
                          <span className="chat-actions">
                            <button className="chat-action" onClick={() => copyText(m.text, i)} title="کپی پاسخ">
                              <Icon name={copied === i ? 'check' : 'copy'} size={14} /> {copied === i ? 'کپی شد' : 'کپی'}
                            </button>
                            <button className="chat-action" onClick={() => speak(m.text)} title="خواندن پاسخ">
                              <Icon name="volume" size={14} /> بخوان
                            </button>
                          </span>
                        )}
                      </div>
                      {m.conceptId && (
                        <div className="chat-links">
                          <Link to={`/concept/${m.conceptId}`} className="chat-link">
                            <Icon name="book" size={14} /> درسنامه این مبحث
                          </Link>
                          <Link to={`/practice/${m.conceptId}`} className="chat-link">
                            <Icon name="target" size={14} /> تمرین این مبحث
                          </Link>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}

            {streaming && (
              <div className="chat-msg tutor">
                <span className="chat-avatar">
                  <Icon name="robot" size={17} />
                </span>
                <div className="chat-bubble streaming">
                  {streamText ? (
                    <>
                      <Markdown text={streamText} />
                      <span className="typing-caret" />
                    </>
                  ) : (
                    <span className="thinking">
                      <i />
                      <i />
                      <i /> در حال فکر کردن…
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="chat-error">
              <Icon name="bulb" size={15} /> {error}
            </div>
          )}

          <div className="chat-compose">
            {image && (
              <div className="compose-image">
                <img src={image} alt="پیوست" />
                <button aria-label="حذف تصویر" onClick={() => setImage(null)}>
                  <Icon name="close" size={14} />
                </button>
              </div>
            )}
            <div className="compose-row">
              <button className={`compose-btn${listening ? ' active' : ''}`} onClick={startListening} title="ورودی صوتی" aria-label="ورودی صوتی">
                <Icon name="mic" size={18} />
              </button>
              <button className="compose-btn" onClick={() => fileRef.current?.click()} title="پیوست عکس مسئله" aria-label="پیوست عکس">
                <Icon name="image" size={18} />
              </button>
              <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={onPickImage} />
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                placeholder="سؤالت را بنویس… مثلاً: معادله ۲x+۵=۱۳ را حل کن"
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(140, e.target.scrollHeight)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
              />
              {streaming ? (
                <button className="btn btn-ghost compose-send" onClick={stop}>
                  <Icon name="stop" size={16} /> توقف
                </button>
              ) : (
                <button className="btn btn-primary compose-send" onClick={() => send()} disabled={!input.trim() && !image}>
                  <Icon name="send" size={16} /> ارسال
                </button>
              )}
            </div>
            <div className="quick-questions">
              {QUICK_QUESTIONS.map((q) => (
                <button key={q} className="chip" onClick={() => send(q)} disabled={streaming}>
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        <aside className="ai-right">
          <section className="panel ai-plan-card">
            <h3>
              <Icon name="target" size={17} /> امروز چه بخوانم؟
            </h3>
            <ol className="plan-list">
              {plan.slice(0, 3).map((task, i) => (
                <li key={i} className="plan-item">
                  <span className="plan-icon">{task.icon}</span>
                  <div className="plan-body">
                    <h4>{task.title}</h4>
                    <small>⏱️ حدود {faNumber(task.minutes)} دقیقه</small>
                  </div>
                  <Link to={task.to} className="btn btn-ghost btn-sm">
                    شروع
                  </Link>
                </li>
              ))}
            </ol>
          </section>

          <section className="panel ai-plan-card">
            <h3>
              <Icon name="chart" size={17} /> نقاط نیازمند تمرین
            </h3>
            {weak.length ? (
              <ul className="diag-list">
                {weak.map((c) => {
                  const ch = CHAPTERS.find((x) => x.id === c.chapterId);
                  return (
                    <li key={c.id}>
                      <Link to={`/concept/${c.id}`}>{c.title}</Link>
                      <span style={{ color: ch?.color }}>{faNumber(Math.round(conceptMastery(state, c.id)))}٪</span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="muted small">هنوز تمرینی ثبت نکرده‌ای؛ با اولین تمرین، نقاط ضعفت اینجا ظاهر می‌شود.</p>
            )}
            <Link to="/practice/absolute-value" className="btn btn-ghost btn-sm btn-block">
              شروع تمرین تطبیقی
            </Link>
          </section>

          <section className="panel ai-plan-card ai-help-card">
            <h3>
              <Icon name="sparkles" size={17} /> چه بپرسم؟
            </h3>
            <ul className="ai-ideas">
              <li>«قدر مطلق را با مثال توضیح بده»</li>
              <li>«این معادله را گام‌به‌گام حل کن: ۳(x−۲)=۹»</li>
              <li>«تفاوت تشابه و هم‌نهشتی چیست؟»</li>
              <li>«۵ سؤال سخت از توان بده»</li>
            </ul>
          </section>
        </aside>
      </section>

      <AiSettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
