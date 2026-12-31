import { useState } from 'react';
import { MathText } from '../lib/math';

export default function SimilarityLab() {
  const [k, setK] = useState(1.5);
  const unit = 30;
  const a1 = { x: 40, y: 200 };
  const b1 = { x: 40 + 3 * unit, y: 200 };
  const c1 = { x: 40, y: 200 - 4 * unit };

  const a2 = { x: 220, y: 200 };
  const b2 = { x: 220 + 3 * unit * k, y: 200 };
  const c2 = { x: 220, y: 200 - 4 * unit * k };

  return (
    <div className="lab">
      <div className="lab-grid">
        <div className="lab-canvas">
          <svg viewBox="0 0 460 240" className="lab-svg" role="img" aria-label="دو مثلث متشابه">
            <polygon points={`${a1.x},${a1.y} ${b1.x},${b1.y} ${c1.x},${c1.y}`} className="tri tri-a" />
            <polygon points={`${a2.x},${a2.y} ${b2.x},${b2.y} ${c2.x},${c2.y}`} className="tri tri-b" />
            <text x={(a1.x + b1.x) / 2} y={a1.y + 18} textAnchor="middle" className="tri-label">
              3
            </text>
            <text x={a1.x - 12} y={(a1.y + c1.y) / 2} textAnchor="middle" className="tri-label">
              4
            </text>
            <text x={b1.x + 8} y={c1.y - 4} className="tri-label">
              5
            </text>
            <text x={(a2.x + b2.x) / 2} y={a2.y + 18} textAnchor="middle" className="tri-label">
              {(3 * k).toFixed(1)}
            </text>
            <text x={a2.x - 16} y={(a2.y + c2.y) / 2} textAnchor="middle" className="tri-label">
              {(4 * k).toFixed(1)}
            </text>
            <text x={b2.x + 8} y={c2.y - 4} className="tri-label">
              {(5 * k).toFixed(1)}
            </text>
          </svg>
        </div>
        <div className="lab-controls">
          <label className="lab-control">
            <span>
              نسبت تشابه k: <b>{k.toFixed(1)}</b>
            </span>
            <input type="range" min={0.5} max={2.5} step={0.1} value={k} onChange={(e) => setK(Number(e.target.value))} />
          </label>
        </div>
      </div>
      <div className="lab-readouts">
        <div className="readout">
          <span className="readout-label">نسبت تشابه</span>
          <span className="readout-value">{k.toFixed(1)}</span>
        </div>
        <div className="readout">
          <span className="readout-label">ضلع‌های مثلث اول</span>
          <span className="readout-value">۳ ، ۴ ، ۵</span>
        </div>
        <div className="readout">
          <span className="readout-label">ضلع‌های مثلث دوم</span>
          <span className="readout-value">
            {(3 * k).toFixed(1)} ، {(4 * k).toFixed(1)} ، {(5 * k).toFixed(1)}
          </span>
        </div>
        <div className="readout">
          <span className="readout-label">
            <MathText text="$\frac{ضلع\;دوم}{ضلع\;اول}$" />
          </span>
          <span className="readout-value">{k.toFixed(1)}</span>
        </div>
      </div>
      <p className="lab-note">
        <MathText text="زاویه‌های متناظر دو مثلث برابرند و همه ضلع‌های مثلث دوم با ضریب $k$ تغییر کرده‌اند؛ پس دو مثلث متشابه‌اند و نسبت تشابه $k$ است." />
      </p>
    </div>
  );
}
