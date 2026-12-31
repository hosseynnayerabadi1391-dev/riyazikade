import type { ReactNode } from 'react';

export function ChapterArt({ chapterId, color, className }: { chapterId: number; color: string; className?: string }) {
  const common = { stroke: color, fill: 'none', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const shapes: Record<number, ReactNode> = {
    1: (
      <>
        <circle cx="70" cy="70" r="38" {...common} />
        <circle cx="118" cy="70" r="38" {...common} />
        <circle cx="70" cy="70" r="38" fill={color} opacity="0.12" />
        <circle cx="118" cy="70" r="38" fill={color} opacity="0.12" />
      </>
    ),
    2: (
      <>
        <path d="M20 70 C 50 20, 80 120, 110 70 S 170 20, 200 70" {...common} />
        <circle cx="70" cy="52" r="5" fill={color} />
        <circle cx="140" cy="88" r="5" fill={color} />
        <path d="M70 52 L70 70 M140 88 L140 70" {...common} strokeDasharray="3 4" />
      </>
    ),
    3: (
      <>
        <path d="M30 110 L90 110 L60 40 Z" {...common} />
        <path d="M110 110 L190 110 L150 20 Z" {...common} fill={color} opacity="0.12" />
        <path d="M60 40 L75 33 M90 110 L105 103 M30 110 L45 103" {...common} strokeDasharray="3 4" />
      </>
    ),
    4: (
      <>
        <path d="M25 95 L65 95 L45 30 L25 95" {...common} />
        <path d="M85 95 C 90 60, 130 60, 150 95 S 190 110, 205 70" {...common} />
        <circle cx="150" cy="95" r="4" fill={color} />
      </>
    ),
    5: (
      <>
        <rect x="35" y="40" width="70" height="70" {...common} />
        <path d="M35 75 H105 M70 40 V110" {...common} />
        <rect x="70" y="75" width="60" height="60" {...common} fill={color} opacity="0.14" />
        <path d="M130 75 H190 V135 H130 Z" {...common} strokeDasharray="4 5" />
      </>
    ),
    6: (
      <>
        <path d="M25 40 V110 H200" {...common} />
        <path d="M30 105 L190 35" {...common} strokeWidth="3" />
        <path d="M80 90 L170 90 M110 70 L110 130" {...common} strokeDasharray="3 5" />
        <circle cx="110" cy="70" r="6" fill={color} />
      </>
    ),
    7: (
      <>
        <path d="M50 35 A 45 45 0 0 1 50 125 Z" {...common} fill={color} opacity="0.14" />
        <path d="M110 35 A 45 45 0 0 1 110 125 Z" {...common} strokeDasharray="4 5" />
        <path d="M160 60 H205 M160 80 H195 M160 100 H185" {...common} />
      </>
    ),
    8: (
      <>
        <ellipse cx="70" cy="105" rx="40" ry="14" {...common} />
        <path d="M30 105 L70 35 L110 105" {...common} />
        <circle cx="155" cy="80" r="40" {...common} fill={color} opacity="0.12" />
        <ellipse cx="155" cy="80" rx="40" ry="14" {...common} />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 220 140" className={className ?? 'chapter-art'} aria-hidden="true">
      <g opacity="0.55">{shapes[chapterId] ?? shapes[1]}</g>
    </svg>
  );
}
