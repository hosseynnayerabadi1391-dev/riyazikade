import { useState } from 'react';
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
  return n.toFixed(2);
}

export default function SystemLab() {
  const [a1, setA1] = useState(1);
  const [b1, setB1] = useState(2);
  const [a2, setA2] = useState(-1);
  const [b2, setB2] = useState(4);

  const parallel = Math.abs(a1 - a2) < 0.001;
  const sameLine = parallel && Math.abs(b1 - b2) < 0.001;
  const ix = parallel ? NaN : (b2 - b1) / (a1 - a2);
  const iy = parallel ? NaN : a1 * ix + b1;
  const inside = !parallel && Math.abs(ix) <= RANGE && Math.abs(iy) <= RANGE;

  const status = sameLine ? 'بینهایت جواب (هر دو معادله یک خطاند)' : parallel ? 'بیجواب (دو خط موازیاند)' : 'یک جواب (نقطه تقاطع)';

  return (
    <div className="lab">
      <div className="lab-grid">
        <div className="lab-canvas">
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="lab-svg" role="img" aria-label="نمودار دستگاه دو معادله خطی">
            <defs>
              <clipPath id="sys-clip">
                <rect x={px(-RANGE)} y={py(RANGE)} width={RANGE * 2 * UNIT} height={RANGE * 2 * UNIT} />
              </clipPath>
            </defs>
            <rect x={px(-RANGE)} y={py(RANGE)} width={RANGE * 2 * UNIT} height={RANGE * 2 * UNIT} className="plot-bg" />
            {Array.from({ length: RANGE * 2 + 1 }, (_, i) => i - RANGE).map((i) => (
              <g key={i}>
                <line x1={px(i)} y1={py(RANGE)} x2={px(i)} y2={py(-RANGE)} className={i === 0 ? 'axis' : 'grid-line'} />
                <line x1={px(-RANGE)} y1={py(i)} x2={px(RANGE)} y2={py(i)} className={i === 0 ? 'axis' : 'grid-line'} />
              </g>
            ))}
            <line x1={px(-RANGE)} y1={py(a1 * -RANGE + b1)} x2={px(RANGE)} y2={py(a1 * RANGE + b1)} className="line-main" clipPath="url(#sys-clip)" />
            <line x1={px(-RANGE)} y1={py(a2 * -RANGE + b2)} x2={px(RANGE)} y2={py(a2 * RANGE + b2)} className="line-second" clipPath="url(#sys-clip)" />
            {inside && (
              <>
                <circle cx={px(ix)} cy={py(iy)} r="6" className="point-intersection" />
                <text x={px(ix)} y={py(iy) - 12} textAnchor="middle" className="numline-flag">
                  ({fmt(ix)}، {fmt(iy)})
                </text>
              </>
            )}
          </svg>
        </div>
        <div className="lab-controls">
          <div className="lab-group-title">
            <MathText text="خط اول: $y = a_1 x + b_1$" />
          </div>
          <label className="lab-control">
            <span>
              a₁: <b>{fmt(a1)}</b>
            </span>
            <input type="range" min={-4} max={4} step={0.5} value={a1} onChange={(e) => setA1(Number(e.target.value))} />
          </label>
          <label className="lab-control">
            <span>
              b₁: <b>{fmt(b1)}</b>
            </span>
            <input type="range" min={-4} max={4} step={0.5} value={b1} onChange={(e) => setB1(Number(e.target.value))} />
          </label>
          <div className="lab-group-title">
            <MathText text="خط دوم: $y = a_2 x + b_2$" />
          </div>
          <label className="lab-control">
            <span>
              a₂: <b>{fmt(a2)}</b>
            </span>
            <input type="range" min={-4} max={4} step={0.5} value={a2} onChange={(e) => setA2(Number(e.target.value))} />
          </label>
          <label className="lab-control">
            <span>
              b₂: <b>{fmt(b2)}</b>
            </span>
            <input type="range" min={-4} max={4} step={0.5} value={b2} onChange={(e) => setB2(Number(e.target.value))} />
          </label>
        </div>
      </div>
      <div className="lab-readouts">
        <div className="readout wide">
          <span className="readout-label">وضعیت دستگاه</span>
          <span className="readout-value">{status}</span>
        </div>
        {!parallel && (
          <>
            <div className="readout">
              <span className="readout-label">x</span>
              <span className="readout-value">{fmt(ix)}</span>
            </div>
            <div className="readout">
              <span className="readout-label">y</span>
              <span className="readout-value">{fmt(iy)}</span>
            </div>
          </>
        )}
      </div>
      <p className="lab-note">
        <MathText text="دو خط را جابه‌جا کن: اگر شیب‌ها برابر شوند و عرض از مبدأها متفاوت بمانند، خط‌ها موازی می‌شوند و دستگاه جواب ندارد؛ اگر هر دو برابر شوند، دستگاه بی‌شمار جواب دارد." />
      </p>
    </div>
  );
}
