import { useState } from 'react';
import { MathText } from '../lib/math';

const FACES = [1, 2, 3, 4, 5, 6];
const COLORS = ['#22d3ee', '#7c5cff', '#f472b6', '#f59e0b', '#34d399', '#38bdf8'];

export default function ProbabilityLab() {
  const [counts, setCounts] = useState<number[]>([0, 0, 0, 0, 0, 0]);
  const total = counts.reduce((a, c) => a + c, 0);

  function roll(times: number) {
    setCounts((prev) => {
      const next = [...prev];
      for (let i = 0; i < times; i++) {
        const face = Math.floor(Math.random() * 6);
        next[face] += 1;
      }
      return next;
    });
  }

  const maxFreq = Math.max(...counts.map((c) => c / Math.max(1, total)), 1 / 6);
  const scale = 0.88 / maxFreq;
  const chartH = 150;
  const barW = 38;

  return (
    <div className="lab">
      <div className="lab-grid">
        <div className="lab-canvas">
          <svg viewBox="0 0 360 230" className="lab-svg" role="img" aria-label="نمودار بسامد پرتاب تاس">
            <line x1="30" y1={chartH + 20} x2="345" y2={chartH + 20} className="numline-axis" />
            {total > 0 && (
              <>
                <line x1="30" y1={chartH + 20 - (1 / 6) * scale * chartH} x2="345" y2={chartH + 20 - (1 / 6) * scale * chartH} className="prob-theory-line" />
                <text x="345" y={chartH + 14 - (1 / 6) * scale * chartH} textAnchor="end" className="prob-theory-label">
                  احتمال نظری ۱/۶ ≈ ۱۶٫۷٪
                </text>
              </>
            )}
            {FACES.map((face, i) => {
              const freq = total > 0 ? counts[i] / total : 0;
              const h = freq * scale * chartH;
              const x = 44 + i * 50;
              return (
                <g key={face}>
                  <rect x={x} y={chartH + 20 - h} width={barW} height={h} rx="7" fill={COLORS[i]} opacity="0.85" />
                  {counts[i] > 0 && (
                    <text x={x + barW / 2} y={chartH + 14 - h} textAnchor="middle" className="prob-count">
                      {counts[i]}
                    </text>
                  )}
                  <text x={x + barW / 2} y={chartH + 40} textAnchor="middle" className="numline-label">
                    {face}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <div className="lab-controls">
          <div className="lab-actions">
            <button className="btn btn-primary btn-sm" onClick={() => roll(1)}>
              🎲 یک پرتاب
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => roll(10)}>
              ۱۰ پرتاب
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => roll(100)}>
              ۱۰۰ پرتاب
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setCounts([0, 0, 0, 0, 0, 0])}>
              ریست
            </button>
          </div>
          <div className="prob-table">
            {FACES.map((face, i) => (
              <div key={face} className="prob-row">
                <span className="prob-face" style={{ background: COLORS[i] }}>
                  {face}
                </span>
                <span>بسامد: {counts[i]}</span>
                <span className="prob-pct">{total > 0 ? ((counts[i] / total) * 100).toFixed(1) : '0.0'}٪</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="lab-readouts">
        <div className="readout">
          <span className="readout-label">تعداد پرتاب‌ها</span>
          <span className="readout-value">{total}</span>
        </div>
        <div className="readout">
          <span className="readout-label">احتمال نظری هر وجه</span>
          <span className="readout-value">۱/۶ ≈ ۱۶٫۷٪</span>
        </div>
        <div className="readout wide">
          <span className="readout-label">نتیجه</span>
          <span className="readout-value" style={{ fontSize: 13, fontWeight: 600 }}>
            <MathText text="هرچه پرتاب‌ها بیشتر شود، احتمال تجربی به احتمال نظری $\frac{1}{6}$ نزدیک‌تر می‌شود." />
          </span>
        </div>
      </div>
    </div>
  );
}
