import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ALL_CONCEPTS, CHAPTERS, SPECIAL_CONCEPTS, getConcept } from '../data';
import { LEVEL_LABELS } from '../data/types';
import { recommendConcepts } from '../lib/adaptive';
import { MISSIONS, claimMission, conceptMastery, isMissionClaimed, levelInfo, overallStats, useAppState } from '../lib/store';
import { faNumber } from '../lib/grade';
import { MasteryBar, ProgressRing } from '../components/ui';
import { Icon, type IconName } from '../components/Icon';
import { MathCanvas } from '../components/Aurora';
import { ActivityHeatmap, RadarChart } from '../components/Charts';
import { ChapterArt } from '../components/ChapterArt';
import { CountUp, HeroDecor, TiltCard } from '../components/Visuals';

function todayFa(): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  } catch {
    return '';
  }
}

const QUICK_ACTIONS: Array<{ to: string; label: string; icon: IconName; color: string }> = [
  { to: '/daily', label: 'چالش روزانه', icon: 'calendar', color: '#f59e0b' },
  { to: '/roadmap', label: 'نقشه راه', icon: 'compass', color: '#7c5cff' },
  { to: '/games', label: 'بازی‌های ریاضی', icon: 'gamepad', color: '#f472b6' },
  { to: '/galaxy', label: 'کهکشان دانش', icon: 'orbit', color: '#a78bfa' },
  { to: '/formulas', label: 'فرمول‌نامه', icon: 'sigma', color: '#22d3ee' },
  { to: '/present', label: 'حالت ارائه', icon: 'presentation', color: '#34d399' },
];

const QUICK_TILES: Array<{ to: string; label: string; icon: IconName; tint: string }> = [
  { to: '/ai', label: 'مربی هوشمند', icon: 'robot', tint: '#2563eb' },
  { to: '/solver', label: 'حل‌کننده سؤال', icon: 'camera', tint: '#0d9488' },
  { to: '/daily', label: 'چالش روزانه', icon: 'calendar', tint: '#e11d48' },
  { to: '/labs', label: 'آزمایشگاه‌ها', icon: 'flask', tint: '#7c3aed' },
  { to: '/games', label: 'بازی‌های ریاضی', icon: 'gamepad', tint: '#d97706' },
  { to: '/art', label: 'کارگاه هنر', icon: 'palette', tint: '#db2777' },
  { to: '/explore', label: 'کاوشگر هندسه', icon: 'target', tint: '#059669' },
  { to: '/functions', label: 'کاوشگر معادله خط', icon: 'chart', tint: '#4f46e5' },
];

const AI_TOOLS: Array<{ to: string; title: string; desc: string; icon: IconName; color: string }> = [
  { to: '/ai', title: 'چت‌بات هوشمند', desc: 'گفتگوی فارسی با پاسخ زنده، فرمول‌نویسی و خواندن صوتی', icon: 'robot', color: '#7c5cff' },
  { to: '/solver', title: 'حل‌کننده سؤال', desc: 'مسئله را بنویس یا عکس بگیر؛ گام‌به‌گام حل می‌شود', icon: 'camera', color: '#22d3ee' },
  { to: '/quizgen', title: 'آزمون‌ساز هوشمند', desc: 'آزمون اختصاصی از هر مبحث با پاسخ تشریحی', icon: 'brain', color: '#a78bfa' },
];

const PLAY_CARDS: Array<{ to: string; title: string; desc: string; icon: IconName; color: string; tag: string }> = [
  { to: '/games', title: 'بازی‌های ریاضی', desc: 'چالش سرعت ۶۰ ثانیه‌ای و معمای ۲۴', icon: 'gamepad', color: '#f59e0b', tag: 'جدید' },
  { to: '/explore', title: 'کاوشگر هندسه', desc: 'مثلث را بکش و اندازه‌ها را زنده ببین', icon: 'target', color: '#22d3ee', tag: 'جدید' },
  { to: '/galaxy', title: 'کهکشان دانش', desc: 'نقشه ستاره‌ای ۱۶ مفهوم ریاضی نهم', icon: 'orbit', color: '#a78bfa', tag: 'جدید' },
  { to: '/functions', title: 'کاوشگر معادله خط', desc: 'نمودار خط y = ax + b را با شیب و عرض از مبدأ زنده تغییر بده', icon: 'chart', color: '#2563eb', tag: 'جدید' },
  { to: '/art', title: 'کارگاه هنر ریاضی', desc: 'برخال مندلبروت، مارپیچ طلایی و درخت فیثاغورس را آفلاین رسم کن', icon: 'palette', color: '#db2777', tag: 'جدید' },
  { to: '/labs', title: 'آزمایشگاه‌ها', desc: '۱۰ آزمایشگاه تعاملی برای دیدن و لمس کردن ریاضی', icon: 'flask', color: '#34d399', tag: '۱۰ آزمایشگاه' },
];

const FEATURES: Array<{ to: string; title: string; desc: string; icon: IconName; color: string }> = [
  { to: '/lab/solids', title: 'واقعیت افزوده (AR)', desc: 'مخروط، هرم و کره را در اتاقت ببین، بچرخان و اندازه‌هایشان را تغییر بده.', icon: 'cube', color: '#a78bfa' },
  { to: '/exam', title: 'آزمون‌ساز', desc: 'آزمون زمان‌دار از فصل‌های دلخواه با کارنامه، درصد و مرور کامل پاسخ‌ها.', icon: 'clipboard', color: '#f59e0b' },
  { to: '/daily', title: 'چالش روزانه', desc: 'هر روز سه سؤال تازه؛ زنجیره‌ات را حفظ کن و نشان بگیر.', icon: 'calendar', color: '#22d3ee' },
  { to: '/present', title: 'حالت ارائه', desc: 'اسلایدهای تمام‌صفحه آماده برای دفاع از پروژه در جشنواره خوارزمی.', icon: 'presentation', color: '#f472b6' },
];

export default function Home() {
  const state = useAppState();
  const stats = overallStats(state);
  const li = levelInfo(state.xp);
  const recs = recommendConcepts(ALL_CONCEPTS, state, 3);
  const primary = recs[0];
  const lastConcept = state.lastConcept ? getConcept(state.lastConcept.id) : undefined;
  const continueConcept = lastConcept ?? primary?.concept;
  const missionsDone = MISSIONS.filter((m) => m.progress(state) >= m.target).length;
  const name = state.name || 'دانش‌آموز عزیز';
  const goalProgress = Math.min(100, Math.round((state.todayCount / Math.max(1, state.dailyGoal)) * 100));
  const radarData = CHAPTERS.map((ch) => ({
    label: `فصل ${faNumber(ch.id)}`,
    value: ch.concepts.length ? Math.round(ch.concepts.reduce((acc, c) => acc + conceptMastery(state, c.id), 0) / ch.concepts.length) : 0,
    color: ch.color,
  }));

  return (
    <div className="page home-page">
      <section className="hero hero-v3">
        <MathCanvas className="hero-canvas" />
        <HeroDecor />
        <div className="hero-v3-grid">
          <div className="hero-content">
            <span className="hero-date">
              <Icon name="calendar" size={14} /> {todayFa()}
            </span>
            <h1>
              سلام، <span className="grad-text">{name}</span>! <span className="hero-wave">👋</span>
            </h1>
            <p className="hero-sub">
              آماده‌ای امروز یک قدم به سمپاد نزدیک‌تر شوی؟ با <b>هوش مصنوعی رایگان</b> گفتگو کن، مسئله‌ها را با عکس حل کن، در آزمایشگاه‌ها کاوش کن و در بازی‌ها رکورد بزن.
            </p>
            <div className="hero-actions">
              <Link to="/ai" className="btn btn-primary btn-lg hero-cta-main">
                <Icon name="robot" size={18} /> گفتگو با هوش مصنوعی رایگان
              </Link>
              {continueConcept && (
                <Link to={`/concept/${continueConcept.id}`} className="btn btn-ghost btn-lg">
                  <Icon name="play" size={17} /> {lastConcept ? 'ادامه یادگیری' : 'شروع یادگیری'}: {continueConcept.title}
                </Link>
              )}
            </div>
            <div className="hero-quick">
              {QUICK_ACTIONS.map((q) => (
                <Link key={q.to} to={q.to} className="hero-quick-item" style={{ '--accent': q.color } as CSSProperties}>
                  <span className="hero-quick-icon">
                    <Icon name={q.icon} size={16} />
                  </span>
                  {q.label}
                </Link>
              ))}
            </div>
          </div>

          <TiltCard className="hero-stats-tilt">
          <div className="hero-stats glass">
            <div className="hero-stat">
              <ProgressRing value={goalProgress} size={82} stroke={8} />
              <span className="hero-stat-label">هدف امروز</span>
              <small>
                {faNumber(state.todayCount)} از {faNumber(state.dailyGoal)} فعالیت
              </small>
            </div>
            <div className="hero-stat-grid">
              <div className="mini-stat">
                <span className="mini-stat-icon">
                  <Icon name="bolt" size={15} />
                </span>
                <b><CountUp value={state.xp} /></b>
                <small>XP</small>
              </div>
              <div className="mini-stat">
                <span className="mini-stat-icon">
                  <Icon name="flame" size={15} />
                </span>
                <b><CountUp value={state.streak} /></b>
                <small>روز پیوسته</small>
              </div>
              <div className="mini-stat">
                <span className="mini-stat-icon">
                  <Icon name="target" size={15} />
                </span>
                <b><CountUp value={stats.mastery} suffix="٪" /></b>
                <small>میانگین تسلط</small>
              </div>
              <div className="mini-stat">
                <span className="mini-stat-icon">
                  <Icon name="trophy" size={15} />
                </span>
                <b><CountUp value={state.badges.length} /></b>
                <small>نشان</small>
              </div>
            </div>
            <div className="hero-level">
              <div className="hero-level-row">
                <span>
                  سطح {faNumber(li.level)}: {li.title}
                </span>
                <small>{faNumber(li.progress)}٪ تا سطح بعد</small>
              </div>
              <MasteryBar value={li.progress} color="linear-gradient(90deg,var(--accent),var(--accent-2))" />
            </div>
          </div>
          </TiltCard>
        </div>
      </section>

      <section className="panel quick-access">
        <div className="section-head compact">
          <div>
            <h2>
              <Icon name="sparkles" size={20} /> دسترسی سریع
            </h2>
            <p>هر چیزی که برای شروع لازم داری، با یک کلیک.</p>
          </div>
          <Link to="/project" className="btn btn-ghost btn-sm">
            همه امکانات
          </Link>
        </div>
        <div className="quick-grid">
          {QUICK_TILES.map((t) => (
            <Link key={t.to} to={t.to} className="quick-tile" style={{ ['--tint' as string]: t.tint } as CSSProperties}>
              <span className="quick-tile-icon">
                <Icon name={t.icon} size={24} />
              </span>
              <span>{t.label}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="panel missions-panel">
        <div className="section-head compact">
          <div>
            <h2>
              <Icon name="target" size={20} /> مأموریت‌های امروز
            </h2>
            <p>هر روز چند کار کوچک انجام بده و XP بگیر؛ با تمام‌شدن روز، مأموریت‌ها نو می‌شوند.</p>
          </div>
          <span className="missions-count">
            {faNumber(missionsDone)} از {faNumber(MISSIONS.length)} کامل شده
          </span>
        </div>
        <div className="missions-grid">
          {MISSIONS.map((m) => {
            const progress = m.progress(state);
            const done = progress >= m.target;
            const claimed = isMissionClaimed(state, m.id);
            return (
              <div key={m.id} className={`mission-card${claimed ? ' claimed' : done ? ' done' : ''}`}>
                <span className="mission-icon">{m.icon}</span>
                <div className="mission-body">
                  <b>{m.title}</b>
                  <small>{m.desc}</small>
                  <div className="mission-bar">
                    <MasteryBar value={Math.min(100, Math.round((progress / m.target) * 100))} color="linear-gradient(90deg,var(--accent),var(--accent-2))" />
                  </div>
                  <div className="mission-foot">
                    <span>
                      {faNumber(progress)} از {faNumber(m.target)} • {faNumber(m.xp)}+ XP
                    </span>
                    {claimed ? (
                      <span className="mission-claimed">
                        <Icon name="check" size={14} /> دریافت شد
                      </span>
                    ) : done ? (
                      <button className="btn btn-primary btn-sm" onClick={() => claimMission(m.id)}>
                        دریافت جایزه
                      </button>
                    ) : (
                      <Link to={m.to} className="btn btn-ghost btn-sm">
                        شروع
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="ai-spotlight">
        <div className="ai-spotlight-orb">
          <span className="orb-ring" />
          <Icon name="brain" size={34} />
        </div>
        <div className="ai-spotlight-text">
          <span className="spotlight-tag">
            <span className="status-dot" /> هوش مصنوعی رایگان • بدون کلید
          </span>
          <h2>
            مربی هوشمند <span className="grad-text">ریاضی‌کده</span>، همیشه در دسترس
          </h2>
          <p>سؤال بپرس، مسئله را با متن یا عکس حل کن و آزمون اختصاصی بساز — همه به زبان فارسی و با فرمول‌های ریاضی.</p>
        </div>
        <div className="ai-spotlight-actions">
          <Link to="/ai" className="btn btn-primary btn-lg">
            <Icon name="chat" size={18} /> شروع گفتگو
          </Link>
          <Link to="/solver" className="btn btn-ghost btn-lg">
            <Icon name="camera" size={18} /> حل‌کننده سؤال
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2>
              <Icon name="sparkles" size={20} /> ابزارهای هوش مصنوعی
            </h2>
            <p>سه دستیار هوشمند رایگان: چت‌بات ریاضی، حل‌کننده سؤال و آزمون‌ساز.</p>
          </div>
          <Link to="/ai" className="btn btn-ghost btn-sm">
            <Icon name="robot" size={15} /> مربی هوشمند
          </Link>
        </div>
        <div className="ai-tools-grid">
          {AI_TOOLS.map((t) => (
            <Link key={t.to} to={t.to} className="tool-card" style={{ '--accent': t.color } as CSSProperties}>
              <span className="tool-card-icon">
                <Icon name={t.icon} size={22} />
              </span>
              <span className="tool-card-tag">AI</span>
              <h3>{t.title}</h3>
              <p>{t.desc}</p>
              <span className="tool-card-more">
                باز کن <Icon name="arrowLeft" size={14} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2>
              <Icon name="target" size={20} /> مسیر پیشنهادی امروز
            </h2>
            <p>بر اساس تسلط و پاسخ‌هایت، مربی هوشمند این مسیر را پیشنهاد می‌دهد.</p>
          </div>
          <Link to="/ai" className="btn btn-ghost btn-sm">
            <Icon name="robot" size={16} /> دیدن برنامه کامل
          </Link>
        </div>
        <div className="rec-grid">
          {recs.map((r, i) => {
            const chapter = CHAPTERS.find((c) => c.id === r.concept.chapterId);
            return (
              <Link key={r.concept.id} to={`/concept/${r.concept.id}`} className="rec-card" style={{ '--accent': chapter?.color ?? '#22d3ee' } as CSSProperties}>
                <div className="rec-card-top">
                  <span className="rec-step">{faNumber(i + 1)}</span>
                  <span className="rec-status">{r.status}</span>
                </div>
                <h3>{r.concept.title}</h3>
                <p>{r.concept.tagline}</p>
                <div className="rec-card-foot">
                  <MasteryBar value={r.mastery} color={chapter?.color ?? '#22d3ee'} />
                  <span>{faNumber(Math.round(r.mastery))}٪</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2>
              <Icon name="orbit" size={20} /> کاوش و بازی
            </h2>
            <p>ریاضی را با بازی، حرکت و کشف یاد بگیر — نه فقط با خواندن.</p>
          </div>
        </div>
        <div className="play-grid">
          {PLAY_CARDS.map((c) => (
            <Link key={c.to} to={c.to} className="play-card" style={{ '--accent': c.color } as CSSProperties}>
              <span className="play-card-icon">
                <Icon name={c.icon} size={24} />
              </span>
              <span className="play-card-tag">{c.tag}</span>
              <h3>{c.title}</h3>
              <p>{c.desc}</p>
              <span className="play-card-more">
                تجربه کن <Icon name="arrowLeft" size={14} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section insights-grid">
        <div className="panel insight-panel">
          <div className="section-head compact">
            <div>
              <h2>
                <Icon name="chart" size={20} /> نقشه تسلط تو
              </h2>
              <p>میانگین تسلط در ۸ فصل ریاضی نهم</p>
            </div>
            <Link to="/profile" className="btn btn-ghost btn-sm">
              کارنامه کامل
            </Link>
          </div>
          <div className="radar-wrap">
            <RadarChart data={radarData} size={340} />
          </div>
        </div>
        <div className="panel insight-panel">
          <div className="section-head compact">
            <div>
              <h2>
                <Icon name="flame" size={20} /> فعالیت ۴ هفته گذشته
              </h2>
              <p>هر مربع یک روز؛ رنگ پررنگ‌تر یعنی فعالیت بیشتر</p>
            </div>
          </div>
          <ActivityHeatmap counts={state.dailyCounts} days={28} />
          <div className="insight-stats">
            <div className="insight-stat">
              <b>{faNumber(stats.answered)}</b>
              <span>سؤال پاسخ‌داده‌شده</span>
            </div>
            <div className="insight-stat">
              <b>{faNumber(stats.correct)}</b>
              <span>پاسخ درست</span>
            </div>
            <div className="insight-stat">
              <b>{faNumber(state.badges.length)}</b>
              <span>نشان کسب‌شده</span>
            </div>
          </div>
          <div className="insight-cta">
            <Link to="/daily" className="btn btn-primary btn-sm">
              <Icon name="calendar" size={16} /> چالش امروز را انجام بده
            </Link>
            <Link to="/roadmap" className="btn btn-ghost btn-sm">
              <Icon name="compass" size={16} /> دیدن نقشه راه
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2>
              <Icon name="star" size={20} /> مفاهیم پرچالش پایه نهم
            </h2>
            <p>طبق شیوه‌نامه جشنواره، پرداختن به این ۱۲ مفهوم امتیاز ویژه دارد.</p>
          </div>
        </div>
        <div className="special-grid">
          {SPECIAL_CONCEPTS.map((c) => {
            const chapter = CHAPTERS.find((ch) => ch.id === c.chapterId);
            const mastery = conceptMastery(state, c.id);
            return (
              <Link key={c.id} to={`/concept/${c.id}`} className="special-card" style={{ '--accent': chapter?.color ?? '#22d3ee' } as CSSProperties}>
                <span className="special-icon" style={{ background: `${chapter?.color ?? '#22d3ee'}22`, color: chapter?.color ?? '#22d3ee' }}>
                  {c.icon}
                </span>
                <div className="special-body">
                  <h3>{c.title}</h3>
                  <small>
                    فصل {faNumber(c.chapterId)} • {chapter?.title}
                  </small>
                  <MasteryBar value={mastery} color={chapter?.color ?? '#22d3ee'} />
                </div>
                <span className="special-arrow">
                  <Icon name="arrowLeft" size={16} />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2>
              <Icon name="book" size={20} /> فصل‌های ریاضی نهم
            </h2>
            <p>۸ فصل کتاب درسی، هر فصل با درسنامه، مثال، آزمایشگاه و بانک سؤال سطح‌بندی‌شده.</p>
          </div>
        </div>
        <div className="chapter-grid">
          {CHAPTERS.map((ch) => {
            const mastery = ch.concepts.length
              ? Math.round(ch.concepts.reduce((acc, c) => acc + conceptMastery(state, c.id), 0) / ch.concepts.length)
              : 0;
            const levels = Array.from(new Set(ch.concepts.flatMap((c) => c.questions.map((q) => q.level))));
            return (
              <Link key={ch.id} to={`/chapter/${ch.id}`} className="chapter-card" style={{ '--accent': ch.color } as CSSProperties}>
                <div className="chapter-banner">
                  <ChapterArt chapterId={ch.id} color={ch.color} className="chapter-banner-art" />
                  <div className="chapter-banner-content">
                    <span className="chapter-banner-num">فصل {faNumber(ch.id)}</span>
                    <h3>{ch.title}</h3>
                  </div>
                </div>
                <div className="chapter-body">
                  <p>{ch.subtitle}</p>
                  <div className="chapter-card-foot">
                    <div className="chapter-levels">
                      {levels.map((lv) => (
                        <span key={lv} className={`chip chip-level level-${lv}`}>
                          {LEVEL_LABELS[lv]}
                        </span>
                      ))}
                    </div>
                    <span className="chapter-mastery">{faNumber(mastery)}٪ تسلط</span>
                  </div>
                  <MasteryBar value={mastery} color={ch.color} />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2>
              <Icon name="sparkles" size={20} /> ابزارهای ریاضی‌کده
            </h2>
            <p>هر آنچه برای یادگیری از صفر تا سطح سمپاد لازم داری، یک‌جا.</p>
          </div>
        </div>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <Link key={f.to} to={f.to} className="feature-card" style={{ '--accent': f.color } as CSSProperties}>
              <span className="feature-icon">
                <Icon name={f.icon} size={24} />
              </span>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
              <span className="feature-more">
                مشاهده <Icon name="arrowLeft" size={14} />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
