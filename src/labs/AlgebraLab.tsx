import { useState } from 'react';
import { MathText } from '../lib/math';

export default function AlgebraLab() {
  const [a, setA] = useState(2);
  const [b, setB] = useState(3);
  const scale = 28;
  const side = (a + b) * scale;
  const x0 = 50;
  const y0 = 40;

  return (
    <div className="lab">
      <div className="lab-grid">
        <div className="lab-canvas">
          <svg viewBox="0 0 360 360" className="lab-svg" role="img" aria-label="نمایش هندسی اتحاد مربع مجموع">
            <rect x={x0} y={y0} width={side} height={side} className="alg-outline" />
            <rect x={x0} y={y0} width={a * scale} height={a * scale} className="alg-a" />
            <rect x={x0 + a * scale} y={y0} width={b * scale} height={a * scale} className="alg-ab" />
            <rect x={x0} y={y0 + a * scale} width={a * scale} height={b * scale} className="alg-ab2" />
            <rect x={x0 + a * scale} y={y0 + a * scale} width={b * scale} height={b * scale} className="alg-b" />
            <text x={x0 + (a * scale) / 2} y={y0 + (a * scale) / 2} textAnchor="middle" dominantBaseline="middle" className="alg-label">
              a² = {a * a}
            </text>
            <text x={x0 + a * scale + (b * scale) / 2} y={y0 + (a * scale) / 2} textAnchor="middle" dominantBaseline="middle" className="alg-label">
              ab = {a * b}
            </text>
            <text x={x0 + (a * scale) / 2} y={y0 + a * scale + (b * scale) / 2} textAnchor="middle" dominantBaseline="middle" className="alg-label">
              ab = {a * b}
            </text>
            <text x={x0 + a * scale + (b * scale) / 2} y={y0 + a * scale + (b * scale) / 2} textAnchor="middle" dominantBaseline="middle" className="alg-label">
              b² = {b * b}
            </text>
            <text x={x0 + (a * scale) / 2} y={y0 - 10} textAnchor="middle" className="alg-side">
              a = {a}
            </text>
            <text x={x0 + a * scale + (b * scale) / 2} y={y0 - 10} textAnchor="middle" className="alg-side">
              b = {b}
            </text>
            <text x={x0 - 12} y={y0 + (a * scale) / 2} textAnchor="middle" className="alg-side">
              a
            </text>
            <text x={x0 - 12} y={y0 + a * scale + (b * scale) / 2} textAnchor="middle" className="alg-side">
              b
            </text>
            <text x={x0 + side / 2} y={y0 + side + 26} textAnchor="middle" className="alg-side">
              a + b = {a + b}
            </text>
          </svg>
        </div>
        <div className="lab-controls">
          <label className="lab-control">
            <span>
              مقدار a: <b>{a}</b>
            </span>
            <input type="range" min={1} max={5} step={1} value={a} onChange={(e) => setA(Number(e.target.value))} />
          </label>
          <label className="lab-control">
            <span>
              مقدار b: <b>{b}</b>
            </span>
            <input type="range" min={1} max={5} step={1} value={b} onChange={(e) => setB(Number(e.target.value))} />
          </label>
          <div className="lab-legend">
            <span>
              <i className="dot alg-dot-a" /> مربع a²
            </span>
            <span>
              <i className="dot alg-dot-ab" /> مستطیل ab (دو تا)
            </span>
            <span>
              <i className="dot alg-dot-b" /> مربع b²
            </span>
          </div>
        </div>
      </div>
      <div className="lab-readouts">
        <div className="readout wide">
          <span className="readout-label">اتحاد مربع مجموع</span>
          <span className="readout-value">
            <MathText text={`$(a+b)^2 = a^2 + 2ab + b^2$`} />
          </span>
        </div>
        <div className="readout wide">
          <span className="readout-label">با اعداد فعلی</span>
          <span className="readout-value">
            <MathText text={`$(${a}+${b})^2 = ${(a + b) * (a + b)} = ${a * a} + ${2 * a * b} + ${b * b}$`} />
          </span>
        </div>
      </div>
      <p className="lab-note">
        <MathText text="مساحت مربع بزرگ با ضلع $a+b$ برابر $(a+b)^2$ است؛ و از جمع مساحت چهار قسمت داخلی یعنی $a^2 + ab + ab + b^2$ به دست می‌آید. پس اتحاد مربع مجموع را با چشم می‌بینیم!" />
      </p>
    </div>
  );
}
