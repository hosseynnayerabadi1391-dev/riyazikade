import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { faNumber } from '../lib/grade';

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function Reveal({ children, delay = 0, className = '', y = 18 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (prefersReducedMotion()) {
      setInView(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            io.disconnect();
          }
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -36px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`rv${inView ? ' rv-in' : ''}${className ? ` ${className}` : ''}`}
      style={{ '--rv-delay': `${delay}ms`, '--rv-y': `${y}px` } as CSSProperties}
    >
      {children}
    </div>
  );
}

export function useSectionReveal(dep: string) {
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const host = document.querySelector('.content .page-fade');
    if (!host) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('rv-in');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.04, rootMargin: '0px 0px -30px 0px' }
    );
    const register = () => {
      const items = host.querySelectorAll<HTMLElement>('.page > *');
      items.forEach((el, i) => {
        if (el.classList.contains('rv')) return;
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.95) {
          el.classList.add('rv', 'rv-in');
          return;
        }
        el.classList.add('rv');
        el.style.setProperty('--rv-delay', `${Math.min(i, 6) * 45}ms`);
        io.observe(el);
      });
    };
    register();
    const mo = new MutationObserver(() => register());
    mo.observe(host, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [dep]);
}

export function CountUp({ value, suffix = '', duration = 850 }: { value: number; suffix?: string; duration?: number }) {
  const [display, setDisplay] = useState(() => (prefersReducedMotion() ? value : 0));
  const ref = useRef<HTMLSpanElement>(null);
  const inViewRef = useRef(false);
  const displayRef = useRef(display);
  displayRef.current = display;

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let raf = 0;
    const animate = () => {
      const from = displayRef.current;
      if (from === value) return;
      if (prefersReducedMotion()) {
        setDisplay(value);
        return;
      }
      const t0 = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        setDisplay(Math.round(from + (value - from) * eased));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    if (inViewRef.current) {
      animate();
      return () => cancelAnimationFrame(raf);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          inViewRef.current = true;
          io.disconnect();
          animate();
        }
      },
      { threshold: 0.2 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);

  return (
    <span ref={ref} className="count-up">
      {faNumber(display)}
      {suffix}
    </span>
  );
}

export function TiltCard({ children, className = '', max = 5 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || prefersReducedMotion()) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty('--tilt-x', `${(-py * max).toFixed(2)}deg`);
    el.style.setProperty('--tilt-y', `${(px * max).toFixed(2)}deg`);
    el.style.setProperty('--glare-x', `${((px + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty('--glare-y', `${((py + 0.5) * 100).toFixed(1)}%`);
    el.classList.add('tilting');
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--tilt-x', '0deg');
    el.style.setProperty('--tilt-y', '0deg');
    el.classList.remove('tilting');
  };

  return (
    <div ref={ref} className={`tilt-card${className ? ` ${className}` : ''}`} onPointerMove={onMove} onPointerLeave={onLeave}>
      {children}
    </div>
  );
}

export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const p = max > 0 ? Math.min(1, doc.scrollTop / max) : 0;
      if (ref.current) ref.current.style.transform = `scaleX(${p})`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return <div ref={ref} className="scroll-progress" aria-hidden="true" />;
}

export function HeroDecor() {
  return (
    <div className="hero-decor" aria-hidden="true">
      <svg className="hero-spiral" viewBox="0 0 240 240" fill="none">
        <defs>
          <linearGradient id="hero-spiral-grad" x1="0" y1="0" x2="240" y2="240">
            <stop stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="1" stopColor="#fde68a" stopOpacity="0.25" />
          </linearGradient>
        </defs>
        <path
          className="hero-spiral-path"
          d="M120 120 C120 94 154 90 162 114 C172 144 138 172 102 160 C60 146 54 92 88 62 C128 26 194 46 214 102 C224 132 218 164 198 186"
          stroke="url(#hero-spiral-grad)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="120" cy="120" r="5" fill="#ffffff" opacity="0.95" />
        <circle cx="120" cy="120" r="14" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.4" />
        <circle cx="120" cy="120" r="30" stroke="#ffffff" strokeOpacity="0.2" strokeWidth="1.2" strokeDasharray="4 7" />
        <circle cx="120" cy="120" r="52" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="1.2" />
      </svg>
      <span className="hero-glyph hg-1">π</span>
      <span className="hero-glyph hg-2">∑</span>
      <span className="hero-glyph hg-3">√</span>
      <span className="hero-glyph hg-4">∞</span>
      <span className="hero-glyph hg-5">Δ</span>
      <span className="hero-glyph hg-6">x²</span>
      <span className="hero-ribbon hr-1" />
      <span className="hero-ribbon hr-2" />
    </div>
  );
}
