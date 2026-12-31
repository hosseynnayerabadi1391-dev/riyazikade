import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { markToday, markVisited } from '../lib/store';
import { faNumber } from '../lib/grade';
import { PageHeader } from '../components/ui';
import { Icon } from '../components/Icon';

interface Pt {
  x: number;
  y: number;
}

type VertexKey = 'A' | 'B' | 'C';

const VIEW_W = 680;
const VIEW_H = 480;
const MARGIN = 34;

const UNIT = 40;

const PRESETS: Record<string, { A: Pt; B: Pt; C: Pt }> = {
  scalene: { A: { x: 320, y: 100 }, B: { x: 160, y: 380 }, C: { x: 560, y: 380 } },
  right: { A: { x: 240, y: 380 }, B: { x: 240, y: 140 }, C: { x: 560, y: 380 } },
  equilateral: { A: { x: 340, y: 100 }, B: { x: 480, y: 342.5 }, C: { x: 200, y: 342.5 } },
  obtuse: { A: { x: 300, y: 120 }, B: { x: 120, y: 380 }, C: { x: 600, y: 360 } },
};

const VERTEX_LABELS: Record<VertexKey, string> = { A: 'الف', B: 'ب', C: 'ج' };

function fmt(n: number, digits = 1): string {
  const v = Math.round(n * 10 ** digits) / 10 ** digits;
  return faNumber(v.toFixed(digits)).replace(/\.0+$/, '');
}

export default function ExplorePage() {
  const [pts, setPts] = useState<{ A: Pt; B: Pt; C: Pt }>(PRESETS.scalene);
  const [showMedians, setShowMedians] = useState(true);
  const [showCircum, setShowCircum] = useState(true);
  const [showAltitudes, setShowAltitudes] = useState(false);
  const [dragging, setDragging] = useState<VertexKey | null>(null);
  const [hover, setHover] = useState<VertexKey | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<VertexKey | null>(null);

  useEffect(() => {
    markVisited('explore');
    markToday('explore');
  }, []);

  const geo = useMemo(() => {
    const { A, B, C } = pts;
    const a = Math.hypot(B.x - C.x, B.y - C.y) / UNIT;
    const b = Math.hypot(C.x - A.x, C.y - A.y) / UNIT;
    const c = Math.hypot(A.x - B.x, A.y - B.y) / UNIT;
    const area = Math.abs((B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y)) / 2 / (UNIT * UNIT);
    const perimeter = a + b + c;
    const angleA = (Math.acos(Math.max(-1, Math.min(1, (b * b + c * c - a * a) / (2 * b * c)))) * 180) / Math.PI;
    const angleB = (Math.acos(Math.max(-1, Math.min(1, (a * a + c * c - b * b) / (2 * a * c)))) * 180) / Math.PI;
    const angleC = 180 - angleA - angleB;

    const sides = [a, b, c];
    const maxSide = Math.max(a, b, c);
    const eq = (x: number, y: number) => Math.abs(x - y) / Math.max(1, x, y) < 0.02;
    const isEquilateral = eq(a, b) && eq(b, c);
    const isIsosceles = !isEquilateral && (eq(a, b) || eq(b, c) || eq(a, c));
    const angles = [angleA, angleB, angleC];
    const maxAngle = Math.max(...angles);
    const isRight = Math.abs(maxAngle - 90) < 1.2;
    const angleType = isRight ? 'قائم' : maxAngle > 90 ? 'منفرجه' : 'حاده';
    const sideType = isEquilateral ? 'متساوی‌الاضلاع' : isIsosceles ? 'متساوی‌الساقین' : 'مختلف‌الاضلاع';

    const centroid = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };

    let circum: { x: number; y: number; r: number } | null = null;
    const d = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
    if (Math.abs(d) > 1e-6) {
      const ux =
        ((A.x * A.x + A.y * A.y) * (B.y - C.y) + (B.x * B.x + B.y * B.y) * (C.y - A.y) + (C.x * C.x + C.y * C.y) * (A.y - B.y)) / d;
      const uy =
        ((A.x * A.x + A.y * A.y) * (C.x - B.x) + (B.x * B.x + B.y * B.y) * (A.x - C.x) + (C.x * C.x + C.y * C.y) * (B.x - A.x)) / d;
      circum = { x: ux, y: uy, r: Math.hypot(ux - A.x, uy - A.y) };
    }
    const orthocenter = circum ? { x: A.x + B.x + C.x - 2 * circum.x, y: A.y + B.y + C.y - 2 * circum.y } : centroid;
    const circumRadius = circum ? circum.r / UNIT : null;

    const foot = (P: Pt, Q: Pt, R: Pt): Pt => {
      const dx = R.x - Q.x;
      const dy = R.y - Q.y;
      const len2 = dx * dx + dy * dy || 1;
      const t = ((P.x - Q.x) * dx + (P.y - Q.y) * dy) / len2;
      return { x: Q.x + t * dx, y: Q.y + t * dy };
    };

    const largest = maxSide;
    const otherSum = sides.reduce((acc, s) => acc + s * s, 0) - largest * largest;
    const pyth = largest * largest - otherSum;
    const pythState = Math.abs(pyth) < Math.max(1, largest * largest) * 0.02 ? 'eq' : pyth > 0 ? 'gt' : 'lt';

    return {
      a, b, c, area, perimeter, angleA, angleB, angleC, centroid, circum, orthocenter, circumRadius,
      sideType, angleType, isEquilateral, isIsosceles, isRight, pythState, largest, foot,
    };
  }, [pts]);

  function toSvg(e: ReactPointerEvent): Pt | null {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((e.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  function onMove(e: ReactPointerEvent<SVGSVGElement>) {
    if (!dragRef.current) return;
    const p = toSvg(e);
    if (!p) return;
    const clamped = {
      x: Math.max(MARGIN, Math.min(VIEW_W - MARGIN, p.x)),
      y: Math.max(MARGIN, Math.min(VIEW_H - MARGIN, p.y)),
    };
    const key = dragRef.current;
    setPts((prev) => ({ ...prev, [key]: clamped }));
  }

  function endDrag() {
    dragRef.current = null;
    setDragging(null);
  }

  function startDrag(key: VertexKey) {
    dragRef.current = key;
    setDragging(key);
  }

  const { A, B, C } = pts;
  const triFill = 'url(#triGrad)';
  const medians: Array<[Pt, Pt]> = [
    [A, { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 }],
    [B, { x: (A.x + C.x) / 2, y: (A.y + C.y) / 2 }],
    [C, { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }],
  ];
  const altitudes: Array<[Pt, Pt]> = [
    [A, geo.foot(A, B, C)],
    [B, geo.foot(B, A, C)],
    [C, geo.foot(C, A, B)],
  ];

  return (
    <div className="page explore-page">
      <PageHeader
        title="کاوشگر هندسه تعاملی"
        subtitle="رأس‌های مثلث را با انگشت یا موس بکش و ببین طول ضلع‌ها، زاویه‌ها، مساحت، قضیه فیثاغورس و مرکزهای مثلث زنده تغییر می‌کنند."
        icon={<Icon name="orbit" size={26} />}
        color="#22d3ee"
      />

      <div className="explore-layout">
        <section className="panel explore-canvas-panel">
          <div className="explore-toolbar">
            <div className="chip-wrap">
              <button className={`chip${showMedians ? ' active' : ''}`} onClick={() => setShowMedians((v) => !v)}>
                میانه‌ها و مرکز ثقل
              </button>
              <button className={`chip${showCircum ? ' active' : ''}`} onClick={() => setShowCircum((v) => !v)}>
                دایره محیطی
              </button>
              <button className={`chip${showAltitudes ? ' active' : ''}`} onClick={() => setShowAltitudes((v) => !v)}>
                ارتفاع‌ها
              </button>
            </div>
            <div className="chip-wrap">
              <button className="chip" onClick={() => setPts(PRESETS.scalene)}>
                مثلث پیش‌فرض
              </button>
              <button className="chip" onClick={() => setPts(PRESETS.right)}>
                قائم‌الزاویه
              </button>
              <button className="chip" onClick={() => setPts(PRESETS.equilateral)}>
                متساوی‌الاضلاع
              </button>
              <button className="chip" onClick={() => setPts(PRESETS.obtuse)}>
                منفرجه
              </button>
            </div>
          </div>

          <div className="explore-svg-wrap">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
              className={`explore-svg${dragging ? ' dragging' : ''}`}
              onPointerMove={onMove}
              onPointerUp={endDrag}
              onPointerLeave={endDrag}
            >
              <defs>
                <linearGradient id="triGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
                  <stop offset="55%" stopColor="#8b5cf6" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#ec4899" stopOpacity="0.2" />
                </linearGradient>
                <radialGradient id="vertexGlow">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                  <stop offset="60%" stopColor="#93c5fd" stopOpacity="0.75" />
                  <stop offset="100%" stopColor="#93c5fd" stopOpacity="0" />
                </radialGradient>
                <filter id="softGlow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <pattern id="exploreGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M40 0H0V40" fill="none" stroke="rgba(37,99,235,0.08)" strokeWidth="1" />
                </pattern>
              </defs>

              <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill="url(#exploreGrid)" />

              {geo.circum && showCircum && (
                <g>
                  <circle cx={geo.circum.x} cy={geo.circum.y} r={geo.circum.r} className="explore-circum" />
                  <circle cx={geo.circum.x} cy={geo.circum.y} r="4" fill="#a78bfa" />
                </g>
              )}

              <polygon points={`${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}`} fill={triFill} className="explore-tri" />

              {showMedians &&
                medians.map(([from, to], i) => (
                  <line key={`m${i}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} className="explore-median" />
                ))}
              {showMedians && <circle cx={geo.centroid.x} cy={geo.centroid.y} r="5" fill="#34d399" className="explore-point" />}

              {showAltitudes &&
                altitudes.map(([from, to], i) => (
                  <g key={`a${i}`}>
                    <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} className="explore-altitude" />
                    <circle cx={to.x} cy={to.y} r="3" fill="#fbbf24" />
                  </g>
                ))}
              {showAltitudes && <circle cx={geo.orthocenter.x} cy={geo.orthocenter.y} r="4.5" fill="#fbbf24" className="explore-point" />}

              {(
                [
                  ['A', A, B, C, geo.angleA],
                  ['B', B, A, C, geo.angleB],
                  ['C', C, A, B, geo.angleC],
                ] as Array<[VertexKey, Pt, Pt, Pt, number]>
              ).map(([key, P, Q, R, ang]) => {
                const ux = Q.x - P.x;
                const uy = Q.y - P.y;
                const vx = R.x - P.x;
                const vy = R.y - P.y;
                const lu = Math.hypot(ux, uy) || 1;
                const lv = Math.hypot(vx, vy) || 1;
                const r = Math.min(46, Math.max(24, Math.min(lu, lv) * 0.28));
                const p1 = { x: P.x + (ux / lu) * r, y: P.y + (uy / lu) * r };
                const p2 = { x: P.x + (vx / lv) * r, y: P.y + (vy / lv) * r };
                return (
                  <g key={`ang${key}`} className="explore-angle">
                    <path d={`M ${p1.x} ${p1.y} A ${r} ${r} 0 0 1 ${p2.x} ${p2.y}`} />
                    <text
                      x={P.x + ((ux / lu + vx / lv) * r) / 1.4}
                      y={P.y + ((uy / lu + vy / lv) * r) / 1.4 + 4}
                      textAnchor="middle"
                    >
                      {faNumber(Math.round(ang))}°
                    </text>
                  </g>
                );
              })}

              {(
                [
                  ['AB', A, B, geo.c],
                  ['BC', B, C, geo.a],
                  ['CA', C, A, geo.b],
                ] as Array<[string, Pt, Pt, number]>
              ).map(([id, P, Q, len]) => (
                <text
                  key={id}
                  x={(P.x + Q.x) / 2 + (geo.centroid.x - (P.x + Q.x) / 2) * 0.18}
                  y={(P.y + Q.y) / 2 + (geo.centroid.y - (P.y + Q.y) / 2) * 0.18 + 4}
                  textAnchor="middle"
                  className="explore-side-label"
                >
                  {fmt(len)}
                </text>
              ))}

              {(['A', 'B', 'C'] as VertexKey[]).map((key) => {
                const P = pts[key];
                const active = dragging === key || hover === key;
                return (
                  <g
                    key={key}
                    className="explore-vertex"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      startDrag(key);
                    }}
                    onPointerOver={() => setHover(key)}
                    onPointerLeave={() => setHover((h) => (h === key ? null : h))}
                  >
                    <circle cx={P.x} cy={P.y} r={active ? 34 : 28} fill="url(#vertexGlow)" opacity={active ? 0.9 : 0.5} />
                    <circle cx={P.x} cy={P.y} r={active ? 12 : 10} className="explore-vertex-dot" filter="url(#softGlow)" />
                    <text x={P.x + (P.x < geo.centroid.x ? -22 : 22)} y={P.y + (P.y < geo.centroid.y ? -14 : 26)} textAnchor="middle" className="explore-vertex-label">
                      {VERTEX_LABELS[key]}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="explore-hint">
              <Icon name="target" size={14} /> نقطه‌های درخشان را بکش؛ همه اندازه‌ها زنده به‌روز می‌شوند.
            </div>
          </div>
        </section>

        <aside className="explore-panel">
          <section className="panel explore-readout">
            <h3>ویژگی‌های مثلث</h3>
            <div className="explore-badges">
              <span className="type-badge">{geo.sideType}</span>
              <span className="type-badge alt">{geo.angleType}</span>
            </div>
            <div className="explore-stats-grid">
              <div>
                <small>مساحت</small>
                <b>{fmt(geo.area, 1)}</b>
              </div>
              <div>
                <small>محیط</small>
                <b>{fmt(geo.perimeter, 1)}</b>
              </div>
              <div>
                <small>بزرگ‌ترین ضلع</small>
                <b>{fmt(geo.largest, 1)}</b>
              </div>
              <div>
                <small>شعاع دایره محیطی</small>
                <b>{geo.circumRadius !== null ? fmt(geo.circumRadius, 1) : '—'}</b>
              </div>
            </div>
          </section>

          <section className="panel explore-readout">
            <h3>زاویه‌ها</h3>
            <div className="angle-row">
              {(
                [
                  ['الف', geo.angleA, '#22d3ee'],
                  ['ب', geo.angleB, '#7c5cff'],
                  ['ج', geo.angleC, '#f472b6'],
                ] as Array<[string, number, string]>
              ).map(([label, ang, color]) => (
                <div key={label} className="angle-item">
                  <span className="angle-label" style={{ color }}>
                    {label}
                  </span>
                  <b>{faNumber(Math.round(ang))}°</b>
                </div>
              ))}
            </div>
            <p className="muted small">مجموع زاویه‌ها همیشه ۱۸۰ درجه است؛ خودت امتحان کن!</p>
          </section>

          <section className="panel explore-readout">
            <h3>قضیه فیثاغورس</h3>
            <p className="explore-pyth">
              {faNumber(fmt(geo.largest, 1))}² {geo.pythState === 'eq' ? '=' : geo.pythState === 'gt' ? '>' : '<'} مجموع مربع دو ضلع دیگر
            </p>
            <div className={`pyth-result ${geo.pythState}`}>
              {geo.pythState === 'eq'
                ? '✓ مثلث قائم‌الزاویه است: مربع بزرگ‌ترین ضلع با مجموع مربع دو ضلع دیگر برابر است.'
                : geo.pythState === 'gt'
                  ? 'زاویه روبه‌روی بزرگ‌ترین ضلع منفرجه است (مربع آن بزرگ‌تر از مجموع دو مربع دیگر است).'
                  : 'زاویه روبه‌روی بزرگ‌ترین ضلع حاده است (مربع آن کوچک‌تر از مجموع دو مربع دیگر است).'}
            </div>
          </section>

          <section className="panel explore-readout explore-links">
            <h3>در ریاضی‌کده بیشتر بدان</h3>
            <Link to="/concept/similarity" className="explore-link">
              <Icon name="book" size={16} /> درسنامه تشابه و مثلث‌ها
            </Link>
            <Link to="/lab/similarity" className="explore-link">
              <Icon name="flask" size={16} /> آزمایشگاه تشابه
            </Link>
            <Link to="/formulas" className="explore-link">
              <Icon name="sigma" size={16} /> فرمول‌نامه هندسه
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
