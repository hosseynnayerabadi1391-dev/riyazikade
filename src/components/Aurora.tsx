import { useEffect, useRef } from 'react';

const SYMBOLS = ['π', '∑', '√', '∞', 'Δ', 'θ', '∫', 'x²', '≠', '≈', '%', '÷', '±', 'λ', 'Ω', '∂', 'a²+b²', '|x|'];
const PALETTE = ['#22d3ee', '#7c5cff', '#f472b6', '#f59e0b', '#34d399', '#60a5fa'];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  sym: string;
  color: string;
  alpha: number;
  phase: number;
}

export function Aurora() {
  return (
    <div className="aurora" aria-hidden="true">
      <span className="aurora-blob blob-1" />
      <span className="aurora-blob blob-2" />
      <span className="aurora-blob blob-3" />
      <span className="aurora-grid" />
    </div>
  );
}

export function MathCanvas({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const particles: Particle[] = [];

    const seed = () => {
      particles.length = 0;
      const count = Math.max(14, Math.min(30, Math.round(width / 38)));
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.28,
          size: 14 + Math.random() * 22,
          sym: SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
          color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
          alpha: 0.12 + Math.random() * 0.22,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      draw(0);
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!reduce) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -40) p.x = width + 40;
          if (p.x > width + 40) p.x = -40;
          if (p.y < -40) p.y = height + 40;
          if (p.y > height + 40) p.y = -40;
        }
        const floatY = reduce ? 0 : Math.sin(t / 1600 + p.phase) * 6;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.font = `700 ${p.size}px Vazirmatn, Segoe UI, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.sym, p.x, p.y + floatY);
        ctx.restore();
      }
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i];
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 130) {
            ctx.save();
            ctx.globalAlpha = (1 - d / 130) * 0.12;
            ctx.strokeStyle = '#9db7ff';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
            ctx.restore();
          }
        }
      }
    };

    const loop = (t: number) => {
      draw(t);
      raf = requestAnimationFrame(loop);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    if (!reduce) raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className={className ?? 'math-canvas'} aria-hidden="true" />;
}
