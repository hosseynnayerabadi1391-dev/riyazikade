import { useState } from 'react';
import { MathText } from '../lib/math';

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function frac(num: number, den: number): string {
  if (num === 0) return '0';
  const g = gcd(Math.abs(num), Math.abs(den));
  const n = num / g;
  const d = den / g;
  return d === 1 ? `${n}` : `${n}/${d}`;
}

export default function SetsLab() {
  const [nA, setNA] = useState(6);
  const [nB, setNB] = useState(5);
  const [nI, setNI] = useState(2);
  const universe = 12;
  const inter = Math.min(nI, nA, nB);
  const onlyA = nA - inter;
  const onlyB = nB - inter;
  const union = nA + nB - inter;
  const neither = Math.max(0, universe - union);

  return (
    <div className="lab">
      <div className="lab-grid">
        <div className="lab-canvas">
          <svg viewBox="0 0 360 220" className="lab-svg" role="img" aria-label="نمودار ون مجموعه‌ها">
            <rect x="10" y="10" width="340" height="200" rx="14" className="venn-universe" />
            <text x="330" y="32" textAnchor="end" className="venn-label">
              U (۱۲ عضو)
            </text>
            <circle cx="135" cy="120" r="70" className="venn-a" />
            <circle cx="225" cy="120" r="70" className="venn-b" />
            <text x="100" y="70" textAnchor="middle" className="venn-name">
              A
            </text>
            <text x="262" y="70" textAnchor="middle" className="venn-name">
              B
            </text>
            <text x="108" y="126" textAnchor="middle" className="venn-count">
              {onlyA}
            </text>
            <text x="180" y="126" textAnchor="middle" className="venn-count">
              {inter}
            </text>
            <text x="252" y="126" textAnchor="middle" className="venn-count">
              {onlyB}
            </text>
            <text x="180" y="198" textAnchor="middle" className="venn-label">
              بیرون از هر دو مجموعه: {neither}
            </text>
          </svg>
        </div>
        <div className="lab-controls">
          <label className="lab-control">
            <span>
              تعداد اعضای A: <b>{nA}</b>
            </span>
            <input
              type="range"
              min={0}
              max={10}
              value={nA}
              onChange={(e) => {
                const v = Number(e.target.value);
                setNA(v);
                setNI((i) => Math.min(i, v, nB));
              }}
            />
          </label>
          <label className="lab-control">
            <span>
              تعداد اعضای B: <b>{nB}</b>
            </span>
            <input
              type="range"
              min={0}
              max={10}
              value={nB}
              onChange={(e) => {
                const v = Number(e.target.value);
                setNB(v);
                setNI((i) => Math.min(i, nA, v));
              }}
            />
          </label>
          <label className="lab-control">
            <span>
              اشتراک $A \cap B$: <b>{inter}</b>
            </span>
            <input
              type="range"
              min={0}
              max={Math.min(nA, nB)}
              value={inter}
              onChange={(e) => setNI(Number(e.target.value))}
            />
          </label>
        </div>
      </div>
      <div className="lab-readouts">
        <div className="readout">
          <span className="readout-label">
            <MathText text="$n(A \cup B)$" />
          </span>
          <span className="readout-value">{union}</span>
        </div>
        <div className="readout">
          <span className="readout-label">
            <MathText text="$P(A)$" />
          </span>
          <span className="readout-value">{frac(nA, universe)}</span>
        </div>
        <div className="readout">
          <span className="readout-label">
            <MathText text="$P(B)$" />
          </span>
          <span className="readout-value">{frac(nB, universe)}</span>
        </div>
        <div className="readout">
          <span className="readout-label">
            <MathText text="$P(A \cup B)$" />
          </span>
          <span className="readout-value">{frac(union, universe)}</span>
        </div>
        <div className="readout">
          <span className="readout-label">
            <MathText text="$P(A \cap B)$" />
          </span>
          <span className="readout-value">{frac(inter, universe)}</span>
        </div>
        <div className="readout">
          <span className="readout-label">
            <MathText text="$n(A - B)$" />
          </span>
          <span className="readout-value">{onlyA}</span>
        </div>
      </div>
      <p className="lab-note">
        <MathText text="اعداد داخل هر ناحیه، تعداد اعضای آن ناحیه را نشان می‌دهند. ببین وقتی اشتراک بیشتر می‌شود، اجتماع کوچک‌تر می‌شود: $n(A \cup B) = n(A) + n(B) - n(A \cap B)$. تفاضل $A - B$ هم اعضای $A$ است که در $B$ نیستند." />
      </p>
    </div>
  );
}
