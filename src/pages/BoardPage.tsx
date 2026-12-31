import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { aiChat, withPersianGuard } from '../lib/ai';
import { markVisited } from '../lib/store';
import { Markdown, stripMathForSpeech } from '../components/Markdown';
import { PageHeader } from '../components/ui';
import { Icon } from '../components/Icon';

const W = 1200;
const H = 720;

const COLORS = ['#1e293b', '#2563eb', '#dc2626', '#059669', '#7c3aed', '#db2777'];

const BOARD_SYSTEM = withPersianGuard(
  [
    'تو «معلم تصحیح‌کننده هوشمند ریاضی‌کده» هستی؛ معلم ریاضی پایه نهم فارسی‌زبان.',
    'دانش‌آموز یک نوشته یا رسم دست‌نویس روی تخته فرستاده است. تصویر را با دقت بخوان.',
    'ساختار پاسخ:',
    '## آنچه روی تخته می‌بینم (بازنویسی دقیق نوشته‌ها و معادله‌ها)',
    '## بررسی درستی (مرحله‌به‌مرحله؛ اگر اشکالی هست دقیقاً کجا)',
    '## راهنمایی یا ادامه راه‌حل',
    'فقط از محتوای کتاب ریاضی پایه نهم ایران استفاده کن؛ مباحث خارج از کتاب مثل معادله درجه دوم و دلتا، قضیه باقیمانده، اتحاد مکعب، توان کسری، عکس نقیض، خط‌های عمود و مساحت جانبی مخروط را به کار نبر.',
    'ریاضی را با LaTeX داخل $...$ و $$...$$ بنویس. اگر تصویر خوانا نیست صادقانه بگو چه بخشی خوانا نیست.',
  ].join('\n')
);

const AI_PRESETS = [
  'این راه‌حل را بررسی کن؛ درست است؟',
  'جای اشکال کارم کجاست؟',
  'ادامه این حل را برایم بنویس.',
  'رسم من چه ویژگی هندسی‌ای دارد؟',
];

export default function BoardPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const drawing = useRef(false);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const undoStack = useRef<ImageData[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const answerRef = useRef<HTMLDivElement>(null);

  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(4);
  const [tool, setTool] = useState<'pen' | 'highlighter' | 'eraser'>('pen');
  const [grid, setGrid] = useState(true);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState('');
  const [hasInk, setHasInk] = useState(false);
  const [undoCount, setUndoCount] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    markVisited('board');
    return () => abortRef.current?.abort();
  }, []);

  useEffect(() => {
    if (streaming && answerRef.current) answerRef.current.scrollTop = answerRef.current.scrollHeight;
  }, [answer, streaming]);

  const pos = useCallback((e: PointerEvent | ReactPointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const configure = () => {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        ctx.lineWidth = Math.max(16, size * 4);
      } else if (tool === 'highlighter') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.32;
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = Math.max(14, size * 4);
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.strokeStyle = color;
        ctx.lineWidth = size;
      }
    };

    const down = (e: PointerEvent) => {
      e.preventDefault();
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      drawing.current = true;
      lastPoint.current = pos(e);
      configure();
      ctx.beginPath();
      ctx.arc(lastPoint.current.x, lastPoint.current.y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fillStyle = tool === 'eraser' ? 'rgba(0,0,0,1)' : tool === 'highlighter' ? 'rgba(250,204,21,0.32)' : color;
      ctx.fill();
      setHasInk(true);
    };

    const move = (e: PointerEvent) => {
      if (!drawing.current || !lastPoint.current) return;
      e.preventDefault();
      const p = pos(e);
      configure();
      ctx.beginPath();
      ctx.moveTo(lastPoint.current.x, lastPoint.current.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      lastPoint.current = p;
    };

    const up = (e: PointerEvent) => {
      if (!drawing.current) return;
      drawing.current = false;
      lastPoint.current = null;
      const snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
      undoStack.current = [...undoStack.current.slice(-11), snapshot];
      setUndoCount(undoStack.current.length);
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', up);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('pointerleave', up);
    };
  }, [tool, color, size, pos]);

  function undo() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const prev = undoStack.current.pop();
    setUndoCount(undoStack.current.length);
    if (prev) {
      ctx.putImageData(prev, 0, 0);
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasInk(false);
  }

  function clearBoard() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    undoStack.current = [];
    setUndoCount(0);
    setHasInk(false);
  }

  function composite(): HTMLCanvasElement {
    const canvas = canvasRef.current;
    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    const ctx = out.getContext('2d');
    if (!ctx) return out;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(100,116,139,0.16)';
    ctx.lineWidth = 1;
    for (let x = 40; x < W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 40; y < H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    if (canvas) ctx.drawImage(canvas, 0, 0);
    return out;
  }

  function download() {
    const out = composite();
    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = `riyazikade-board-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function askAi(preset?: string) {
    if (streaming) return;
    if (!hasInk) {
      setError('اول چیزی روی تخته بنویس یا رسم کن، بعد از هوش مصنوعی بپرس.');
      return;
    }
    const q = (preset ?? question).trim();
    setError('');
    setAnswer('');
    setStreaming(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const dataUrl = composite().toDataURL('image/jpeg', 0.85);
      const result = await aiChat(
        [
          { role: 'system', content: BOARD_SYSTEM },
          { role: 'user', content: q || 'این نوشته و رسم من را بررسی کن و راهنمایی‌ام کن.' },
        ],
        { signal: ctrl.signal, imageDataUrl: dataUrl, maxTokens: 1600, onDelta: (_d, full) => setAnswer(full) }
      );
      setAnswer(result.text);
    } catch (err) {
      const aborted = err instanceof DOMException && err.name === 'AbortError';
      if (!aborted) {
        setError(
          'بررسی تصویری هوشمند در این لحظه در دسترس نبود (سرویس رایگان بینایی سهمیه‌اش تمام شده یا اینترنت قطع است). چند دقیقه بعد دوباره امتحان کن، متن نوشته‌ات را در «مربی هوشمند» بفرست، یا در تنظیمات هوش مصنوعی کلید Gemini را وارد کن که تصویر را می‌خواند.'
        );
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
    }
  }

  function speak() {
    if (!answer || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(stripMathForSpeech(answer));
    u.lang = 'fa-IR';
    window.speechSynthesis.speak(u);
  }

  async function copyAnswer() {
    try {
      await navigator.clipboard.writeText(answer);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  }

  return (
    <div className="page board-page">
      <PageHeader
        title="تخته هوشمند"
        subtitle="با قلم یا انگشت روی تخته بنویس و رسم کن؛ سپس از **هوش مصنوعی رایگان** بخواه راه‌حلت را بررسی کند، اشکالت را پیدا کند و ادامه راه‌حل را نشان بدهد."
        icon={<Icon name="pen" size={26} />}
        color="#f59e0b"
      />

      <div className="board-layout">
        <section className="panel board-panel">
          <div className="board-toolbar">
            <div className="board-colors">
              {COLORS.map((c) => (
                <button
                  key={c}
                  className={`board-color${color === c && tool === 'pen' ? ' active' : ''}`}
                  style={{ background: c }}
                  aria-label={`رنگ ${c}`}
                  onClick={() => {
                    setColor(c);
                    setTool('pen');
                  }}
                />
              ))}
            </div>
            <div className="board-tools">
              <button className={`tool-btn${tool === 'pen' ? ' active' : ''}`} onClick={() => setTool('pen')} title="قلم">
                <Icon name="pen" size={17} /> قلم
              </button>
              <button className={`tool-btn${tool === 'highlighter' ? ' active' : ''}`} onClick={() => setTool('highlighter')} title="ماژیک">
                <Icon name="wand" size={17} /> ماژیک
              </button>
              <button className={`tool-btn${tool === 'eraser' ? ' active' : ''}`} onClick={() => setTool('eraser')} title="پاک‌کن">
                <Icon name="eraser" size={17} /> پاک‌کن
              </button>
              <label className="board-size">
                ضخامت
                <input type="range" min={2} max={14} value={size} onChange={(e) => setSize(Number(e.target.value))} />
              </label>
            </div>
            <div className="board-tools">
              <button className="tool-btn" onClick={undo} disabled={!hasInk && undoCount === 0} title="واگرد">
                <Icon name="undo" size={17} /> واگرد
              </button>
              <button className={`tool-btn${grid ? ' active' : ''}`} onClick={() => setGrid((g) => !g)} title="شبکه">
                <Icon name="layers" size={17} /> شبکه
              </button>
              <button className="tool-btn" onClick={clearBoard} title="پاک کردن همه">
                <Icon name="trash" size={17} /> پاک
              </button>
              <button className="tool-btn" onClick={download} title="ذخیره تصویر">
                <Icon name="download" size={17} /> ذخیره
              </button>
            </div>
          </div>

          <div ref={wrapRef} className={`board-canvas-wrap${grid ? ' with-grid' : ''}`}>
            <canvas ref={canvasRef} className="board-canvas" />
            {!hasInk && (
              <div className="board-hint">
                <Icon name="pen" size={22} />
                <span>اینجا بنویس یا رسم کن… مثلاً معادله را حل کن و بعد از هوش مصنوعی بخواه بررسی‌اش کند.</span>
              </div>
            )}
          </div>
        </section>

        <section className="panel board-ai-panel">
          <div className="solver-answer-head">
            <h2>
              <Icon name="brain" size={18} /> بررسی هوشمند
            </h2>
            {answer && !streaming && (
              <div className="solver-answer-actions">
                <button className="chat-action" onClick={copyAnswer}>
                  <Icon name={copied ? 'check' : 'copy'} size={14} /> {copied ? 'کپی شد' : 'کپی'}
                </button>
                <button className="chat-action" onClick={speak}>
                  <Icon name="volume" size={14} /> بخوان
                </button>
              </div>
            )}
          </div>

          <div className="form-row">
            <label htmlFor="board-question">سؤالت از هوش مصنوعی (اختیاری)</label>
            <textarea
              id="board-question"
              rows={2}
              value={question}
              placeholder="مثلاً: این معادله را درست حل کرده‌ام؟"
              onChange={(e) => setQuestion(e.target.value)}
            />
          </div>
          <div className="chip-wrap">
            {AI_PRESETS.map((p) => (
              <button key={p} className="chip" onClick={() => askAi(p)} disabled={streaming}>
                {p}
              </button>
            ))}
          </div>
          <div className="solver-actions">
            <button className="btn btn-primary" onClick={() => askAi()} disabled={streaming || !hasInk}>
              <Icon name={streaming ? 'clock' : 'sparkles'} size={16} /> {streaming ? 'در حال بررسی…' : 'بررسی با هوش مصنوعی'}
            </button>
            {streaming && (
              <button className="btn btn-ghost" onClick={() => abortRef.current?.abort()}>
                <Icon name="stop" size={15} /> توقف
              </button>
            )}
          </div>

          {error && (
            <div className="chat-error">
              <Icon name="bulb" size={15} /> {error}
            </div>
          )}

          <div className="board-answer" ref={answerRef}>
            {answer ? (
              <>
                <Markdown text={answer} />
                {streaming && <span className="typing-caret" />}
              </>
            ) : streaming ? (
              <div className="solver-loading">
                <div className="orbit-loader">
                  <span />
                  <span />
                  <span />
                </div>
                <p>هوش مصنوعی دارد تخته‌ات را می‌خواند و بررسی می‌کند…</p>
              </div>
            ) : (
              <div className="empty-state compact">
                <div className="empty-illustration">
                  <Icon name="pen" size={28} />
                </div>
                <h3>نوشته‌ات را بررسی می‌کنم</h3>
                <p>روی تخته بنویس یا رسم کن، بعد دکمه «بررسی با هوش مصنوعی» را بزن.</p>
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="panel ai-inline-cta">
        <div>
          <h3>سؤالی داری که روی تخته جا نمی‌شود؟</h3>
          <p>در چت با مربی هوشمند گفتگو کن یا عکس مسئله را به حل‌کننده بده.</p>
        </div>
        <div className="ai-inline-cta-actions">
          <Link to="/solver" className="btn btn-primary">
            <Icon name="camera" size={16} /> حل‌کننده سؤال
          </Link>
          <Link to="/ai" className="btn btn-ghost">
            <Icon name="chat" size={16} /> گفتگو با مربی
          </Link>
        </div>
      </div>
    </div>
  );
}
