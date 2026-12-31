import { useState } from 'react';
import { MathText } from '../lib/math';

const MIN = -10;
const MAX = 10;
const W = 440;
const PAD = 26;

function toX(v: number): number {
  return PAD + ((v - MIN) / (MAX - MIN)) * (W - PAD * 2);
}

function fmt(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(2);
}

export default function InequalityLab() {
  const [a, setA] = useState(2);
  const [b, setB] = useState(1);
  const [c, setC] = useState(7);

  const rhs = a !== 0 ? (c - b) / a : NaN;
  const direction: 'lt' | 'gt' | 'all' | 'none' = a === 0 ? (b < c ? 'all' : 'none') : a > 0 ? 'lt' : 'gt';

  const boundary = Math.max(MIN, Math.min(MAX, Number.isNaN(rhs) ? 0 : rhs));
  const shadeFrom = direction === 'lt' ? MIN : direction === 'gt' ? boundary : direction === 'all' ? MIN : 0;
  const shadeTo = direction === 'lt' ? boundary : direction === 'gt' ? MAX : direction === 'all' ? MAX : 0;
  const showShade = direction === 'lt' || direction === 'gt' || direction === 'all';

  return (
    <div className="lab">
      <div className="lab-grid">
        <div className="lab-canvas">
          <svg viewBox="0 0 440 170" className="lab-svg" role="img" aria-label="بازه جواب نامعادله روی محور اعداد">
            <line x1={PAD} y1="92" x2={W - PAD} y2="92" className="numline-axis" />
            {showShade && (
              <line x1={toX(shadeFrom)} y1="92" x2={toX(shadeTo)} y2="92" className="ineq-shade" />
            )}
            {Array.from({ length: MAX - MIN + 1 }, (_, i) => MIN + i).map((v) => (
              <g key={v}>
                <line x1={toX(v)} y1="86" x2={toX(v)} y2="98" className="numline-tick" />
                {v % 2 === 0 && (
                  <text x={toX(v)} y="116" textAnchor="middle" className="numline-label">
                    {v}
                  </text>
                )}
              </g>
            ))}
            {(direction === 'lt' || direction === 'gt') && (
              <g>
                <circle cx={toX(boundary)} cy="92" r="7" className="ineq-open" />
                <text x={toX(boundary)} y="60" textAnchor="middle" className="numline-flag">
                  {fmt(Number.isNaN(rhs) ? 0 : rhs)}
                </text>
                <path
                  d={direction === 'lt' ? `M ${toX(boundary)} 74 L ${toX(boundary) - 9} 84 L ${toX(boundary) + 9} 84 Z` : `M ${toX(boundary)} 74 L ${toX(boundary) - 9} 84 L ${toX(boundary) + 9} 84 Z`}
                  className="ineq-arrow"
                  transform={direction === 'lt' ? `translate(${-8} 0)` : `translate(${8} 0)`}
                />
              </g>
            )}
          </svg>
        </div>
        <div className="lab-controls">
          <label className="lab-control">
            <span>
              ضریب a: <b>{fmt(a)}</b>
            </span>
            <input type="range" min={-4} max={4} step={1} value={a} onChange={(e) => setA(Number(e.target.value))} />
          </label>
          <label className="lab-control">
            <span>
              مقدار b: <b>{fmt(b)}</b>
            </span>
            <input type="range" min={-8} max={8} step={1} value={b} onChange={(e) => setB(Number(e.target.value))} />
          </label>
          <label className="lab-control">
            <span>
              مقدار c: <b>{fmt(c)}</b>
            </span>
            <input type="range" min={-8} max={8} step={1} value={c} onChange={(e) => setC(Number(e.target.value))} />
          </label>
        </div>
      </div>
      <div className="lab-readouts">
        <div className="readout wide">
          <span className="readout-label">نامعادله</span>
          <span className="readout-value">
            <MathText text={`$${fmt(a)}x ${b >= 0 ? '+' : '-'} ${fmt(Math.abs(b))} < ${fmt(c)}$`} />
          </span>
        </div>
        <div className="readout wide">
          <span className="readout-label">جواب</span>
          <span className="readout-value">
            {direction === 'lt' && <MathText text={`$x < ${fmt(rhs)}$`} />}
            {direction === 'gt' && <MathText text={`$x > ${fmt(rhs)}$`} />}
            {direction === 'all' && 'همه اعداد حقیقی'}
            {direction === 'none' && 'هیچ جوابی ندارد'}
          </span>
        </div>
      </div>
      <p className="lab-note">
        <MathText text={a < 0 ? 'چون ضریب x منفی است، با تقسیم دو طرف بر عدد منفی جهت علامت برعکس می‌شود.' : 'ابتدا عدد ثابت را به طرف دیگر می‌بریم و سپس بر ضریب x تقسیم می‌کنیم؛ چون ضریب مثبت است جهت علامت عوض نمی‌شود.'} />
      </p>
    </div>
  );
}
