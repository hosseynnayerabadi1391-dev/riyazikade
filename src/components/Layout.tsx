import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { levelInfo, overallStats, setMood, useAppState, type RewardDetail } from '../lib/store';
import { faNumber } from '../lib/grade';
import { MOODS } from '../lib/moods';
import { Icon, type IconName } from './Icon';
import { Aurora } from './Aurora';
import { CommandPalette } from './CommandPalette';
import { Onboarding } from './Onboarding';
import { Confetti } from './Confetti';
import { ScrollProgress, useSectionReveal } from './Visuals';

interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  end?: boolean;
  badge?: string;
}

const NAV_GROUPS: Array<{ label: string; items: NavItem[] }> = [
  {
    label: 'یادگیری',
    items: [
      { to: '/', label: 'داشبورد', icon: 'home', end: true },
      { to: '/roadmap', label: 'نقشه راه', icon: 'compass' },
      { to: '/galaxy', label: 'کهکشان دانش', icon: 'orbit' },
      { to: '/labs', label: 'آزمایشگاه‌ها', icon: 'flask' },
      { to: '/explore', label: 'کاوشگر هندسه', icon: 'target' },
      { to: '/functions', label: 'کاوشگر معادله خط', icon: 'chart' },
      { to: '/board', label: 'تخته هوشمند', icon: 'pen' },
    ],
  },
  {
    label: 'هوش مصنوعی',
    items: [
      { to: '/ai', label: 'مربی هوشمند', icon: 'robot', badge: 'AI' },
      { to: '/solver', label: 'حل‌کننده سؤال', icon: 'camera', badge: 'AI' },
      { to: '/quizgen', label: 'آزمون‌ساز AI', icon: 'brain', badge: 'AI' },
    ],
  },
  {
    label: 'تمرین و سرگرمی',
    items: [
      { to: '/exam', label: 'آزمون‌ساز', icon: 'clipboard' },
      { to: '/games', label: 'بازی‌های ریاضی', icon: 'gamepad' },
      { to: '/art', label: 'کارگاه هنر ریاضی', icon: 'palette' },
      { to: '/daily', label: 'چالش روزانه', icon: 'calendar' },
      { to: '/formulas', label: 'فرمول‌نامه', icon: 'sigma' },
    ],
  },
  {
    label: 'من',
    items: [
      { to: '/profile', label: 'کارنامه', icon: 'medal' },
      { to: '/present', label: 'حالت ارائه', icon: 'presentation' },
      { to: '/project', label: 'مرکز پروژه', icon: 'rocket' },
    ],
  },
];

const MOBILE_NAV: Array<{ to: string; label: string; icon: IconName; end?: boolean }> = [
  { to: '/', label: 'خانه', icon: 'home', end: true },
  { to: '/ai', label: 'مربی', icon: 'robot' },
  { to: '/games', label: 'بازی', icon: 'gamepad' },
  { to: '/labs', label: 'آزمایشگاه', icon: 'flask' },
  { to: '/profile', label: 'کارنامه', icon: 'medal' },
];

function pageTitle(pathname: string): string {
  if (pathname === '/') return 'داشبورد';
  if (pathname.startsWith('/chapter')) return 'فصل';
  if (pathname.startsWith('/concept')) return 'مفهوم';
  if (pathname.startsWith('/practice')) return 'تمرین تطبیقی';
  if (pathname.startsWith('/labs') || pathname.startsWith('/lab/')) return 'آزمایشگاه تعاملی';
  if (pathname.startsWith('/exam')) return 'آزمون‌ساز';
  if (pathname.startsWith('/ai')) return 'مربی هوشمند';
  if (pathname.startsWith('/solver')) return 'حل‌کننده سؤال';
  if (pathname.startsWith('/quizgen')) return 'آزمون‌ساز هوشمند';
  if (pathname.startsWith('/art')) return 'کارگاه هنر ریاضی';
  if (pathname.startsWith('/functions')) return 'کاوشگر معادله خط';
  if (pathname.startsWith('/board')) return 'تخته هوشمند';
  if (pathname.startsWith('/games')) return 'بازی‌های ریاضی';
  if (pathname.startsWith('/explore')) return 'کاوشگر هندسه';
  if (pathname.startsWith('/galaxy')) return 'کهکشان دانش';
  if (pathname.startsWith('/profile')) return 'کارنامه من';
  if (pathname.startsWith('/project')) return 'مرکز پروژه';
  if (pathname.startsWith('/roadmap')) return 'نقشه راه';
  if (pathname.startsWith('/daily')) return 'چالش روزانه';
  if (pathname.startsWith('/formulas')) return 'فرمول‌نامه';
  if (pathname.startsWith('/present')) return 'حالت ارائه';
  return 'ریاضی‌کده';
}

export default function Layout() {
  const state = useAppState();
  const location = useLocation();
  const li = levelInfo(state.xp);
  const stats = overallStats(state);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [moodOpen, setMoodOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(() => !state.onboarded && !state.name);
  const [toast, setToast] = useState<{ id: number; xp: number; label: string } | null>(null);
  const [levelUp, setLevelUp] = useState<{ level: number; title: string } | null>(null);
  const [showTop, setShowTop] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setDrawerOpen(false);
    setMoodOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.documentElement.dataset.mood = state.mood || 'blue';
  }, [state.mood]);

  useSectionReveal(location.pathname);

  useEffect(() => {
    const onScroll = () => {
      setShowTop(window.scrollY > 420);
      setScrolled(window.scrollY > 8);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const d = (e as CustomEvent<RewardDetail>).detail;
      if (!d) return;
      setToast({ id: Date.now(), xp: d.xp, label: d.label });
      if (d.levelUp) setLevelUp({ level: d.level ?? 1, title: d.levelTitle ?? '' });
    };
    window.addEventListener('mathkade:reward', handler as EventListener);
    return () => window.removeEventListener('mathkade:reward', handler as EventListener);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  return (
    <div className="app-shell">
      <Aurora />
      {drawerOpen && <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)} />}
      <aside className={`sidebar${drawerOpen ? ' open' : ''}`}>
        <div className="sidebar-head">
          <Link to="/" className="brand">
            <span className="brand-mark">π</span>
            <span className="brand-text">
              <strong>ریاضی‌کده</strong>
              <small>از صفر تا سمپاد</small>
            </span>
          </Link>
          <button className="icon-btn drawer-close" onClick={() => setDrawerOpen(false)} aria-label="بستن منو">
            <Icon name="close" size={18} />
          </button>
        </div>

        <nav className="side-nav" aria-label="ناوبری اصلی">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="nav-group">
              <span className="nav-group-label">{group.label}</span>
              {group.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
                  <span className="nav-icon">
                    <Icon name={item.icon} size={18} />
                  </span>
                  <span className="nav-label">{item.label}</span>
                  {item.badge && <span className="nav-badge">{item.badge}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-card">
          <div className="sidebar-card-top">
            <span className="level-chip">سطح {faNumber(li.level)}</span>
            <span className="xp-chip">{faNumber(state.xp)} XP</span>
          </div>
          <div className="sidebar-level-title">{li.title}</div>
          <div className="mastery-bar">
            <div className="mastery-bar-fill" style={{ width: `${li.progress}%`, background: 'linear-gradient(90deg,var(--accent),var(--accent-2))' }} />
          </div>
          <small className="sidebar-card-hint">
            {li.next ? `${faNumber(Math.max(0, li.next - state.xp))} XP تا سطح بعدی` : 'به بالاترین سطح رسیدی!'}
          </small>
        </div>

        <div className="sidebar-footer">
          <span>
            <Icon name="flame" size={13} /> {faNumber(state.streak)} روز پیوسته
          </span>
          <span>
            <Icon name="target" size={13} /> تسلط {faNumber(stats.mastery)}٪
          </span>
        </div>
      </aside>

      <div className="main-area">
        <header className={`topbar${scrolled ? ' scrolled' : ''}`}>
          <div className="topbar-right">
            <button className="icon-btn topbar-menu" onClick={() => setDrawerOpen(true)} aria-label="باز کردن منو">
              <Icon name="menu" size={20} />
            </button>
            <div className="topbar-title">{pageTitle(location.pathname)}</div>
          </div>

          <Link to="/" className="topbar-brand">
            <span className="topbar-brand-mark">π</span>
            <b>ریاضی‌کده</b>
          </Link>

          <div className="topbar-actions">
            <button className="topbar-search" onClick={() => setPaletteOpen(true)} aria-label="جست‌وجوی سریع">
              <Icon name="search" size={15} />
              <span className="topbar-search-text">جست‌وجوی سریع…</span>
              <kbd>Ctrl K</kbd>
            </button>
            <div className="mood-wrap">
              <button className="icon-btn mood-btn" onClick={() => setMoodOpen((o) => !o)} title="پوسته رنگی" aria-label="پوسته رنگی">
                <Icon name="palette" size={17} />
              </button>
              {moodOpen && (
                <>
                  <div className="popover-backdrop" onClick={() => setMoodOpen(false)} />
                  <div className="mood-popover">
                    <b>پوسته رنگی</b>
                    <div className="mood-grid">
                      {MOODS.map((m) => (
                        <button
                          key={m.id}
                          className={`mood-option${state.mood === m.id ? ' active' : ''}`}
                          style={{ ['--ma' as string]: m.a, ['--mb' as string]: m.b, ['--mc' as string]: m.c }}
                          onClick={() => {
                            setMood(m.id);
                            setMoodOpen(false);
                          }}
                        >
                          <span className="mood-swatch" />
                          <span>{m.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
            <span className="pill xp-pill" title="امتیاز تجربه">
              <Icon name="bolt" size={14} /> {faNumber(state.xp)} <span className="pill-unit">XP</span>
            </span>
            <span className="pill streak-pill" title="روزهای پیوسته">
              <Icon name="flame" size={14} /> {faNumber(state.streak)}
            </span>
            <Link to="/profile" className="avatar" aria-label="کارنامه من">
              {(state.name || 'ر').slice(0, 1)}
            </Link>
          </div>
        </header>

        <main className="content">
          <ScrollProgress />
          <div key={location.pathname} className="page-fade">
            <Outlet />
          </div>
        </main>

        <footer className="footer-bar">
          <div className="footer-chips">
            <span className="footer-chip">
              <Icon name="trophy" size={14} /> جشنواره خوارزمی ۱۴۰۵
            </span>
            <span className="footer-chip">
              <Icon name="rocket" size={14} /> نسخه ۵.۲.۰
            </span>
            <span className="footer-chip">
              <Icon name="shield" size={14} /> وب • PWA • ویندوز • اندروید
            </span>
          </div>
          <div className="footer-text">
            <p>ریاضی‌کده — پلتفرم یادگیری ریاضی پایه نهم با هوش مصنوعی رایگان</p>
            <div className="footer-links">
              <Link to="/project">درباره پروژه</Link>
              <span>•</span>
              <Link to="/roadmap">نقشه راه</Link>
              <span>•</span>
              <Link to="/formulas">فرمول‌نامه</Link>
              <span>•</span>
              <Link to="/ai">مربی هوشمند</Link>
            </div>
          </div>
        </footer>
      </div>

      <nav className="bottom-nav" aria-label="ناوبری موبایل">
        {MOBILE_NAV.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `bottom-item${isActive ? ' active' : ''}`}>
            <span>
              <Icon name={item.icon} size={20} />
            </span>
            <small>{item.label}</small>
          </NavLink>
        ))}
      </nav>

      {showTop && (
        <button className="scroll-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="بازگشت به بالا">
          <Icon name="chevronDown" size={20} />
        </button>
      )}

      {toast && (
        <div key={toast.id} className="xp-toast" role="status">
          <span className="xp-toast-icon">
            <Icon name="bolt" size={16} />
          </span>
          <b>+{faNumber(toast.xp)} XP</b>
          <span>{toast.label}</span>
        </div>
      )}

      {levelUp && (
        <div className="modal-backdrop levelup-backdrop" onClick={() => setLevelUp(null)}>
          <Confetti />
          <div className="modal-card levelup-card" onClick={(e) => e.stopPropagation()}>
            <div className="levelup-burst">🎉</div>
            <h2>
              سطح جدید: <span className="grad-text">{levelUp.title}</span>
            </h2>
            <p>
              تبریک! تو به سطح {faNumber(levelUp.level)} رسیدی. هر قدم که برمی‌داری، به هدفت نزدیک‌تر می‌شوی.
            </p>
            <button className="btn btn-primary btn-lg" onClick={() => setLevelUp(null)}>
              <Icon name="rocket" size={18} /> ادامه بدهیم!
            </button>
          </div>
        </div>
      )}

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <Onboarding open={showOnboarding} onClose={() => setShowOnboarding(false)} />
    </div>
  );
}
