import { useState } from 'react';
import { MOODS } from '../lib/moods';
import { setDailyGoal, setMood, setName, setOnboarded, useAppState } from '../lib/store';
import { faNumber } from '../lib/grade';
import { Icon } from './Icon';

export function Onboarding({ open, onClose }: { open: boolean; onClose: () => void }) {
  const state = useAppState();
  const [name, setNameInput] = useState(state.name);
  const [goal, setGoal] = useState(state.dailyGoal || 10);
  const [mood, setMoodState] = useState(state.mood || 'violet');

  if (!open) return null;

  function finish() {
    setName(name.trim());
    setDailyGoal(goal);
    setMood(mood);
    setOnboarded(true);
    onClose();
  }

  function skip() {
    setOnboarded(true);
    onClose();
  }

  return (
    <div className="modal-backdrop onboarding-backdrop">
      <div className="modal-card onboarding-card" role="dialog" aria-modal="true" aria-label="خوش‌آمدگویی">
        <div className="onboarding-hero">
          <div className="onboarding-logo">π</div>
          <div>
            <h2>
              به <span className="grad-text">ریاضی‌کده</span> خوش آمدی!
            </h2>
            <p>پلتفرم ریاضی پایه نهم با هوش مصنوعی رایگان، آزمایشگاه تعاملی و نقشه راه تا سمپاد.</p>
          </div>
        </div>

        <div className="onboarding-body">
          <div className="form-row">
            <label htmlFor="ob-name">اسمت چیست؟ (برای شخصی‌سازی داشبورد)</label>
            <input id="ob-name" type="text" value={name} placeholder="مثلاً: حسین" onChange={(e) => setNameInput(e.target.value)} autoFocus />
          </div>

          <div className="form-row">
            <label>هدف روزانه‌ات چند فعالیت باشد؟</label>
            <div className="count-row">
              {[5, 10, 15].map((g) => (
                <button key={g} className={`count-chip${goal === g ? ' active' : ''}`} onClick={() => setGoal(g)}>
                  {faNumber(g)} فعالیت
                </button>
              ))}
            </div>
          </div>

          <div className="form-row">
            <label>پوسته‌ات را انتخاب کن</label>
            <div className="mood-grid">
              {MOODS.map((m) => (
                <button
                  key={m.id}
                  className={`mood-option${mood === m.id ? ' active' : ''}`}
                  onClick={() => setMoodState(m.id)}
                  style={{ ['--ma' as string]: m.a, ['--mb' as string]: m.b, ['--mc' as string]: m.c }}
                >
                  <span className="mood-swatch" />
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          <ul className="onboarding-features">
            <li>
              <Icon name="robot" size={15} /> چت‌بات ریاضی با هوش مصنوعی رایگان
            </li>
            <li>
              <Icon name="camera" size={15} /> حل مسئله با عکس و گام‌به‌گام
            </li>
            <li>
              <Icon name="flask" size={15} /> ۱۰ آزمایشگاه تعاملی و ۱۲۲ سؤال سطح‌بندی‌شده
            </li>
            <li>
              <Icon name="gamepad" size={15} /> بازی‌های ریاضی و کاوشگر هندسه
            </li>
          </ul>
        </div>

        <div className="modal-actions onboarding-actions">
          <button className="btn btn-primary btn-lg" onClick={finish}>
            <Icon name="rocket" size={18} /> بزن بریم!
          </button>
          <button className="btn btn-ghost" onClick={skip}>
            بعداً
          </button>
        </div>
      </div>
    </div>
  );
}
