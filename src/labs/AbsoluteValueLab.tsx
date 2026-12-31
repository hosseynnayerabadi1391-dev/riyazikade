import { useState } from 'react';
import { MathText } from '../lib/math';

const MIN = -10;
const MAX = 10;
const W = 420;
const PAD = 24;

function toX(v: number): number {
  return PAD + ((v - MIN) / (MAX - MIN)) * (W - PAD * 2);
}

function absText(v: number): string {
  if (v > 0) return `|${v}| = ${v}`;
  if (v === 0) return '|0| = 0';
  return `|${v}| = -(${v}) = ${Math.abs(v)}`;
}

export default function AbsoluteValueLab() {
  const [x, setX] = useState(3);
  const [y, setY] = useState(-4);

  const dist = Math.abs(x - y);
  const left = Math.min(x, y);
  const right = Math.max(x, y);

  return (
    <div className="lab">
      <div className="lab-grid">
        <div className="lab-canvas">
          <svg viewBox="0 0 420 150" className="lab-svg" role="img" aria-label="محور اعداد">
            <line x1={PAD} y1="80" x2={W - PAD} y2="80" className="numline-axis" />
            {Array.from({ length: MAX - MIN + 1 }, (_, i) => MIN + i).map((v) => (
              <g key={v}>
                <line x1={toX(v)} y1="74" x2={toX(v)} y2="86" className="numline-tick" />
                {v % 2 === 0 && (
                  <text x={toX(v)} y="104" textAnchor="middle" className="numline-label">
                    {v}
                  </text>
                )}
              </g>
            ))}
            <line x1={toX(0)} y1="80" x2={toX(x)} y2="80" className="numline-distance" />
            <circle cx={toX(0)} cy="80" r="5" className="numline-zero" />
            <circle cx={toX(x)} cy="80" r="7" className="numline-point" />
            <text x={toX(x)} y="62" textAnchor="middle" className="numline-flag">
              x = {x}
            </text>
            <text x={(toX(0) + toX(x)) / 2} y="118" textAnchor="middle" className="numline-distance-label">
              |x| = {Math.abs(x)}
            </text>
            <line x1={toX(left)} y1="30" x2={toX(right)} y2="30" className="numline-distance" />
            <circle cx={toX(y)} cy="80" r="7" className="numline-solution" />
            <text x={toX(y)} y="62" textAnchor="middle" className="numline-flag solution">
              y = {y}
            </text>
            <text x={(toX(left) + toX(right)) / 2} y="22" textAnchor="middle" className="numline-distance-label">
              |x - y| = {dist}
            </text>
          </svg>
        </div>
        <div className="lab-controls">
          <label className="lab-control">
            <span>
              مقدار x: <b>{x}</b>
            </span>
            <input type="range" min={MIN} max={MAX} step={0.5} value={x} onChange={(e) => setX(Number(e.target.value))} />
          </label>
          <label className="lab-control">
            <span>
              مقدار y: <b>{y}</b>
            </span>
            <input type="range" min={MIN} max={MAX} step={0.5} value={y} onChange={(e) => setY(Number(e.target.value))} />
          </label>
        </div>
      </div>
      <div className="lab-readouts">
        <div className="readout">
          <span className="readout-label">
            <MathText text={`$${absText(x)}$`} />
          </span>
          <span className="readout-value">{Math.abs(x)}</span>
        </div>
        <div className="readout">
          <span className="readout-label">
            <MathText text={`$${absText(y)}$`} />
          </span>
          <span className="readout-value">{Math.abs(y)}</span>
        </div>
        <div className="readout">
          <span className="readout-label">
            <MathText text="$|x|$" />
          </span>
          <span className="readout-value">{Math.abs(x)}</span>
        </div>
        <div className="readout">
          <span className="readout-label">
            <MathText text="$|x - y|$" />
          </span>
          <span className="readout-value">{dist}</span>
        </div>
      </div>
      <p className="lab-note">
        <MathText text="قدر مطلق $|x|$ فاصله $x$ از صفر و $|x - y|$ فاصله دو عدد $x$ و $y$ از یکدیگر روی محور اعداد است؛ قدر مطلق همیشه عددی نامنفی است." />
      </p>
    </div>
  );
}
