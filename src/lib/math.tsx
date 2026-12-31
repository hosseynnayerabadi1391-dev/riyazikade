import katex from 'katex';
import 'katex/dist/katex.min.css';
import { useMemo } from 'react';

function render(tex: string, display: boolean): string {
  try {
    return katex.renderToString(tex, {
      displayMode: display,
      throwOnError: false,
      strict: 'ignore',
      output: 'html',
    });
  } catch {
    return tex;
  }
}

type Part = { type: 'text' | 'inline' | 'block'; value: string };

export function parseMath(text: string): Part[] {
  const parts: Part[] = [];
  const regex = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push({ type: 'text', value: text.slice(last, m.index) });
    if (m[1] !== undefined) parts.push({ type: 'block', value: m[1] });
    else parts.push({ type: 'inline', value: m[2] });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ type: 'text', value: text.slice(last) });
  return parts;
}

export function MathText({ text, className }: { text: string; className?: string }) {
  const parts = useMemo(() => parseMath(text), [text]);
  return (
    <span className={`math-text${className ? ` ${className}` : ''}`}>
      {parts.map((p, i) => {
        if (p.type === 'text') return <span key={i}>{p.value}</span>;
        return (
          <span
            key={i}
            className={p.type === 'block' ? 'math-block' : 'math-inline'}
            dangerouslySetInnerHTML={{ __html: render(p.value, p.type === 'block') }}
          />
        );
      })}
    </span>
  );
}

export function MathBlock({ tex }: { tex: string }) {
  return <span className="math-block" dangerouslySetInnerHTML={{ __html: render(tex, true) }} />;
}
