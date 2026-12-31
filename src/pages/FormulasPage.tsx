import type { CSSProperties } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CHAPTERS, FORMULAS } from '../data';
import { faNumber } from '../lib/grade';
import { MathBlock, MathText } from '../lib/math';
import { markVisited } from '../lib/store';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/ui';

export default function FormulasPage() {
  const [query, setQuery] = useState('');
  const [chapterFilter, setChapterFilter] = useState<number | 'all'>('all');

  useEffect(() => {
    markVisited('formulas');
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim();
    return FORMULAS.filter((f) => {
      if (chapterFilter !== 'all' && f.chapterId !== chapterFilter) return false;
      if (!q) return true;
      const chapter = CHAPTERS.find((c) => c.id === f.chapterId);
      return f.title.includes(q) || (f.note ?? '').includes(q) || (chapter?.title.includes(q) ?? false);
    });
  }, [query, chapterFilter]);

  const grouped = CHAPTERS.map((ch) => ({
    chapter: ch,
    items: filtered.filter((f) => f.chapterId === ch.id),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="page">
      <PageHeader
        title="فرمول‌نامه ریاضی نهم"
        subtitle="همه فرمول‌های مهم ۸ فصل کتاب درسی، یک‌جا و قابل جست‌وجو — برای مرور سریع قبل از آزمون"
        icon={<Icon name="sigma" size={26} />}
        color="#22d3ee"
      />

      <div className="formula-toolbar">
        <div className="search-box">
          <Icon name="search" size={18} />
          <input type="text" placeholder="جست‌وجو در فرمول‌ها؛ مثلاً حجم، اتحاد، شیب..." value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="chapter-chips">
          <button className={`chip${chapterFilter === 'all' ? ' active' : ''}`} onClick={() => setChapterFilter('all')}>
            همه فصل‌ها
          </button>
          {CHAPTERS.map((ch) => (
            <button key={ch.id} className={`chip${chapterFilter === ch.id ? ' active' : ''}`} onClick={() => setChapterFilter(ch.id)}>
              {ch.icon} فصل {faNumber(ch.id)}
            </button>
          ))}
        </div>
      </div>

      {grouped.length === 0 && (
        <div className="empty-state">
          <h2>فرمولی پیدا نشد</h2>
          <p>عبارت دیگری را جست‌وجو کنید.</p>
        </div>
      )}

      {grouped.map(({ chapter, items }) => (
        <section key={chapter.id} className="formula-section" style={{ '--accent': chapter.color } as CSSProperties}>
          <div className="formula-section-head">
            <span className="chapter-icon" style={{ background: `${chapter.color}22`, color: chapter.color }}>
              {chapter.icon}
            </span>
            <div>
              <h2>
                فصل {faNumber(chapter.id)}: {chapter.title}
              </h2>
              <small>{faNumber(items.length)} فرمول</small>
            </div>
            <Link to={`/chapter/${chapter.id}`} className="btn btn-ghost btn-sm">
              فصل کامل
            </Link>
          </div>
          <div className="formula-grid">
            {items.map((f) => (
              <article key={f.id} className="formula-card">
                <h3>{f.title}</h3>
                <div className="formula-box" style={{ borderColor: `${chapter.color}55` }}>
                  <MathBlock tex={f.tex} />
                </div>
                {f.note && (
                  <p className="formula-note">
                    <MathText text={f.note} />
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
