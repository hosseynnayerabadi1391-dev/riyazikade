import { useId, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Concept } from '../data/types';
import { LEVEL_LABELS } from '../data/types';
import { conceptMastery, useAppState } from '../lib/store';
import { faNumber } from '../lib/grade';
import { MathText } from '../lib/math';
import SetsLab from '../labs/SetsLab';
import AbsoluteValueLab from '../labs/AbsoluteValueLab';
import SimilarityLab from '../labs/SimilarityLab';
import LineEquationLab from '../labs/LineEquationLab';
import SystemLab from '../labs/SystemLab';
import SolidLab from '../labs/SolidLab';
import AlgebraLab from '../labs/AlgebraLab';
import RootLab from '../labs/RootLab';
import InequalityLab from '../labs/InequalityLab';
import ProbabilityLab from '../labs/ProbabilityLab';

export function LabRenderer({ labKey, conceptId }: { labKey: string; conceptId?: string }) {
  switch (labKey) {
    case 'sets':
      return <SetsLab />;
    case 'absolute':
      return <AbsoluteValueLab />;
    case 'similarity':
      return <SimilarityLab />;
    case 'line':
      return <LineEquationLab />;
    case 'system':
      return <SystemLab />;
    case 'solids':
      return <SolidLab initialShape={conceptId === 'sphere' ? 'sphere' : 'cone'} />;
    case 'algebra':
      return <AlgebraLab />;
    case 'roots':
      return <RootLab />;
    case 'inequality':
      return <InequalityLab />;
    case 'probability':
      return <ProbabilityLab />;
    default:
      return null;
  }
}

export function ProgressRing({ value, size = 54, stroke = 6, color }: { value: number; size?: number; stroke?: number; color?: string }) {
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = circumference - (clamped / 100) * circumference;
  const gradId = `ring-grad-${gid}`;
  const useGradient = !color;
  return (
    <svg width={size} height={size} className="progress-ring" viewBox={`0 0 ${size} ${size}`}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--accent-2)" />
          <stop offset="55%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="var(--accent-3)" />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(15,35,70,0.08)" strokeWidth={stroke} />
      <circle
        className="progress-ring-fill"
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={useGradient ? `url(#${gradId})` : color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.22, 1, 0.36, 1)' }}
      />
      <text x="50%" y="52%" dominantBaseline="middle" textAnchor="middle" className="progress-ring-text" fill="#0f1b33">
        {faNumber(Math.round(clamped))}٪
      </text>
    </svg>
  );
}

export function MasteryBar({ value, color = '#22d3ee' }: { value: number; color?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="mastery-bar" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="mastery-bar-fill" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function SpecialBadge() {
  return <span className="badge badge-special">⭐ امتیاز ویژه</span>;
}

export function LevelChip({ level }: { level: keyof typeof LEVEL_LABELS }) {
  return <span className={`chip chip-level level-${level}`}>{LEVEL_LABELS[level]}</span>;
}

export function PageHeader({ title, subtitle, icon, color, children }: { title: string; subtitle?: string; icon?: ReactNode; color?: string; children?: ReactNode }) {
  return (
    <header className="page-header" style={color ? ({ '--ph-accent': color } as CSSProperties) : undefined}>
      <span className="page-header-pattern" aria-hidden="true" />
      <span className="page-header-glow" aria-hidden="true" />
      {icon && <div className="page-header-icon" style={color ? { color } : undefined}>{icon}</div>}
      <div className="page-header-text">
        <h1>{title}</h1>
        {subtitle && (
          <p>
            {subtitle.split(/(\*\*[^*]+\*\*)/g).map((seg, i) =>
              seg.startsWith('**') && seg.endsWith('**') && seg.length > 4 ? (
                <strong key={i}>
                  <MathText text={seg.slice(2, -2)} />
                </strong>
              ) : (
                <MathText key={i} text={seg} />
              )
            )}
          </p>
        )}
      </div>
      {children && <div className="page-header-extra">{children}</div>}
    </header>
  );
}

export function ConceptCard({ concept, color }: { concept: Concept; color: string }) {
  const state = useAppState();
  const mastery = conceptMastery(state, concept.id);
  const started = (state.conceptStats[concept.id]?.seen ?? 0) > 0;
  return (
    <article className="concept-card" style={{ '--accent': color } as CSSProperties}>
      <div className="concept-card-top">
        <span className="concept-icon" style={{ background: `${color}22`, color }}>
          {concept.icon}
        </span>
        <div className="concept-card-head">
          <h3>
            <Link to={`/concept/${concept.id}`}>{concept.title}</Link>
          </h3>
          <p>{concept.tagline}</p>
        </div>
        {concept.special && <SpecialBadge />}
      </div>
      <div className="concept-card-meta">
        <span className="meta-pill">{concept.questions.length} سؤال</span>
        {concept.lab && <span className="meta-pill">🔬 آزمایشگاه</span>}
        <span className="meta-pill">{started ? `تسلط ${Math.round(mastery)}٪` : 'شروع‌نشده'}</span>
      </div>
      <MasteryBar value={mastery} color={color} />
      <div className="concept-card-actions">
        <Link className="btn btn-ghost btn-sm" to={`/concept/${concept.id}`}>
          درسنامه و آزمایشگاه
        </Link>
        <Link className="btn btn-primary btn-sm" to={`/practice/${concept.id}`}>
          تمرین تطبیقی
        </Link>
      </div>
    </article>
  );
}
