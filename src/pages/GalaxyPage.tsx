import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CHAPTERS, getConcept } from '../data';
import { conceptMastery, markVisited, useAppState } from '../lib/store';
import { faNumber } from '../lib/grade';
import { MasteryBar, PageHeader } from '../components/ui';
import { Icon } from '../components/Icon';

const VIEW_W = 900;
const VIEW_H = 620;
const CX = 450;
const CY = 312;
const RX = 258;
const RY = 198;
const CLUSTER_R = 54;

const LINKS: Array<[string, string]> = [
  ['sets-probability', 'real-numbers'],
  ['real-numbers', 'absolute-value'],
  ['real-numbers', 'roots'],
  ['roots', 'exponents'],
  ['reasoning-proof', 'similarity'],
  ['similarity', 'pyramid-cone'],
  ['exponents', 'algebraic-expressions'],
  ['exponents', 'sphere'],
  ['algebraic-expressions', 'identities'],
  ['identities', 'polynomial-division'],
  ['identities', 'rational-expressions'],
  ['polynomial-division', 'rational-expressions'],
  ['identities', 'inequalities'],
  ['line-equation', 'linear-systems'],
  ['linear-systems', 'inequalities'],
  ['rational-expressions', 'inequalities'],
];

interface StarNode {
  id: string;
  title: string;
  icon: string;
  special: boolean;
  chapterId: number;
  color: string;
  x: number;
  y: number;
  r: number;
}

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export default function GalaxyPage() {
  const state = useAppState();
  const navigate = useNavigate();
  const [hover, setHover] = useState<string | null>(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const svgRef = useRef<SVGSVGElement>(null);
  const panRef = useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(null);
  const movedRef = useRef(false);

  useEffect(() => {
    markVisited('galaxy');
  }, []);

  const nodes = useMemo<StarNode[]>(() => {
    const out: StarNode[] = [];
    CHAPTERS.forEach((ch, ci) => {
      const angle = (ci / CHAPTERS.length) * Math.PI * 2 - Math.PI / 2;
      const ccx = CX + Math.cos(angle) * RX;
      const ccy = CY + Math.sin(angle) * RY;
      const n = ch.concepts.length;
      ch.concepts.forEach((c, k) => {
        const a2 = (k / Math.max(1, n)) * Math.PI * 2 + ci * 0.9;
        const rr = n > 1 ? CLUSTER_R : 0;
        out.push({
          id: c.id,
          title: c.title,
          icon: c.icon,
          special: c.special,
          chapterId: ch.id,
          color: ch.color,
          x: ccx + Math.cos(a2) * rr,
          y: ccy + Math.sin(a2) * rr,
          r: c.special ? 25 : 21,
        });
      });
    });
    return out;
  }, []);

  const nodeMap = useMemo(() => {
    const map = new Map<string, StarNode>();
    nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [nodes]);

  const chapterCenters = useMemo(() => {
    return CHAPTERS.map((ch, ci) => {
      const angle = (ci / CHAPTERS.length) * Math.PI * 2 - Math.PI / 2;
      return { ch, x: CX + Math.cos(angle) * RX, y: CY + Math.sin(angle) * RY };
    });
  }, []);

  const edges = useMemo(() => {
    const list: Array<{ from: StarNode; to: StarNode; kind: 'chapter' | 'link' }> = [];
    for (const ch of CHAPTERS) {
      for (let i = 0; i < ch.concepts.length; i++) {
        for (let j = i + 1; j < ch.concepts.length; j++) {
          const a = nodeMap.get(ch.concepts[i].id);
          const b = nodeMap.get(ch.concepts[j].id);
          if (a && b) list.push({ from: a, to: b, kind: 'chapter' });
        }
      }
    }
    for (const [a, b] of LINKS) {
      const na = nodeMap.get(a);
      const nb = nodeMap.get(b);
      if (na && nb) list.push({ from: na, to: nb, kind: 'link' });
    }
    return list;
  }, [nodeMap]);

  const stars = useMemo(() => {
    const rnd = seeded(20261230);
    return Array.from({ length: 110 }, () => ({
      x: rnd() * VIEW_W,
      y: rnd() * VIEW_H,
      r: 0.4 + rnd() * 1.5,
      o: 0.15 + rnd() * 0.55,
      tw: rnd() * 6,
    }));
  }, []);

  function toSvg(e: ReactPointerEvent): { x: number; y: number } {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((e.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  function onPointerDown(e: ReactPointerEvent<SVGSVGElement>) {
    const p = toSvg(e);
    panRef.current = { startX: p.x, startY: p.y, ox: view.x, oy: view.y };
    movedRef.current = false;
  }

  function onPointerMove(e: ReactPointerEvent<SVGSVGElement>) {
    if (!panRef.current) return;
    const p = toSvg(e);
    const dx = p.x - panRef.current.startX;
    const dy = p.y - panRef.current.startY;
    if (Math.hypot(dx, dy) > 4) movedRef.current = true;
    if (movedRef.current) {
      setView((v) => ({ ...v, x: panRef.current!.ox + dx, y: panRef.current!.oy + dy }));
    }
  }

  function onPointerUp() {
    panRef.current = null;
  }

  function zoom(delta: number) {
    setView((v) => ({ ...v, k: Math.max(0.65, Math.min(1.9, Math.round((v.k + delta) * 100) / 100)) }));
  }

  function reset() {
    setView({ x: 0, y: 0, k: 1 });
  }

  function openNode(id: string) {
    if (movedRef.current) return;
    navigate(`/concept/${id}`);
  }

  const hovered = hover ? getConcept(hover) : undefined;
  const hoveredChapter = hovered ? CHAPTERS.find((c) => c.id === hovered.chapterId) : undefined;
  const hoveredMastery = hovered ? conceptMastery(state, hovered.id) : 0;
  const active = hover ? nodeMap.get(hover) : undefined;

  return (
    <div className="page galaxy-page">
      <PageHeader
        title="کهکشان دانش ریاضی‌کده"
        subtitle="۱۶ مفهوم ریاضی نهم را مثل ستاره‌های یک کهکشان ببین؛ هر ستاره‌ای که روشن‌تر است، تسلط تو در آن بیشتر است. روی ستاره‌ها بزن تا واردشان شوی."
        icon={<Icon name="orbit" size={26} />}
        color="#a78bfa"
      />

      <div className="galaxy-layout">
        <section className="panel galaxy-panel">
          <div className="galaxy-toolbar">
            <div className="galaxy-legend">
              <span>
                <i className="legend-dot low" /> شروع‌نشده
              </span>
              <span>
                <i className="legend-dot mid" /> در حال یادگیری
              </span>
              <span>
                <i className="legend-dot high" /> تسلط بالا
              </span>
            </div>
            <div className="galaxy-controls">
              <button className="icon-btn" onClick={() => zoom(0.15)} aria-label="بزرگ‌نمایی">
                <Icon name="plus" size={16} />
              </button>
              <button className="icon-btn" onClick={() => zoom(-0.15)} aria-label="کوچک‌نمایی">
                <span className="zoom-minus">−</span>
              </button>
              <button className="icon-btn" onClick={reset} aria-label="بازنشانی نما">
                <Icon name="refresh" size={16} />
              </button>
            </div>
          </div>

          <div className="galaxy-svg-wrap">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
              className="galaxy-svg"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerLeave={onPointerUp}
            >
              <defs>
                <radialGradient id="galaxyCore" cx="50%" cy="50%">
                  <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.55" />
                  <stop offset="45%" stopColor="#c7d2fe" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="galaxyNebula" cx="50%" cy="50%">
                  <stop offset="0%" stopColor="#f9a8d4" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#f9a8d4" stopOpacity="0" />
                </radialGradient>
                <filter id="galaxyGlow" x="-80%" y="-80%" width="260%" height="260%">
                  <feGaussianBlur stdDeviation="7" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill="transparent" />
              <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
                <ellipse cx={CX} cy={CY} rx={RX + 110} ry={RY + 90} fill="url(#galaxyCore)" />
                <ellipse cx={CX + 150} cy={CY - 120} rx={190} ry={130} fill="url(#galaxyNebula)" />

                {stars.map((s, i) => (
                  <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#8fa8dd" opacity={s.o * 0.8} className="galaxy-star" style={{ animationDelay: `${s.tw}s` }} />
                ))}

                {edges.map((e, i) => {
                  const midX = (e.from.x + e.to.x) / 2 + (CY - (e.from.y + e.to.y) / 2) * 0.08;
                  const midY = (e.from.y + e.to.y) / 2 + ((e.from.x + e.to.x) / 2 - CX) * 0.08;
                  const lit = hover && (e.from.id === hover || e.to.id === hover);
                  return (
                    <path
                      key={i}
                      d={`M ${e.from.x} ${e.from.y} Q ${midX} ${midY} ${e.to.x} ${e.to.y}`}
                      className={`galaxy-edge ${e.kind}${lit ? ' lit' : ''}`}
                    />
                  );
                })}

                {chapterCenters.map(({ ch, x, y }) => (
                  <text key={ch.id} x={x} y={y - 74} textAnchor="middle" className="galaxy-chapter-label">
                    فصل {faNumber(ch.id)}
                  </text>
                ))}

                {nodes.map((n) => {
                  const mastery = conceptMastery(state, n.id);
                  const circ = 2 * Math.PI * (n.r + 6);
                  const isHover = hover === n.id;
                  return (
                    <g
                      key={n.id}
                      className={`galaxy-node${isHover ? ' hover' : ''}`}
                      transform={`translate(${n.x} ${n.y})`}
                      onPointerOver={() => setHover(n.id)}
                      onPointerLeave={() => setHover((h) => (h === n.id ? null : h))}
                      onClick={() => openNode(n.id)}
                    >
                      <circle r={n.r + 20} fill={n.color} opacity={mastery > 0 ? 0.08 + (mastery / 100) * 0.18 : 0.05} />
                      <circle r={n.r + 6} className="galaxy-ring-bg" />
                      <circle
                        r={n.r + 6}
                        className="galaxy-ring"
                        stroke={n.color}
                        strokeDasharray={circ}
                        strokeDashoffset={circ * (1 - Math.min(100, mastery) / 100)}
                        transform="rotate(-90)"
                      />
                      <circle r={n.r} fill="#ffffff" stroke={n.color} strokeOpacity={mastery > 0 ? 0.95 : 0.5} strokeWidth={2} />
                      <text y={n.r * 0.32} textAnchor="middle" className="galaxy-node-icon">
                        {n.icon}
                      </text>
                      <text y={n.r + 22} textAnchor="middle" className="galaxy-node-label">
                        {n.title}
                      </text>
                      {n.special && (
                        <text x={n.r + 2} y={-n.r - 2} textAnchor="middle" className="galaxy-node-star">
                          ★
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>
            <div className="galaxy-hint">
              <Icon name="target" size={14} /> برای جابه‌جایی بکش، با دکمه‌های + و − بزرگ‌نمایی کن و روی هر ستاره بزن تا واردش شوی.
            </div>
          </div>
        </section>

        <aside className="galaxy-info">
          {hovered && active ? (
            <section className="panel galaxy-card" style={{ ['--accent' as string]: active.color }}>
              <div className="galaxy-card-head">
                <span className="galaxy-card-icon" style={{ background: `${active.color}22`, color: active.color }}>
                  {active.icon}
                </span>
                <div>
                  <small>
                    فصل {faNumber(active.chapterId)} • {hoveredChapter?.title}
                  </small>
                  <h3>{hovered.title}</h3>
                </div>
              </div>
              <p>{hovered.tagline}</p>
              <div className="galaxy-card-mastery">
                <span>تسلط تو: {faNumber(Math.round(hoveredMastery))}٪</span>
                <MasteryBar value={hoveredMastery} color={active.color} />
              </div>
              <div className="galaxy-card-actions">
                <Link to={`/concept/${hovered.id}`} className="btn btn-primary btn-sm">
                  <Icon name="book" size={15} /> درسنامه
                </Link>
                <Link to={`/practice/${hovered.id}`} className="btn btn-ghost btn-sm">
                  <Icon name="target" size={15} /> تمرین
                </Link>
              </div>
            </section>
          ) : (
            <section className="panel galaxy-card galaxy-card-empty">
              <div className="empty-illustration">
                <Icon name="orbit" size={30} />
              </div>
              <h3>ستاره‌ای را انتخاب کن</h3>
              <p>با نگه داشتن نشانگر روی هر ستاره، اطلاعات آن مفهوم را اینجا می‌بینی. روی ستاره بزن تا مستقیم وارد درسنامه‌اش شوی.</p>
            </section>
          )}

          <section className="panel galaxy-chapters">
            <h3>فصل‌های کهکشان</h3>
            <div className="galaxy-chapter-list">
              {CHAPTERS.map((ch) => {
                const mastery = ch.concepts.length
                  ? Math.round(ch.concepts.reduce((acc, c) => acc + conceptMastery(state, c.id), 0) / ch.concepts.length)
                  : 0;
                return (
                  <Link key={ch.id} to={`/chapter/${ch.id}`} className="galaxy-chapter-item" style={{ ['--accent' as string]: ch.color }}>
                    <span className="galaxy-chapter-dot" />
                    <span className="galaxy-chapter-name">
                      فصل {faNumber(ch.id)}: {ch.title}
                    </span>
                    <span className="galaxy-chapter-mastery">{faNumber(mastery)}٪</span>
                  </Link>
                );
              })}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
