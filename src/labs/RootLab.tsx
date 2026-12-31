import { useState } from 'react';
import { MathText } from '../lib/math';

export default function RootLab() {
  const [n, setN] = useState(25);
  const root = Math.sqrt(n);
  const maxSide = 10;
  const px = 24;
  const side = root * px;
  const x0 = (360 - side) / 2;
  const y0 = 50;

  const lower = Math.floor(root);
  const upper = Math.ceil(root);

  return (
    <div className="lab">
      <div className="lab-grid">
        <div className="lab-canvas">
          <svg viewBox="0 0 360 340" className="lab-svg" role="img" aria-label="مربع و ریشه دوم">
            <rect x={x0} y={y0} width={side} height={side} className="root-square" />
            <text x={x0 + side / 2} y={y0 + side / 2} textAnchor="middle" dominantBaseline="middle" className="root-area-label">
              مساحت = {n}
            </text>
            <text x={x0 + side / 2} y={y0 - 12} textAnchor="middle" className="root-side-label">
              √{n} ≈ {root.toFixed(2)}
            </text>
            <text x={x0 + side + 14} y={y0 + side / 2} textAnchor="start" dominantBaseline="middle" className="root-side-label">
              {root.toFixed(2)}
            </text>
            <line x1={x0} y1={y0 + side + 16} x2={x0 + side} y2={y0 + side + 16} className="root-dim" />
            <text x={x0 + side / 2} y={y0 + side + 34} textAnchor="middle" className="root-side-label">
              ضلع = √{n}
            </text>
          </svg>
        </div>
        <div className="lab-controls">
          <label className="lab-control">
            <span>
              مساحت مربع (n): <b>{n}</b>
            </span>
            <input type="range" min={1} max={100} step={1} value={n} onChange={(e) => setN(Number(e.target.value))} />
          </label>
          <div className="lab-actions">
            {[4, 9, 16, 25, 36, 49, 64, 81, 100].map((sq) => (
              <button key={sq} className={`chip${n === sq ? ' active' : ''}`} onClick={() => setN(sq)}>
                {sq}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="lab-readouts">
        <div className="readout">
          <span className="readout-label">عدد</span>
          <span className="readout-value">{n}</span>
        </div>
        <div className="readout">
          <span className="readout-label">
            <MathText text="$\\sqrt{n}$" />
          </span>
          <span className="readout-value">{root.toFixed(2)}</span>
        </div>
        <div className="readout">
          <span className="readout-label">مربع کامل بودن</span>
          <span className="readout-value">{Number.isInteger(root) ? '✅ مربع کامل' : '❌ نه'}</span>
        </div>
        <div className="readout wide">
          <span className="readout-label">بین دو عدد</span>
          <span className="readout-value">
            <MathText text={`$${lower}^2 = ${lower * lower} \\le ${n} \\le ${upper * upper} = ${upper}^2$`} />
          </span>
        </div>
      </div>
      <p className="lab-note">
        <MathText text="مربعی با مساحت n را در نظر بگیر: طول ضلع آن همان $\\sqrt{n}$ است. وقتی n مربع کامل باشد، ضلع عددی صحیح می‌شود؛ در غیر این صورت $\\sqrt{n}$ بین دو عدد صحیح قرار می‌گیرد." />
      </p>
    </div>
  );
}
