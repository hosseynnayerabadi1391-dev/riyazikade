import { useMemo, useState } from 'react';
import { MathText } from '../lib/math';

const SIZE = 340;
const UNIT = 26;
const C = SIZE / 2;
const RANGE = 6;

function px(x: number): number {
  return C + x * UNIT;
}
function py(y: number): number {
  return C - y * UNIT;
}

function fmt(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(1);
}

function equationOf(a: number, b: number): string {
  let xPart = '';
  if (a === 1) xPart = 'x';
  else if (a === -1) xPart = '-x';
  else if (a === 0) xPart = '';
  else xPart = `${fmt(a)}x`;
  if (a === 0) return `y = ${fmt(b)}`;
  const sign = b > 0 ? '+' : '-';
  if (b === 0) return `y = ${xPart}`;
  return `y = ${xPart} ${sign} ${fmt(Math.abs(b))}`;
}

export default function LineEquationLab() {
  const [a, setA] = useState(1);
  const [b, setB] = useState(1);
  const [target, setTarget] = useState<{ a: number; b: number } | null>(null);

  const points = useMemo(() => {
    const p1 = { x: -RANGE, y: a * -RANGE + b };
    const p2 = { x: RANGE, y: a * RANGE + b };
    return `${px(p1.x)},${py(p1.y)} ${px(p2.x)},${py(p2.y)}`;
  }, [a, b]);

  const grid = useMemo(() => {
    const lines: number[] = [];
    for (let i = -RANGE; i <= RANGE; i++) lines.push(i);
    return lines;
  }, []);

  const isMatch = target && Math.abs(target.a - a) < 0.01 && Math.abs(target.b - b) < 0.01;

  return (
    <div className="lab">
      <div className="lab-grid">
        <div className="lab-canvas">
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="lab-svg" role="img" aria-label="نمودار خط">
            <defs>
              <clipPath id="plot-clip">
                <rect x={px(-RANGE)} y={py(RANGE)} width={RANGE * 2 * UNIT} height={RANGE * 2 * UNIT} />
              </clipPath>
            </defs>
            <rect x={px(-RANGE)} y={py(RANGE)} width={RANGE * 2 * UNIT} height={RANGE * 2 * UNIT} className="plot-bg" />
            {grid.map((i) => (
              <g key={i}>
                <line x1={px(i)} y1={py(RANGE)} x2={px(i)} y2={py(-RANGE)} className={i === 0 ? 'axis' : 'grid-line'} />
                <line x1={px(-RANGE)} y1={py(i)} x2={px(RANGE)} y2={py(i)} className={i === 0 ? 'axis' : 'grid-line'} />
              </g>
            ))}
            <text x={px(RANGE) - 4} y={py(0) - 8} textAnchor="end" className="axis-label">
              x
            </text>
            <text x={px(0) + 8} y={py(RANGE) + 14} className="axis-label">
              y
            </text>
            {target && (
              <line
                x1={px(-RANGE)}
                y1={py(target.a * -RANGE + target.b)}
                x2={px(RANGE)}
                y2={py(target.a * RANGE + target.b)}
                className="line-target"
                clipPath="url(#plot-clip)"
              />
            )}
            <line x1={px(-RANGE)} y1={py(a * -RANGE + b)} x2={px(RANGE)} y2={py(a * RANGE + b)} className="line-main" clipPath="url(#plot-clip)" />
            <circle cx={px(0)} cy={py(b)} r="5" className="point-main" />
            <circle cx={px(-b / (a || 0.0001))} cy={py(0)} r="4" className="point-zero" />
            <polyline points={points} fill="none" opacity="0" />
          </svg>
        </div>
        <div className="lab-controls">
          <label className="lab-control">
            <span>
              شیب m: <b>{fmt(a)}</b>
            </span>
            <input type="range" min={-4} max={4} step={0.5} value={a} onChange={(e) => setA(Number(e.target.value))} />
          </label>
          <label className="lab-control">
            <span>
              عرض از مبدأ b: <b>{fmt(b)}</b>
            </span>
            <input type="range" min={-4} max={4} step={0.5} value={b} onChange={(e) => setB(Number(e.target.value))} />
          </label>
          <div className="lab-actions">
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                const ta = Math.round((Math.random() * 8 - 4) * 2) / 2;
                let tb = Math.round((Math.random() * 8 - 4) * 2) / 2;
                if (tb === 0) tb = 1;
                setTarget({ a: ta, b: tb });
              }}
            >
              🎯 چالش جدید
            </button>
            {target && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setA(target.a);
                  setB(target.b);
                }}
              >
                نمایش جواب
              </button>
            )}
          </div>
          {target && (
            <div className={`challenge-box${isMatch ? ' success' : ''}`}>
              {isMatch ? (
                '✅ آفرین! خط را با شیب و عرض از مبدأ درست منطبق کردی.'
              ) : (
                <MathText text={`خطی بساز که از $(0, ${fmt(target.b)})$ بگذرد و شیب آن ${fmt(target.a)} باشد.`} />
              )}
            </div>
          )}
        </div>
      </div>
      <div className="lab-readouts">
        <div className="readout">
          <span className="readout-label">معادله خط</span>
          <span className="readout-value">
            <MathText text={`$${equationOf(a, b)}$`} />
          </span>
        </div>
        <div className="readout">
          <span className="readout-label">شیب</span>
          <span className="readout-value">{fmt(a)}</span>
        </div>
        <div className="readout">
          <span className="readout-label">عرض از مبدأ</span>
          <span className="readout-value">{fmt(b)}</span>
        </div>
      </div>
      <p className="lab-note">
        <MathText text="با تغییر شیب، خط می‌چرخد و با تغییر عرض از مبدأ، خط بالا و پایین می‌رود. نقطه نارنجی محل برخورد خط با محور $y$هاست." />
      </p>
    </div>
  );
}
