import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ALL_CONCEPTS, CHAPTERS, LABS } from '../data';
import { Icon, type IconName } from './Icon';

interface Entry {
  to: string;
  label: string;
  group: string;
  icon: IconName;
}

const PAGES: Entry[] = [
  { to: '/', label: 'داشبورد', group: 'صفحه', icon: 'home' },
  { to: '/roadmap', label: 'نقشه راه یادگیری', group: 'صفحه', icon: 'compass' },
  { to: '/galaxy', label: 'کهکشان دانش', group: 'صفحه', icon: 'orbit' },
  { to: '/labs', label: 'آزمایشگاه‌ها', group: 'صفحه', icon: 'flask' },
  { to: '/explore', label: 'کاوشگر هندسه تعاملی', group: 'صفحه', icon: 'target' },
  { to: '/functions', label: 'کاوشگر معادله خط', group: 'صفحه', icon: 'chart' },
  { to: '/ai', label: 'مربی هوشمند (چت‌بات)', group: 'هوش مصنوعی', icon: 'robot' },
  { to: '/solver', label: 'حل‌کننده سؤال (متن یا عکس)', group: 'هوش مصنوعی', icon: 'camera' },
  { to: '/quizgen', label: 'آزمون‌ساز هوشمند', group: 'هوش مصنوعی', icon: 'brain' },
  { to: '/art', label: 'کارگاه هنر ریاضی (هنر الگوریتمی و تصویرسازی)', group: 'صفحه', icon: 'palette' },
  { to: '/board', label: 'تخته هوشمند', group: 'صفحه', icon: 'pen' },
  { to: '/exam', label: 'آزمون‌ساز', group: 'صفحه', icon: 'clipboard' },
  { to: '/games', label: 'بازی‌های ریاضی', group: 'صفحه', icon: 'gamepad' },
  { to: '/daily', label: 'چالش روزانه', group: 'صفحه', icon: 'calendar' },
  { to: '/formulas', label: 'فرمول‌نامه', group: 'صفحه', icon: 'sigma' },
  { to: '/profile', label: 'کارنامه من', group: 'صفحه', icon: 'medal' },
  { to: '/present', label: 'حالت ارائه', group: 'صفحه', icon: 'presentation' },
  { to: '/project', label: 'مرکز پروژه', group: 'صفحه', icon: 'rocket' },
];

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\u200f\u200e]/g, '')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const all = useMemo<Entry[]>(() => {
    const concepts: Entry[] = ALL_CONCEPTS.map((c) => ({
      to: `/concept/${c.id}`,
      label: c.title,
      group: `مفهوم • فصل ${CHAPTERS.find((ch) => ch.id === c.chapterId)?.title ?? ''}`,
      icon: 'book',
    }));
    const labs: Entry[] = LABS.map((l) => ({ to: `/lab/${l.key}`, label: l.title, group: 'آزمایشگاه', icon: 'flask' }));
    return [...PAGES, ...concepts, ...labs];
  }, []);

  const results = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return PAGES.slice(0, 10);
    return all.filter((e) => normalize(e.label).includes(q) || normalize(e.group).includes(q)).slice(0, 12);
  }, [all, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    setIndex(0);
  }, [query]);

  useEffect(() => {
    const el = listRef.current?.querySelector('.palette-item.active') as HTMLElement | null;
    el?.scrollIntoView({ block: 'nearest' });
  }, [index]);

  if (!open) return null;

  function go(entry: Entry) {
    onClose();
    navigate(entry.to);
  }

  return (
    <div className="modal-backdrop palette-backdrop" onClick={onClose}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="جست‌وجوی سریع" onClick={(e) => e.stopPropagation()}>
        <div className="palette-input-row">
          <Icon name="search" size={18} />
          <input
            ref={inputRef}
            type="text"
            placeholder="جست‌وجوی صفحه، مفهوم یا آزمایشگاه… (مثلاً: قدر مطلق، بازی، مربی)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setIndex((i) => Math.min(results.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && results[index]) {
                go(results[index]);
              }
            }}
          />
          <kbd className="palette-kbd">Esc</kbd>
        </div>
        <div className="palette-list" ref={listRef}>
          {results.length ? (
            results.map((entry, i) => (
              <button
                key={`${entry.to}-${entry.label}`}
                className={`palette-item${i === index ? ' active' : ''}`}
                onMouseEnter={() => setIndex(i)}
                onClick={() => go(entry)}
              >
                <span className="palette-icon">
                  <Icon name={entry.icon} size={16} />
                </span>
                <span className="palette-label">{entry.label}</span>
                <small className="palette-group">{entry.group}</small>
              </button>
            ))
          ) : (
            <p className="palette-empty">چیزی پیدا نشد. عبارت دیگری را امتحان کن.</p>
          )}
        </div>
        <div className="palette-foot">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> حرکت
          </span>
          <span>
            <kbd>Enter</kbd> رفتن
          </span>
          <span>
            <kbd>Ctrl</kbd> + <kbd>K</kbd> باز کردن
          </span>
        </div>
      </div>
    </div>
  );
}
