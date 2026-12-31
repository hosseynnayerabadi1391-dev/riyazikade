import { useMemo, type CSSProperties } from 'react';

export interface RadarDatum {
  label: string;
  value: number;
  color?: string;
}

export function RadarChart({ data, size = 320 }: { data: RadarDatum[]; size?: number }) {
  const cx = size / 2;
  const cy = size / 2 + 4;
  const radius = size * 0.33;
  const n = Math.max(3, data.length);

  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const point = (i: number, r: number) => {
    const a = angle(i);
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
  };

  const rings = [0.25, 0.5, 0.75, 1];
  const polygonPoints = data
    .map((d, i) => {
      const r = (Math.max(0, Math.min(100, d.value)) / 100) * radius;
      const [x, y] = point(i, r);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="radar-chart" role="img" aria-label="نمودار تسلط بر فصل‌ها">
      <defs>
        <linearGradient id="radar-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--accent-2)" stopOpacity="0.42" />
          <stop offset="100%" stopColor="var(--accent-3)" stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id="radar-stroke" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="var(--accent-3)" />
        </linearGradient>
        <filter id="radar-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {rings.map((ring, ri) => (
        <polygon
          key={ring}
          points={data.map((_, i) => point(i, radius * ring).map((v) => v.toFixed(1)).join(',')).join(' ')}
          className={`radar-ring${ri === rings.length - 1 ? ' radar-ring-outer' : ''}`}
        />
      ))}
      {data.map((d, i) => {
        const [x, y] = point(i, radius);
        const [lx, ly] = point(i, radius + 26);
        const anchor = Math.abs(lx - cx) < 8 ? 'middle' : lx > cx ? 'start' : 'end';
        return (
          <g key={d.label}>
            <line x1={cx} y1={cy} x2={x} y2={y} className="radar-axis" />
            <text x={lx} y={ly + 4} textAnchor={anchor} className="radar-label">
              {d.label}
            </text>
          </g>
        );
      })}
      <polygon points={polygonPoints} fill="url(#radar-fill)" stroke="url(#radar-stroke)" strokeWidth="2.4" strokeLinejoin="round" filter="url(#radar-glow)" className="radar-shape" />
      {data.map((d, i) => {
        const r = (Math.max(0, Math.min(100, d.value)) / 100) * radius;
        const [x, y] = point(i, r);
        return (
          <g key={d.label} className="radar-dot" style={{ animationDelay: `${120 + i * 60}ms` }}>
            <circle cx={x} cy={y} r="8" fill={d.color ?? 'var(--accent)'} opacity="0.18" />
            <circle cx={x} cy={y} r="4.2" fill={d.color ?? 'var(--accent)'} stroke="#ffffff" strokeWidth="2" />
          </g>
        );
      })}
    </svg>
  );
}

function dateKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function ActivityHeatmap({ counts, days = 28 }: { counts: Record<string, number>; days?: number }) {
  const cells = useMemo(() => {
    const out: Array<{ key: string; count: number; label: string }> = [];
    const today = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = dateKey(d);
      let label = '';
      try {
        label = new Intl.DateTimeFormat('fa-IR', { day: 'numeric', month: 'short' }).format(d);
      } catch {
        label = key;
      }
      out.push({ key, count: counts[key] ?? 0, label });
    }
    return out;
  }, [counts, days]);

  const total = cells.reduce((a, c) => a + c.count, 0);
  const activeDays = cells.filter((c) => c.count > 0).length;
  const level = (c: number) => (c === 0 ? 0 : c <= 2 ? 1 : c <= 5 ? 2 : c <= 9 ? 3 : 4);

  return (
    <div className="heatmap-wrap">
      <div className="heatmap" dir="ltr">
        {cells.map((c, i) => (
          <span
            key={c.key}
            className={`heat-cell heat-${level(c.count)}`}
            style={{ animationDelay: `${Math.min(600, i * 18)}ms` }}
            title={`${c.label}: ${c.count} فعالیت`}
          />
        ))}
      </div>
      <div className="heatmap-legend">
        <span>
          {activeDays} روز فعال از {days} روز گذشته • مجموع {total} فعالیت
        </span>
        <span className="heat-legend-scale">
          کم
          <i className="heat-cell heat-0" />
          <i className="heat-cell heat-1" />
          <i className="heat-cell heat-2" />
          <i className="heat-cell heat-3" />
          <i className="heat-cell heat-4" />
          زیاد
        </span>
      </div>
    </div>
  );
}

export interface BarDatum {
  label: string;
  total: number;
  correct: number;
  color: string;
}

export function LevelBars({ data }: { data: BarDatum[] }) {
  const max = Math.max(1, ...data.map((d) => d.total));
  return (
    <div className="level-bars">
      {data.map((d, i) => (
        <div key={d.label} className="level-bar-row" style={{ '--i': i } as CSSProperties}>
          <span className="level-bar-label">{d.label}</span>
          <div className="level-bar-track">
            <div className="level-bar-total" style={{ width: `${(d.total / max) * 100}%`, background: `${d.color}33`, animationDelay: `${i * 70}ms` }} />
            <div
              className="level-bar-correct"
              style={{ width: `${(d.correct / max) * 100}%`, background: `linear-gradient(270deg, ${d.color}, ${d.color}cc)`, animationDelay: `${i * 70 + 60}ms` }}
            />
          </div>
          <span className="level-bar-value">
            {d.correct}/{d.total}
          </span>
        </div>
      ))}
    </div>
  );
}

export function DonutChart({ segments, size = 120, stroke = 14, centerLabel }: { segments: Array<{ value: number; color: string; label: string }>; size?: number; stroke?: number; centerLabel?: string }) {
  const total = Math.max(1, segments.reduce((a, s) => a + s.value, 0));
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="donut-chart" role="img" aria-label="نمودار دونات">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(15,35,70,0.08)" strokeWidth={stroke} />
      {segments.map((s) => {
        const len = (s.value / total) * circ;
        const dash = `${len} ${circ - len}`;
        const el = (
          <circle
            key={s.label}
            className="donut-seg"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={s.color}
            strokeWidth={stroke}
            strokeDasharray={dash}
            strokeDashoffset={-offset}
            strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        );
        offset += len;
        return el;
      })}
      {centerLabel && (
        <text x="50%" y="52%" dominantBaseline="middle" textAnchor="middle" className="donut-center">
          {centerLabel}
        </text>
      )}
    </svg>
  );
}
