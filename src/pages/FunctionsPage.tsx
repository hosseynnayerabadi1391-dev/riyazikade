import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { markToday, markVisited } from '../lib/store';
import { faNumber } from '../lib/grade';
import { MathBlock } from '../lib/math';
import { PageHeader } from '../components/ui';
import { Icon } from '../components/Icon';

type LineType = 'origin' | 'linear';

interface ParamDef {
  key: 'a' | 'b';
  label: string;
  min: number;
  max: number;
  step: number;
  def: number;
}

interface LineDef {
  id: LineType;
  label: string;
  tag: string;
  desc: string;
  params: ParamDef[];
  evalAt: (x: number, p: { a: number; b: number }) => number;
  formulaTex: (p: { a: number; b: number }) => string;
  readouts: (p: { a: number; b: number }) => Array<{ label: string; value: string }>;
  tableX: (p: { a: number; b: number }) => number[];
}

function fmt(v: number): string {
  if (!Number.isFinite(v)) return '—';
  const r = Math.round(v * 100) / 100;
  return faNumber(String(r));
}

function signed(v: number): string {
  const r = Math.round(v * 100) / 100;
  if (r === 0) return '';
  return r > 0 ? `+ ${faNumber(String(r))}` : `- ${faNumber(String(Math.abs(r)))}`;
}

function coefTerm(v: number, varPart: string): string {
  const r = Math.round(v * 100) / 100;
  if (r === 0) return '';
  const abs = Math.abs(r);
  const num = abs === 1 && varPart ? '' : faNumber(String(abs));
  return `${r < 0 ? '-' : ''}${num}${varPart}`;
}

const DEFS: LineDef[] = [
  {
    id: 'linear',
    label: 'خط با معادله y = ax + b',
    tag: 'y = ax + b',
    desc: 'نمودار معادله خط به صورت y = ax + b یک خط راست است؛ a شیب خط و b عرض از مبدأ (محل برخورد با محور yها) است.',
    params: [
      { key: 'a', label: 'شیب (a)', min: -5, max: 5, step: 0.5, def: 1.5 },
      { key: 'b', label: 'عرض از مبدأ (b)', min: -8, max: 8, step: 0.5, def: -2 },
    ],
    evalAt: (x, p) => p.a * x + p.b,
    formulaTex: (p) => `y = ${coefTerm(p.a, 'x') || '0'} ${signed(p.b)}`.trim(),
    readouts: (p) => {
      const out: Array<{ label: string; value: string }> = [];
      out.push({ label: 'شیب خط (a)', value: fmt(p.a) });
      out.push({ label: 'عرض از مبدأ (b)', value: fmt(p.b) });
      out.push({ label: 'نقطه برخورد با محور yها', value: `(${fmt(0)} ، ${fmt(p.b)})` });
      out.push({ label: 'محل برخورد با محور xها', value: Math.abs(p.a) < 1e-9 ? (Math.abs(p.b) < 1e-9 ? 'کل محور xها' : 'ندارد') : `(${fmt(-p.b / p.a)} ، ${fmt(0)})` });
      out.push({ label: 'وضعیت خط', value: p.a > 0 ? 'صعودی (با افزایش x، y زیاد می‌شود)' : p.a < 0 ? 'نزولی (با افزایش x، y کم می‌شود)' : 'افقی (شیب صفر)' });
      return out;
    },
    tableX: () => [-4, -3, -2, -1, 0, 1, 2, 3, 4],
  },
  {
    id: 'origin',
    label: 'خط گذرنده از مبدأ',
    tag: 'y = ax',
    desc: 'در معادله y = ax عدد a شیب خط است و چون b = 0 است، خط از مبدأ مختصات می‌گذرد.',
    params: [{ key: 'a', label: 'شیب (a)', min: -5, max: 5, step: 0.5, def: 1 }],
    evalAt: (x, p) => p.a * x,
    formulaTex: (p) => `y = ${coefTerm(p.a, 'x') || '0'}`.trim(),
    readouts: (p) => {
      const out: Array<{ label: string; value: string }> = [];
      out.push({ label: 'شیب خط (a)', value: fmt(p.a) });
      out.push({ label: 'عرض از مبدأ (b)', value: fmt(0) });
      out.push({ label: 'نقطه برخورد با محور yها', value: `(${fmt(0)} ، ${fmt(0)})` });
      out.push({ label: 'نقطه برخورد با محور xها', value: `(${fmt(0)} ، ${fmt(0)})` });
      out.push({ label: 'وضعیت خط', value: p.a > 0 ? 'صعودی (با افزایش x، y زیاد می‌شود)' : p.a < 0 ? 'نزولی (با افزایش x، y کم می‌شود)' : 'افقی (شیب صفر)' });
      return out;
    },
    tableX: () => [-4, -3, -2, -1, 0, 1, 2, 3, 4],
  },
];

function getDef(id: LineType): LineDef {
  return DEFS.find((d) => d.id === id) ?? DEFS[0];
}

function defaultParams(def: LineDef): { a: number; b: number } {
  const out = { a: 0, b: 0 };
  for (const p of def.params) out[p.key] = p.def;
  return out;
}

const VIEW = 10; // x and y from -10 to 10
const X_MIN = -10;
const X_MAX = 10;
const Y_MIN = -10;
const Y_MAX = 10;

function drawGraph(canvas: HTMLCanvasElement, def: LineDef, params: { a: number; b: number }, showTable: boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  const toX = (x: number) => ((x - X_MIN) / (X_MAX - X_MIN)) * W;
  const toY = (y: number) => H - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * H;
  ctx.clearRect(0, 0, W, H);
  // background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(1, '#f4f8ff');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // grid
  ctx.lineWidth = 1;
  for (let x = X_MIN; x <= X_MAX; x++) {
    ctx.beginPath();
    ctx.moveTo(toX(x), 0);
    ctx.lineTo(toX(x), H);
    ctx.strokeStyle = x === 0 ? '#94a3b8' : x % 5 === 0 ? '#cbd5e1' : '#e9eef7';
    ctx.lineWidth = x === 0 ? 2 : 1;
    ctx.stroke();
  }
  for (let y = Y_MIN; y <= Y_MAX; y++) {
    ctx.beginPath();
    ctx.moveTo(0, toY(y));
    ctx.lineTo(W, toY(y));
    ctx.strokeStyle = y === 0 ? '#94a3b8' : y % 5 === 0 ? '#cbd5e1' : '#e9eef7';
    ctx.lineWidth = y === 0 ? 2 : 1;
    ctx.stroke();
  }
  // arrows
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.moveTo(W - 2, toY(0));
  ctx.lineTo(W - 14, toY(0) - 6);
  ctx.lineTo(W - 14, toY(0) + 6);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(toX(0), 2);
  ctx.lineTo(toX(0) - 6, 14);
  ctx.lineTo(toX(0) + 6, 14);
  ctx.closePath();
  ctx.fill();
  // axis labels
  ctx.fillStyle = '#475569';
  ctx.font = '600 15px Vazirmatn, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('x', W - 22, toY(0) + 22);
  ctx.fillText('y', toX(0) + 10, 20);
  ctx.font = '500 12px Vazirmatn, sans-serif';
  ctx.fillStyle = '#94a3b8';
  for (let x = X_MIN + 2; x <= X_MAX - 2; x += 2) {
    if (x === 0) continue;
    ctx.fillText(String(x), toX(x) - 5, Math.min(H - 6, Math.max(14, toY(0) + 16)));
  }
  for (let y = Y_MIN + 2; y <= Y_MAX - 2; y += 2) {
    if (y === 0) continue;
    ctx.fillText(String(y), Math.min(W - 22, Math.max(6, toX(0) + 6)), toY(y) + 4);
  }

  // curve
  ctx.save();
  ctx.beginPath();
  let started = false;
  const steps = 900;
  for (let i = 0; i <= steps; i++) {
    const x = X_MIN + (i / steps) * (X_MAX - X_MIN);
    const y = def.evalAt(x, params);
    if (!Number.isFinite(y) || y < Y_MIN - 2 || y > Y_MAX + 2) {
      started = false;
      continue;
    }
    const px = toX(x);
    const py = toY(y);
    if (!started) {
      ctx.moveTo(px, py);
      started = true;
    } else {
      ctx.lineTo(px, py);
    }
  }
  const stroke = ctx.createLinearGradient(0, 0, W, H);
  stroke.addColorStop(0, '#2563eb');
  stroke.addColorStop(1, '#8b5cf6');
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(37, 99, 235, 0.35)';
  ctx.shadowBlur = 12;
  ctx.stroke();
  ctx.restore();

  // integer sample dots
  if (showTable) {
    const xs = def.tableX(params).filter((x) => Number.isInteger(x));
    for (const x of xs) {
      const y = def.evalAt(x, params);
      if (!Number.isFinite(y) || y < Y_MIN || y > Y_MAX) continue;
      ctx.beginPath();
      ctx.arc(toX(x), toY(y), 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#2563eb';
      ctx.stroke();
    }
  }

  // y-intercept marker
  const yInt = params.b;
  if (yInt >= Y_MIN && yInt <= Y_MAX) {
    ctx.beginPath();
    ctx.arc(toX(0), toY(yInt), 6, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export default function FunctionsPage() {
  const [type, setType] = useState<LineType>('linear');
  const [params, setParams] = useState(() => defaultParams(DEFS[0]));
  const [showTable, setShowTable] = useState(true);
  const [animating, setAnimating] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number | null>(null);
  const def = useMemo(() => getDef(type), [type]);

  useEffect(() => {
    markVisited('functions');
    markToday('functions');
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) drawGraph(canvas, def, params, showTable);
  }, [def, params, showTable]);

  function pickType(id: LineType) {
    stopAnim();
    setType(id);
    setParams(defaultParams(getDef(id)));
  }

  function setParam(key: 'a' | 'b', value: number) {
    setParams((prev) => ({ ...prev, [key]: value }));
  }

  function stopAnim() {
    if (animRef.current) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }
    setAnimating(false);
  }

  function animate() {
    if (animating) {
      stopAnim();
      return;
    }
    const target = def.params[0];
    if (!target) return;
    setAnimating(true);
    const start = performance.now();
    const base = params;
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const span = (target.max - target.min) / 2;
      const mid = (target.max + target.min) / 2;
      const value = Math.round((mid + span * Math.sin(t * 1.4)) / target.step) * target.step;
      setParams({ ...base, [target.key]: value });
      if (t > 9) {
        animRef.current = null;
        setAnimating(false);
        return;
      }
      animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
  }

  const readouts = useMemo(() => def.readouts(params), [def, params]);
  const table = useMemo(() => {
    return def.tableX(params).map((x) => ({ x, y: def.evalAt(x, params) }));
  }, [def, params]);
  const formula = def.formulaTex(params);

  return (
    <div className="page functions-page">
      <PageHeader
        title="کاوشگر معادله خط"
        subtitle="با جابه‌جایی اسلایدرها، خط را زنده روی صفحه مختصات تغییر بده و اثر شیب و عرض از مبدأ را ببین — **y = ax و y = ax + b**."
        icon={<Icon name="chart" size={26} />}
        color="#2563eb"
      />

      <div className="fn-layout">
        <section className="panel fn-controls">
          <div className="form-row">
            <label>نوع معادله</label>
            <div className="fn-type-grid">
              {DEFS.map((d) => (
                <button key={d.id} className={`fn-type-card${type === d.id ? ' active' : ''}`} onClick={() => pickType(d.id)}>
                  <b>{d.label}</b>
                  <small dir="ltr">{d.tag}</small>
                </button>
              ))}
            </div>
          </div>

          <div className="art-info">
            <p>{def.desc}</p>
          </div>

          <div className="art-sliders">
            {def.params.map((pd) => (
              <div key={pd.key} className="art-slider-row">
                <div className="art-slider-head">
                  <label htmlFor={`fn-param-${pd.key}`}>{pd.label}</label>
                  <span>{fmt(params[pd.key])}</span>
                </div>
                <input
                  id={`fn-param-${pd.key}`}
                  type="range"
                  min={pd.min}
                  max={pd.max}
                  step={pd.step}
                  value={params[pd.key]}
                  onChange={(e) => {
                    stopAnim();
                    setParam(pd.key, Number(e.target.value));
                  }}
                />
              </div>
            ))}
          </div>

          <div className="fn-actions">
            <button className={`btn ${animating ? 'btn-ghost' : 'btn-primary'}`} onClick={animate}>
              <Icon name={animating ? 'stop' : 'play'} size={16} /> {animating ? 'توقف حرکت' : 'حرکت پارامتر'}
            </button>
            <button className="btn btn-ghost" onClick={() => pickType(type)}>
              <Icon name="refresh" size={16} /> بازنشانی
            </button>
            <label className="fn-check">
              <input type="checkbox" checked={showTable} onChange={(e) => setShowTable(e.target.checked)} />
              نمایش نقطه‌های جدول روی نمودار
            </label>
          </div>
        </section>

        <section className="panel fn-stage">
          <div className="fn-formula">
            <span className="muted small">معادله خط</span>
            <MathBlock tex={formula} />
          </div>
          <div className="fn-canvas-wrap">
            <canvas ref={canvasRef} className="fn-canvas" width={760} height={760} aria-label={`نمودار ${def.label}`} />
          </div>
          <p className="muted small fn-hint">
            <Icon name="bulb" size={14} /> نمودار برای x از {faNumber(-VIEW)} تا {faNumber(VIEW)} رسم شده است؛ نقطه نارنجی محل برخورد خط با محور yها (عرض از مبدأ) است.
          </p>
        </section>
      </div>

      <div className="fn-bottom">
        <section className="panel">
          <div className="section-head compact">
            <div>
              <h2>
                <Icon name="target" size={18} /> ویژگی‌های خط
              </h2>
              <p>با تغییر پارامترها این ویژگی‌ها زنده به‌روز می‌شوند.</p>
            </div>
          </div>
          <div className="fn-readouts">
            {readouts.map((r) => (
              <div key={r.label} className="fn-readout">
                <small>{r.label}</small>
                <b>{r.value}</b>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="section-head compact">
            <div>
              <h2>
                <Icon name="sigma" size={18} /> جدول مقادیر
              </h2>
              <p>چند نقطه از خط برای رسم دستی روی کاغذ.</p>
            </div>
          </div>
          <div className="fn-table-wrap">
            <table className="fn-table">
              <thead>
                <tr>
                  <th>x</th>
                  {table.map((row) => (
                    <th key={row.x}>{fmt(row.x)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th>y</th>
                  {table.map((row) => (
                    <td key={row.x}>{Number.isFinite(row.y) ? fmt(row.y) : '—'}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div className="panel ai-inline-cta">
        <div>
          <h3>می‌خواهی بیشتر کاوش کنی؟</h3>
          <p>در آزمایشگاه معادله خط شیب و عرض از مبدأ را زنده ببین یا با حل‌کننده هوشمند معادله‌ها را حل کن.</p>
        </div>
        <div className="ai-inline-cta-actions">
          <Link to="/lab/line" className="btn btn-primary">
            <Icon name="chart" size={16} /> آزمایشگاه معادله خط
          </Link>
          <Link to="/solver" className="btn btn-ghost">
            <Icon name="brain" size={16} /> حل‌کننده هوشمند
          </Link>
        </div>
      </div>
    </div>
  );
}
