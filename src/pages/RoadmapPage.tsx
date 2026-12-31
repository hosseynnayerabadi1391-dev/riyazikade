import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ALL_CONCEPTS, CHAPTERS } from '../data';
import { faNumber } from '../lib/grade';
import { conceptMastery, overallStats, useAppState } from '../lib/store';
import { Icon } from '../components/Icon';
import { MasteryBar, PageHeader } from '../components/ui';

function statusOf(mastery: number, started: boolean): { label: string; cls: string } {
  if (!started) return { label: 'شروع‌نشده', cls: 'todo' };
  if (mastery >= 75) return { label: 'تسلط خوب', cls: 'mastered' };
  if (mastery >= 40) return { label: 'در حال پیشرفت', cls: 'progress' };
  return { label: 'نیاز به تمرین', cls: 'weak' };
}

export default function RoadmapPage() {
  const state = useAppState();
  const stats = overallStats(state);

  return (
    <div className="page">
      <PageHeader
        title="نقشه راه یادگیری"
        subtitle="مسیر کامل ریاضی نهم از صفر تا سمپاد؛ ۸ فصل و ۱۶ مفهوم را گام‌به‌گام طی کن."
        icon={<Icon name="compass" size={26} />}
        color="#7c5cff"
      >
        <div className="roadmap-overall">
          <span>میانگین تسلط</span>
          <b>{faNumber(stats.mastery)}٪</b>
        </div>
      </PageHeader>

      <div className="roadmap-legend">
        <span>
          <i className="legend-dot mastered" /> تسلط خوب (۷۵٪+)
        </span>
        <span>
          <i className="legend-dot progress" /> در حال پیشرفت
        </span>
        <span>
          <i className="legend-dot weak" /> نیاز به تمرین
        </span>
        <span>
          <i className="legend-dot todo" /> شروع‌نشده
        </span>
      </div>

      <div className="roadmap">
        {CHAPTERS.map((ch) => {
          const mastery = ch.concepts.length
            ? Math.round(ch.concepts.reduce((acc, c) => acc + conceptMastery(state, c.id), 0) / ch.concepts.length)
            : 0;
          return (
            <section key={ch.id} className="roadmap-chapter" style={{ '--accent': ch.color } as CSSProperties}>
              <div className="roadmap-chapter-head">
                <span className="roadmap-chapter-badge" style={{ background: `${ch.color}22`, color: ch.color }}>
                  {ch.icon}
                </span>
                <div className="roadmap-chapter-title">
                  <small>فصل {faNumber(ch.id)}</small>
                  <h2>{ch.title}</h2>
                </div>
                <div className="roadmap-chapter-progress">
                  <MasteryBar value={mastery} color={ch.color} />
                  <span>{faNumber(mastery)}٪</span>
                </div>
              </div>
              <div className="roadmap-nodes">
                {ch.concepts.map((concept) => {
                  const started = (state.conceptStats[concept.id]?.seen ?? 0) > 0;
                  const m = conceptMastery(state, concept.id);
                  const st = statusOf(m, started);
                  return (
                    <Link key={concept.id} to={`/concept/${concept.id}`} className={`roadmap-node ${st.cls}`}>
                      <span className="roadmap-node-dot" style={{ borderColor: ch.color }}>
                        <span style={{ background: ch.color, width: `${Math.max(8, m)}%` }} />
                      </span>
                      <div className="roadmap-node-card">
                        <div className="roadmap-node-top">
                          <h3>
                            {concept.title} {concept.special && <span title="مفهوم امتیاز ویژه">⭐</span>}
                          </h3>
                          <span className={`roadmap-status ${st.cls}`}>{st.label}</span>
                        </div>
                        <p>{concept.tagline}</p>
                        <div className="roadmap-node-meta">
                          <span>
                            <Icon name="book" size={14} /> {faNumber(concept.questions.length)} سؤال
                          </span>
                          {concept.labs && concept.labs.length > 0 && (
                            <span>
                              <Icon name="flask" size={14} /> {faNumber(concept.labs.length)} آزمایشگاه
                            </span>
                          )}
                          {concept.tips && concept.tips.length > 0 && (
                            <span>
                              <Icon name="bulb" size={14} /> {faNumber(concept.tips.length)} نکته
                            </span>
                          )}
                          <span className="roadmap-node-cta">
                            {started ? 'ادامه' : 'شروع'} <Icon name="arrowLeft" size={14} />
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <section className="panel">
        <h2>
          <Icon name="sparkles" size={18} /> پیشنهاد بعدی
        </h2>
        <p className="muted">
          {stats.answered === 0
            ? 'از فصل ۱ شروع کن؛ اولین مفهوم را باز کن، درسنامه را بخوان و تمرین تطبیقی را بزن.'
            : `تا اینجا ${faNumber(stats.answered)} سؤال پاسخ داده‌ای. برای ادامه، سراغ مفاهیمی برو که وضعیت «نیاز به تمرین» دارند.`}
        </p>
        <div className="roadmap-next-actions">
          <Link to={`/concept/${ALL_CONCEPTS[0].id}`} className="btn btn-primary">
            <Icon name="play" size={16} /> شروع از فصل ۱
          </Link>
          <Link to="/ai" className="btn btn-ghost">
            <Icon name="robot" size={16} /> برنامه شخصی من
          </Link>
        </div>
      </section>
    </div>
  );
}
