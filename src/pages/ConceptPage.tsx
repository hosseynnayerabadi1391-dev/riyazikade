import type { CSSProperties } from 'react';
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getChapterOfConcept, getConcept } from '../data';
import { LEVEL_LABELS } from '../data/types';
import { conceptMastery, markToday, markVisited, setLastConcept, useAppState } from '../lib/store';
import { faNumber } from '../lib/grade';
import { MathBlock, MathText } from '../lib/math';
import { LabRenderer, MasteryBar, SpecialBadge } from '../components/ui';
import { Icon } from '../components/Icon';
import { ChapterArt } from '../components/ChapterArt';

type TabKey = 'theory' | 'examples' | 'lab' | 'tips';

export default function ConceptPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const state = useAppState();
  const concept = id ? getConcept(id) : undefined;
  const chapter = concept ? getChapterOfConcept(concept.id) : undefined;
  const initialTab: TabKey = params.get('tab') === 'lab' && concept?.labs?.length ? 'lab' : 'theory';
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [activeLab, setActiveLab] = useState<string>(concept?.labs?.[0] ?? '');

  useEffect(() => {
    if (concept) {
      markVisited(`concept:${concept.id}`);
      markToday('lesson');
      setLastConcept(concept.id);
    }
  }, [concept]);

  useEffect(() => {
    if (tab === 'lab' && activeLab) markVisited(`lab:${activeLab}`);
  }, [tab, activeLab]);

  if (!concept || !chapter) {
    return (
      <div className="page">
        <div className="empty-state">
          <h2>مفهوم پیدا نشد</h2>
          <p>مفهوم مورد نظر وجود ندارد.</p>
          <Link to="/" className="btn btn-primary">
            بازگشت به داشبورد
          </Link>
        </div>
      </div>
    );
  }

  const mastery = conceptMastery(state, concept.id);
  const accent = chapter.color;
  const labs = concept.labs ?? [];
  const tips = concept.tips ?? [];
  const tabs: Array<{ key: TabKey; label: string; icon: string }> = [
    { key: 'theory', label: 'درسنامه', icon: '📘' },
    { key: 'examples', label: 'مثال‌های حل‌شده', icon: '✍️' },
    ...(labs.length ? [{ key: 'lab' as TabKey, label: 'آزمایشگاه تعاملی', icon: '🔬' }] : []),
    ...(tips.length ? [{ key: 'tips' as TabKey, label: 'نکته‌های آزمونی', icon: '💡' }] : []),
  ];

  return (
    <div className="page">
      <div className="breadcrumb">
        <Link to="/">داشبورد</Link>
        <span>/</span>
        <Link to={`/chapter/${chapter.id}`}>
          فصل {faNumber(chapter.id)}: {chapter.title}
        </Link>
        <span>/</span>
        <span>{concept.title}</span>
      </div>

      <header className="concept-hero" style={{ '--accent': accent } as CSSProperties}>
        <ChapterArt chapterId={chapter.id} color={accent} className="concept-hero-art" />
        <div className="concept-hero-icon" style={{ background: `${accent}22`, color: accent }}>
          {concept.icon}
        </div>
        <div className="concept-hero-body">
          <div className="concept-hero-tags">
            <span className="badge" style={{ background: `${accent}22`, color: accent }}>
              فصل {faNumber(chapter.id)} • {chapter.title}
            </span>
            {concept.special && <SpecialBadge />}
          </div>
          <h1>{concept.title}</h1>
          <p>{concept.tagline}</p>
          <div className="concept-hero-meta">
            <div className="concept-mastery">
              <span>تسلط تو: {faNumber(Math.round(mastery))}٪</span>
              <MasteryBar value={mastery} color={accent} />
            </div>
            <div className="concept-hero-actions">
              <Link to={`/practice/${concept.id}`} className="btn btn-primary">
                <Icon name="play" size={16} /> شروع تمرین تطبیقی ({faNumber(concept.questions.length)} سؤال)
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="tabs" role="tablist">
        {tabs.map((t) => (
          <button key={t.key} role="tab" aria-selected={tab === t.key} className={`tab${tab === t.key ? ' active' : ''}`} onClick={() => setTab(t.key)}>
            <span>{t.icon}</span> {t.label}
          </button>
        ))}
      </div>

      {tab === 'theory' && (
        <div className="tab-panel">
          <section className="panel">
            <h2>
              <Icon name="target" size={18} /> اهداف یادگیری
            </h2>
            <ul className="objective-list">
              {concept.objectives.map((o, i) => (
                <li key={i}>
                  <MathText text={o} />
                </li>
              ))}
            </ul>
          </section>
          {concept.theory.map((t, i) => (
            <section key={i} className="panel theory-panel">
              <h2>
                <span className="theory-num">{faNumber(i + 1)}</span> {t.title}
              </h2>
              <p className="theory-body">
                <MathText text={t.body} />
              </p>
              {t.formula && (
                <div className="formula-box" style={{ borderColor: `${accent}55` }}>
                  <MathBlock tex={t.formula} />
                </div>
              )}
            </section>
          ))}
          <div className="next-cta">
            <div>
              <h3>آماده‌ای مثال‌ها را ببینی؟</h3>
              <p>مثال‌های حل‌شده گام‌به‌گام و سپس آزمایشگاه تعاملی منتظرت هستند.</p>
            </div>
            <div className="next-cta-actions">
              <button className="btn btn-ghost" onClick={() => setTab('examples')}>
                مثال‌های حل‌شده
              </button>
              <Link to={`/practice/${concept.id}`} className="btn btn-primary">
                شروع تمرین
              </Link>
            </div>
          </div>
        </div>
      )}

      {tab === 'examples' && (
        <div className="tab-panel">
          {concept.examples.map((ex, i) => (
            <section key={i} className="panel example-panel">
              <div className="example-head">
                <span className="example-num">مثال {faNumber(i + 1)}</span>
                <p>
                  <MathText text={ex.problem} />
                </p>
              </div>
              <ol className="example-steps">
                {ex.steps.map((s, j) => (
                  <li key={j}>
                    <MathText text={s} />
                  </li>
                ))}
              </ol>
            </section>
          ))}
          <div className="next-cta">
            <div>
              <h3>حالا نوبت توست!</h3>
              <p>با تمرین تطبیقی، سؤال‌ها بر اساس سطح و پاسخ‌هایت چیده می‌شوند.</p>
            </div>
            <Link to={`/practice/${concept.id}`} className="btn btn-primary">
              <Icon name="play" size={16} /> شروع تمرین تطبیقی
            </Link>
          </div>
        </div>
      )}

      {tab === 'lab' && labs.length > 0 && (
        <div className="tab-panel">
          <section className="panel lab-panel">
            <div className="lab-panel-head">
              <h2>🔬 آزمایشگاه تعاملی {concept.title}</h2>
              <p>پارامترها را تغییر بده، نتیجه را زنده ببین و شهود ریاضی‌ات را بساز.</p>
              {labs.length > 1 && (
                <div className="chapter-chips" style={{ marginTop: 10 }}>
                  {labs.map((key, i) => (
                    <button key={key} className={`chip${activeLab === key ? ' active' : ''}`} onClick={() => setActiveLab(key)}>
                      آزمایشگاه {faNumber(i + 1)}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <LabRenderer labKey={activeLab} conceptId={concept.id} />
          </section>
          <div className="next-cta">
            <div>
              <h3>مفهوم را در عمل دیدی؟</h3>
              <p>حالا با تمرین‌های سطح‌بندی‌شده از کتاب درسی تا سمپاد، آن را تثبیت کن.</p>
            </div>
            <Link to={`/practice/${concept.id}`} className="btn btn-primary">
              تمرین تطبیقی
            </Link>
          </div>
        </div>
      )}

      {tab === 'tips' && (
        <div className="tab-panel">
          <section className="panel">
            <h2>
              <Icon name="bulb" size={18} /> نکته‌های طلایی آزمون
            </h2>
            <div className="tips-grid">
              {tips.map((tip, i) => (
                <div key={i} className="tip-card" style={{ '--accent': accent } as CSSProperties}>
                  <span className="tip-num">{faNumber(i + 1)}</span>
                  <p>
                    <MathText text={tip} />
                  </p>
                </div>
              ))}
            </div>
          </section>
          <div className="next-cta">
            <div>
              <h3>نکته‌ها را یاد گرفتی؟</h3>
              <p>همین حالا با تمرین تطبیقی آن‌ها را در عمل به کار ببر.</p>
            </div>
            <Link to={`/practice/${concept.id}`} className="btn btn-primary">
              شروع تمرین
            </Link>
          </div>
        </div>
      )}

      <section className="panel level-preview">
        <h2>
          <Icon name="layers" size={18} /> سطوح سؤال‌ها در این مفهوم
        </h2>
        <div className="level-preview-grid">
          {(['zero', 'book', 'gifted', 'sampad'] as const).map((lv) => {
            const count = concept.questions.filter((q) => q.level === lv).length;
            return (
              <div key={lv} className={`level-preview-item level-${lv}`}>
                <span className={`chip chip-level level-${lv}`}>{LEVEL_LABELS[lv]}</span>
                <b>{faNumber(count)} سؤال</b>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
