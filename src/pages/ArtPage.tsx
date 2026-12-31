import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { loadAiImage } from '../lib/ai';
import {
  GENERATORS,
  PALETTES,
  defaultParams,
  getGenerator,
  getPalette,
  makeThumb,
  renderMathArt,
} from '../lib/mathArt';
import { markToday, markVisited } from '../lib/store';
import { faNumber } from '../lib/grade';
import { PageHeader } from '../components/ui';
import { Icon } from '../components/Icon';

interface ArtItem {
  id: string;
  kind: 'local' | 'ai';
  url: string;
  prompt: string;
  label: string;
  date: number;
}

const PRESETS: Array<{ label: string; prompt: string }> = [
  { label: 'مارپیچ طلایی', prompt: 'golden ratio spiral, fibonacci geometry, nautilus shell, elegant mathematical art' },
  { label: 'تقارن هندسی', prompt: 'kaleidoscope of geometric symmetry, sacred geometry mandala, glowing lines' },
  { label: 'هندسه فضایی', prompt: 'floating platonic solids, cone pyramid sphere, 3d geometric shapes, studio lighting' },
  { label: 'موج سینوسی', prompt: 'sine wave and cosine curves, glowing neon graph on dark grid, mathematical visualization' },
  { label: 'فراکتال', prompt: 'infinite colorful fractal, mandelbrot set, intricate self similar patterns' },
  { label: 'کاشی‌کاری', prompt: 'islamic geometric tessellation, star pattern, intricate symmetry, rich colors' },
];

const STYLES: Array<{ id: string; label: string; prompt: string }> = [
  { id: 'neon', label: 'نئون', prompt: 'neon cyberpunk glowing, dark background' },
  { id: 'watercolor', label: 'آبرنگ', prompt: 'soft watercolor painting, paper texture' },
  { id: 'minimal', label: 'مینیمال', prompt: 'minimalist flat vector, clean background' },
  { id: '3d', label: 'سه‌بعدی', prompt: '3d render, octane, volumetric lighting' },
  { id: 'cosmic', label: 'کیهانی', prompt: 'cosmic nebula, deep space, starry sky' },
];

const SIZES: Array<{ id: string; label: string; width: number; height: number }> = [
  { id: 'square', label: 'مربع', width: 768, height: 768 },
  { id: 'portrait', label: 'عمودی', width: 768, height: 1024 },
  { id: 'landscape', label: 'افقی', width: 1024, height: 768 },
];

const LOCAL_SIZES = [768, 1024, 1280];

const GALLERY_KEY = 'mathkade:art:v2';
const LEGACY_KEY = 'mathkade:art:v1';

function loadGallery(): ArtItem[] {
  try {
    const raw = localStorage.getItem(GALLERY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ArtItem[];
      if (Array.isArray(parsed)) return parsed.slice(0, 14);
    }
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy) as Array<Partial<ArtItem>>;
      if (Array.isArray(parsed)) {
        return parsed
          .filter((x) => x && typeof x.url === 'string')
          .map((x, i) => ({
            id: x.id ?? `old${i}`,
            kind: 'ai' as const,
            url: x.url as string,
            prompt: x.prompt ?? '',
            label: x.label ?? 'اثر ریاضی',
            date: x.date ?? Date.now(),
          }))
          .slice(0, 14);
      }
    }
    return [];
  } catch {
    return [];
  }
}

function formatParams(genId: string, params: { a: number; b: number; c: number }): string {
  const gen = getGenerator(genId);
  return gen.params.map((p) => `${p.label}: ${faNumber(params[p.key])}`).join(' • ');
}

export default function ArtPage() {
  const [tab, setTab] = useState<'local' | 'ai'>('local');
  const [gallery, setGallery] = useState<ArtItem[]>(() => loadGallery());
  const [lightbox, setLightbox] = useState<ArtItem | null>(null);
  const [savedFlash, setSavedFlash] = useState(false);

  // offline algorithmic studio
  const [genId, setGenId] = useState(GENERATORS[0].id);
  const [paletteId, setPaletteId] = useState(PALETTES[0].id);
  const [params, setParams] = useState(() => defaultParams(GENERATORS[0].id));
  const [seed, setSeed] = useState(1234);
  const [localSize, setLocalSize] = useState(900);
  const [rendering, setRendering] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gen = useMemo(() => getGenerator(genId), [genId]);
  const palette = useMemo(() => getPalette(paletteId), [paletteId]);

  // online AI studio
  const [subject, setSubject] = useState(PRESETS[0].prompt);
  const [label, setLabel] = useState(PRESETS[0].label);
  const [style, setStyle] = useState(STYLES[0]);
  const [size, setSize] = useState(SIZES[0]);
  const [generating, setGenerating] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [current, setCurrent] = useState<ArtItem | null>(null);
  const [error, setError] = useState('');
  const reqRef = useRef(0);

  useEffect(() => {
    markVisited('art');
    markToday('art');
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(GALLERY_KEY, JSON.stringify(gallery.slice(0, 14)));
    } catch {
      // storage might be full
    }
  }, [gallery]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || tab !== 'local') return undefined;
    setRendering(true);
    const t = window.setTimeout(() => {
      canvas.width = localSize;
      canvas.height = localSize;
      renderMathArt(canvas, { genId, paletteId, params, seed });
      setRendering(false);
    }, 40);
    return () => window.clearTimeout(t);
  }, [genId, paletteId, params, seed, localSize, tab]);

  function pickGenerator(id: string) {
    setGenId(id);
    setParams(defaultParams(id));
  }

  function setParam(key: 'a' | 'b' | 'c', value: number) {
    setParams((prev) => ({ ...prev, [key]: value }));
  }

  function saveCanvasToGallery() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const thumb = makeThumb(canvas, 720);
    const item: ArtItem = {
      id: `l${Date.now()}`,
      kind: 'local',
      url: thumb,
      label: gen.label,
      prompt: `${formatParams(genId, params)} • رنگ: ${palette.label} • بذر: ${faNumber(seed)}`,
      date: Date.now(),
    };
    setGallery((prev) => [item, ...prev].slice(0, 14));
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1800);
  }

  function downloadCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `riyazikade-art-${genId}-${seed}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  const finalPrompt = useMemo(() => {
    const parts = [subject.trim() || PRESETS[0].prompt, style.prompt, 'mathematical art, high detail, beautiful composition, no text, no watermark'];
    return parts.join(', ');
  }, [subject, style]);

  async function generateAi() {
    if (generating) return;
    setError('');
    setGenerating(true);
    setAttempt(1);
    setCurrent(null);
    const reqId = ++reqRef.current;
    try {
      const url = await loadAiImage(finalPrompt, {
        width: size.width,
        height: size.height,
        seed: Math.floor(Math.random() * 1_000_000),
        onAttempt: (n) => {
          if (reqRef.current === reqId) setAttempt(n);
        },
      });
      if (reqRef.current !== reqId) return;
      setCurrent({ id: `a${Date.now()}`, kind: 'ai', url, prompt: finalPrompt, label: label || 'اثر ریاضی', date: Date.now() });
    } catch {
      if (reqRef.current !== reqId) return;
      setError(
        'سرویس تصویرسازی رایگان الان شلوغ است یا سهمیه‌اش تمام شده (سه بار تلاش شد). چند دقیقه بعد دوباره امتحان کن، یا از تب «هنر الگوریتمی» استفاده کن که آفلاین و در لحظه و بدون خطا تصویر می‌سازد.'
      );
    } finally {
      if (reqRef.current === reqId) setGenerating(false);
    }
  }

  function saveAiToGallery(item: ArtItem) {
    setGallery((prev) => (prev.some((g) => g.url === item.url) ? prev : [item, ...prev].slice(0, 14)));
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1800);
  }

  async function downloadAi(item: ArtItem) {
    try {
      const res = await fetch(item.url);
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = `riyazikade-art-${item.id}.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
    } catch {
      window.open(item.url, '_blank', 'noopener');
    }
  }

  function downloadItem(item: ArtItem) {
    if (item.kind === 'ai') {
      downloadAi(item);
      return;
    }
    const a = document.createElement('a');
    a.href = item.url;
    a.download = `riyazikade-art-${item.id}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  return (
    <div className="page art-page">
      <PageHeader
        title="کارگاه هنر ریاضی"
        subtitle="از دل ریاضی تصویر بساز: **هنر الگوریتمی** (برخال، مارپیچ طلایی، منحنی لیساژو، درخت فیثاغورس و…) که آفلاین و در لحظه روی دستگاهت رسم می‌شود، یا تصویرسازی با **هوش مصنوعی**."
        icon={<Icon name="palette" size={26} />}
        color="#f472b6"
      />

      <div className="art-tabs">
        <button className={`art-tab${tab === 'local' ? ' active' : ''}`} onClick={() => setTab('local')}>
          <Icon name="sparkles" size={17} />
          <span>
            <b>هنر الگوریتمی</b>
            <small>آفلاین • فوری • بدون خطا</small>
          </span>
          <em>پیشنهادی</em>
        </button>
        <button className={`art-tab${tab === 'ai' ? ' active' : ''}`} onClick={() => setTab('ai')}>
          <Icon name="wand" size={17} />
          <span>
            <b>تصویر با هوش مصنوعی</b>
            <small>آنلاین • سرویس رایگان (ممکن است شلوغ باشد)</small>
          </span>
        </button>
      </div>

      {tab === 'local' ? (
        <div className="art-grid">
          <section className="panel art-controls">
            <div className="form-row">
              <label>الگوریتم ریاضی</label>
              <div className="art-gen-grid">
                {GENERATORS.map((g) => (
                  <button key={g.id} className={`art-gen-card${genId === g.id ? ' active' : ''}`} onClick={() => pickGenerator(g.id)}>
                    <b>{g.label}</b>
                    <small dir="ltr">{g.tag}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="art-info">
              <p>{gen.desc}</p>
            </div>

            <div className="form-row">
              <label>پالت رنگ</label>
              <div className="art-swatches">
                {PALETTES.map((p) => (
                  <button
                    key={p.id}
                    className={`art-swatch${paletteId === p.id ? ' active' : ''}`}
                    title={p.label}
                    onClick={() => setPaletteId(p.id)}
                  >
                    <span className="art-swatch-colors">
                      {p.colors.slice(0, 4).map((c) => (
                        <i key={c} style={{ background: c }} />
                      ))}
                    </span>
                    <small>{p.label}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="art-sliders">
              {gen.params.map((pd) => (
                <div key={pd.key} className="art-slider-row">
                  <div className="art-slider-head">
                    <label htmlFor={`art-param-${pd.key}`}>{pd.label}</label>
                    <span>{faNumber(params[pd.key])}</span>
                  </div>
                  <input
                    id={`art-param-${pd.key}`}
                    type="range"
                    min={pd.min}
                    max={pd.max}
                    step={pd.step}
                    value={params[pd.key]}
                    onChange={(e) => setParam(pd.key, Number(e.target.value))}
                  />
                </div>
              ))}
            </div>

            <div className="chip-group">
              <span className="muted small">اندازه تصویر:</span>
              <div className="chip-wrap">
                {LOCAL_SIZES.map((s) => (
                  <button key={s} className={`chip${localSize === s ? ' active' : ''}`} onClick={() => setLocalSize(s)}>
                    {faNumber(s)}×{faNumber(s)}
                  </button>
                ))}
              </div>
            </div>

            <div className="art-workshop-actions">
              <button className="btn btn-primary btn-lg" onClick={() => setSeed(Math.floor(Math.random() * 1_000_000))}>
                <Icon name="wand" size={18} /> تصادفی بساز
              </button>
              <button className="btn btn-ghost" onClick={() => setSeed((s) => (s + 1) % 1_000_000)}>
                <Icon name="refresh" size={16} /> تغییر بذر
              </button>
            </div>
            <p className="muted small">این تصویرها با ریاضی ساخته می‌شوند (بدون اینترنت و بدون سهمیه)؛ اسلایدرها را تغییر بده و نتیجه را در لحظه ببین.</p>
          </section>

          <section className="panel art-stage">
            <div className="art-canvas-wrap">
              <canvas ref={canvasRef} className="art-canvas" width={localSize} height={localSize} aria-label={`تصویر ${gen.label}`} />
              {rendering && (
                <div className="art-render-badge">
                  <div className="orbit-loader">
                    <span />
                    <span />
                    <span />
                  </div>
                  در حال رسم…
                </div>
              )}
            </div>
            <div className="art-result-bar">
              <div className="art-result-meta">
                <b>{gen.label}</b>
                <small>{formatParams(genId, params)} • {palette.label}</small>
              </div>
              <div className="art-result-actions">
                <button className="btn btn-primary btn-sm" onClick={saveCanvasToGallery}>
                  <Icon name={savedFlash ? 'check' : 'star'} size={15} /> {savedFlash ? 'ذخیره شد' : 'ذخیره در گالری'}
                </button>
                <button className="btn btn-ghost btn-sm" onClick={downloadCanvas}>
                  <Icon name="download" size={15} /> دانلود PNG
                </button>
              </div>
            </div>
          </section>
        </div>
      ) : (
        <div className="art-grid">
          <section className="panel art-controls">
            <div className="form-row">
              <label htmlFor="art-subject">چه تصویری بسازیم؟</label>
              <textarea
                id="art-subject"
                rows={3}
                dir="auto"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setLabel('');
                }}
                placeholder="مثلاً: golden ratio spiral in nature"
              />
            </div>

            <div className="chip-group">
              <span className="muted small">موضوع‌های آماده:</span>
              <div className="chip-wrap">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    className={`chip${subject === p.prompt ? ' active' : ''}`}
                    onClick={() => {
                      setSubject(p.prompt);
                      setLabel(p.label);
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="chip-group">
              <span className="muted small">سبک:</span>
              <div className="chip-wrap">
                {STYLES.map((s) => (
                  <button key={s.id} className={`chip${style.id === s.id ? ' active' : ''}`} onClick={() => setStyle(s)}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="chip-group">
              <span className="muted small">اندازه:</span>
              <div className="chip-wrap">
                {SIZES.map((s) => (
                  <button key={s.id} className={`chip${size.id === s.id ? ' active' : ''}`} onClick={() => setSize(s)}>
                    {s.label} ({faNumber(s.width)}×{faNumber(s.height)})
                  </button>
                ))}
              </div>
            </div>

            <button className="btn btn-primary btn-lg btn-block" onClick={generateAi} disabled={generating}>
              <Icon name={generating ? 'clock' : 'wand'} size={18} /> {generating ? `در حال نقاشی… (تلاش ${faNumber(attempt)} از ۳)` : 'بساز!'}
            </button>
            <p className="muted small">
              تصویرسازی هوش مصنوعی با سرویس رایگان Pollinations انجام می‌شود و ممکن است ۱۰ تا ۴۰ ثانیه طول بکشد یا گاهی شلوغ باشد؛ در صورت خطا خودکار سه بار تلاش می‌شود.
            </p>
          </section>

          <section className="panel art-stage">
            {generating ? (
              <div className="art-loading">
                <div className="art-shimmer" style={{ aspectRatio: `${size.width} / ${size.height}` }}>
                  <div className="orbit-loader large">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
                <p>هوش مصنوعی دارد تصویر را نقاشی می‌کند… (تلاش {faNumber(attempt)} از ۳)</p>
              </div>
            ) : current ? (
              <div className="art-result">
                <img src={current.url} alt={current.label} className="art-image" />
                <div className="art-result-bar">
                  <div className="art-result-meta">
                    <b>{current.label}</b>
                    <small dir="auto">{current.prompt.slice(0, 90)}…</small>
                  </div>
                  <div className="art-result-actions">
                    <button className="btn btn-primary btn-sm" onClick={() => saveAiToGallery(current)}>
                      <Icon name={savedFlash ? 'check' : 'star'} size={15} /> {savedFlash ? 'ذخیره شد' : 'ذخیره در گالری'}
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={generateAi}>
                      <Icon name="refresh" size={15} /> دوباره بساز
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => downloadAi(current)}>
                      <Icon name="download" size={15} /> دانلود
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="empty-state compact art-empty">
                <div className="empty-illustration">
                  <Icon name="palette" size={34} />
                </div>
                <h3>بوم نقاشی هوش مصنوعی آماده است</h3>
                <p>یک موضوع انتخاب کن یا بنویس و دکمه «بساز!» را بزن. اگر سرویس رایگان شلوغ بود، تب «هنر الگوریتمی» همیشه و بدون اینترنت کار می‌کند.</p>
              </div>
            )}
            {error && (
              <div className="chat-error">
                <Icon name="bulb" size={15} /> {error}
              </div>
            )}
          </section>
        </div>
      )}

      <section className="panel">
        <div className="section-head compact">
          <div>
            <h2>
              <Icon name="image" size={18} /> گالری آثار من
            </h2>
            <p>تصویرهایی که ذخیره کرده‌ای؛ روی هرکدام بزن تا بزرگ ببینی و دانلود کنی.</p>
          </div>
          {gallery.length > 0 && (
            <button className="btn btn-ghost btn-sm" onClick={() => setGallery([])}>
              <Icon name="trash" size={14} /> پاک کردن گالری
            </button>
          )}
        </div>
        {gallery.length ? (
          <div className="art-gallery">
            {gallery.map((g) => (
              <button key={g.id} className="art-thumb" onClick={() => setLightbox(g)}>
                <img src={g.url} alt={g.label} loading="lazy" />
                <span>
                  {g.kind === 'local' ? '🎨 ' : '🤖 '}
                  {g.label}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <p className="muted small">هنوز تصویری ذخیره نکرده‌ای. یک الگوریتم را انتخاب کن و روی «ذخیره در گالری» بزن!</p>
        )}
      </section>

      <div className="panel ai-inline-cta">
        <div>
          <h3>می‌خواهی تصویرها را در ارائه استفاده کنی؟</h3>
          <p>حالت ارائه، اسلایدهای آماده دفاع از پروژه را تمام‌صفحه نمایش می‌دهد.</p>
        </div>
        <div className="ai-inline-cta-actions">
          <Link to="/present" className="btn btn-primary">
            <Icon name="presentation" size={16} /> حالت ارائه
          </Link>
          <Link to="/functions" className="btn btn-ghost">
            <Icon name="chart" size={16} /> کاوشگر معادله خط
          </Link>
        </div>
      </div>

      {lightbox && (
        <div className="modal-backdrop" onClick={() => setLightbox(null)}>
          <div className="modal-card art-lightbox" onClick={(e) => e.stopPropagation()}>
            <img src={lightbox.url} alt={lightbox.label} />
            <div className="art-lightbox-bar">
              <div>
                <b>{lightbox.label}</b>
                <small dir="auto">{lightbox.prompt}</small>
              </div>
              <div className="art-result-actions">
                <button className="btn btn-primary btn-sm" onClick={() => downloadItem(lightbox)}>
                  <Icon name="download" size={15} /> دانلود
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setGallery((prev) => prev.filter((x) => x.id !== lightbox.id));
                    setLightbox(null);
                  }}
                >
                  <Icon name="trash" size={15} /> حذف
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => setLightbox(null)}>
                  <Icon name="close" size={15} /> بستن
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
