import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ALL_CONCEPTS, CHAPTERS } from '../data';
import { LEVEL_LABELS, LEVEL_ORDER } from '../data/types';
import { BADGES, conceptMastery, levelInfo, overallStats, resetProgress, setDailyGoal, setName, useAppState } from '../lib/store';
import { faNumber } from '../lib/grade';
import { MasteryBar, PageHeader, ProgressRing } from '../components/ui';
import { ActivityHeatmap, LevelBars, RadarChart } from '../components/Charts';

export default function ProfilePage() {
  const state = useAppState();
  const stats = overallStats(state);
  const li = levelInfo(state.xp);
  const [nameInput, setNameInput] = useState(state.name);
  const [goalInput, setGoalInput] = useState(String(state.dailyGoal));
  const [saved, setSaved] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  function save() {
    setName(nameInput.trim());
    const g = Math.max(1, Math.min(100, Number(goalInput) || 10));
    setDailyGoal(g);
    setGoalInput(String(g));
    setSaved('ذخیره شد ✅');
    window.setTimeout(() => setSaved(''), 2500);
  }

  const radarData = CHAPTERS.map((ch) => ({
    label: `فصل ${faNumber(ch.id)}`,
    value: ch.concepts.length ? Math.round(ch.concepts.reduce((acc, c) => acc + conceptMastery(state, c.id), 0) / ch.concepts.length) : 0,
    color: ch.color,
  }));
  const levelColors: Record<string, string> = { zero: '#34d399', book: '#38bdf8', gifted: '#f59e0b', sampad: '#f472b6' };
  const levelStats = LEVEL_ORDER.map((lv) => {
    let total = 0;
    let correct = 0;
    for (const c of ALL_CONCEPTS) {
      for (const q of c.questions) {
        if (q.level !== lv) continue;
        const st = state.answered[`${c.id}:${q.id}`];
        if (st) {
          total += st.attempts;
          correct += st.correct;
        }
      }
    }
    return { label: LEVEL_LABELS[lv], total, correct, color: levelColors[lv] };
  });

  return (
    <div className="page">
      <PageHeader title="کارنامه من" subtitle="پیشرفت، نشان‌ها و تاریخچه آزمون‌هایت را ببین." icon="🏅" color="#f59e0b" />

      <section className="profile-top">
        <div className="profile-card">
          <div className="profile-avatar">{(state.name || 'ر').slice(0, 1)}</div>
          <div className="profile-info">
            <h2>{state.name || 'دانش‌آموز ریاضی‌کده'}</h2>
            <p>
              سطح {faNumber(li.level)} • {li.title}
            </p>
            <MasteryBar value={li.progress} color="linear-gradient(90deg,#7c5cff,#22d3ee)" />
            <small>{li.next ? `${faNumber(Math.max(0, li.next - state.xp))} XP تا سطح بعدی` : 'بالاترین سطح!'}</small>
          </div>
        </div>
        <div className="profile-stats">
          <div className="stat-tile">
            <ProgressRing value={stats.mastery} size={64} stroke={6} color="#22d3ee" />
            <span>میانگین تسلط</span>
          </div>
          <div className="stat-tile">
            <b>{faNumber(state.xp)}</b>
            <span>XP کل</span>
          </div>
          <div className="stat-tile">
            <b>{faNumber(stats.answered)}</b>
            <span>سؤال پاسخ‌داده‌شده</span>
          </div>
          <div className="stat-tile">
            <b>{faNumber(state.streak)}</b>
            <span>روز پیوسته</span>
          </div>
        </div>
      </section>

      <div className="profile-charts">
        <section className="panel insight-panel">
          <div className="section-head compact">
            <div>
              <h2>🕸️ نمودار تسلط بر فصل‌ها</h2>
              <p>هرچه چندضلعی بزرگ‌تر، تسلط تو در آن فصل بیشتر است.</p>
            </div>
          </div>
          <div className="radar-wrap">
            <RadarChart data={radarData} size={320} />
          </div>
        </section>
        <section className="panel insight-panel">
          <div className="section-head compact">
            <div>
              <h2>🔥 نقشه فعالیت</h2>
              <p>فعالیت ۴ هفته گذشته‌ات را ببین و زنجیره را نشکن.</p>
            </div>
          </div>
          <ActivityHeatmap counts={state.dailyCounts} days={28} />
          <div className="diag-block">
            <h3>📊 عملکرد به تفکیک سطح سؤال</h3>
            <LevelBars data={levelStats} />
          </div>
        </section>
      </div>

      <div className="profile-grid">
        <section className="panel">
          <h2>⚙️ تنظیمات شخصی</h2>
          <div className="form-row">
            <label htmlFor="profile-name">نام نمایشی</label>
            <input id="profile-name" type="text" value={nameInput} placeholder="نام تو" onChange={(e) => setNameInput(e.target.value)} />
          </div>
          <div className="form-row">
            <label htmlFor="profile-goal">هدف روزانه (تعداد سؤال)</label>
            <input id="profile-goal" type="number" min={1} max={100} value={goalInput} onChange={(e) => setGoalInput(e.target.value)} />
          </div>
          <div className="lab-actions">
            <button className="btn btn-primary" onClick={save}>
              ذخیره تغییرات
            </button>
            {saved && <span className="muted">{saved}</span>}
          </div>
          <hr className="divider" />
          <h2>♻️ بازنشانی پیشرفت</h2>
          <p className="muted">همه پاسخ‌ها، نشان‌ها، XP و تاریخچه آزمون‌ها پاک می‌شود. این کار قابل بازگشت نیست.</p>
          {!confirmReset ? (
            <button className="btn btn-danger" onClick={() => setConfirmReset(true)}>
              بازنشانی پیشرفت
            </button>
          ) : (
            <div className="lab-actions">
              <button
                className="btn btn-danger"
                onClick={() => {
                  resetProgress();
                  setConfirmReset(false);
                }}
              >
                بله، مطمئنم؛ پاک کن
              </button>
              <button className="btn btn-ghost" onClick={() => setConfirmReset(false)}>
                انصراف
              </button>
            </div>
          )}
        </section>

        <section className="panel">
          <h2>🏅 نشان‌ها</h2>
          <div className="badges-grid">
            {BADGES.map((b) => {
              const earned = state.badges.includes(b.id);
              return (
                <div key={b.id} className={`badge-card${earned ? ' earned' : ''}`}>
                  <span className="badge-icon">{earned ? b.icon : '🔒'}</span>
                  <b>{b.title}</b>
                  <small>{b.desc}</small>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="panel">
        <h2>📚 تسلط بر مفاهیم</h2>
        <div className="mastery-list">
          {CHAPTERS.map((ch) => (
            <div key={ch.id} className="mastery-group">
              <h3 style={{ color: ch.color }}>
                {ch.icon} فصل {faNumber(ch.id)}: {ch.title}
              </h3>
              {ch.concepts.map((c) => {
                const m = conceptMastery(state, c.id);
                return (
                  <div key={c.id} className="mastery-row">
                    <Link to={`/concept/${c.id}`} className="mastery-name">
                      {c.title}
                      {c.special && ' ⭐'}
                    </Link>
                    <MasteryBar value={m} color={ch.color} />
                    <span className="mastery-val">{faNumber(Math.round(m))}٪</span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>📝 تاریخچه آزمون‌ها</h2>
        {state.examHistory.length ? (
          <div className="exam-history">
            {state.examHistory.map((e, i) => (
              <div key={i} className="exam-history-row">
                <span>{e.title}</span>
                <span>
                  {faNumber(e.score)} از {faNumber(e.total)} ({faNumber(Math.round((e.score / Math.max(1, e.total)) * 100))}٪)
                </span>
                <span className="muted">{new Date(e.date).toLocaleDateString('fa-IR')}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">
            هنوز آزمونی نداده‌ای. از <Link to="/exam">آزمون‌ساز</Link> شروع کن.
          </p>
        )}
      </section>
      <p className="muted center small">تعداد کل مفاهیم ریاضی‌کده: {faNumber(ALL_CONCEPTS.length)} مفهوم • {faNumber(ALL_CONCEPTS.reduce((a, c) => a + c.questions.length, 0))} سؤال</p>
    </div>
  );
}
