/* Procedural mathematical art generators (offline, instant, deterministic per seed). */

export interface ArtPalette {
  id: string;
  label: string;
  bg: [string, string];
  colors: string[];
}

export const PALETTES: ArtPalette[] = [
  { id: 'neon', label: 'نئون', bg: ['#0b1020', '#1a0b2e'], colors: ['#22d3ee', '#a78bfa', '#f472b6', '#34d399', '#fbbf24', '#60a5fa'] },
  { id: 'cosmic', label: 'کیهانی', bg: ['#020617', '#1e1b4b'], colors: ['#c084fc', '#818cf8', '#38bdf8', '#f472b6', '#e0e7ff', '#a5b4fc'] },
  { id: 'gold', label: 'طلایی', bg: ['#0c0a09', '#1c1917'], colors: ['#fbbf24', '#f59e0b', '#fde68a', '#fb923c', '#facc15', '#fff7ed'] },
  { id: 'ocean', label: 'اقیانوس', bg: ['#021b3a', '#063a5c'], colors: ['#22d3ee', '#38bdf8', '#818cf8', '#2dd4bf', '#a5f3fc', '#7dd3fc'] },
  { id: 'sunset', label: 'غروب', bg: ['#1a0b2e', '#3b0f3f'], colors: ['#ff9a3c', '#ff5f6d', '#ffc371', '#f857a6', '#fddb92', '#fb7185'] },
  { id: 'pastel', label: 'پاستل', bg: ['#fdf6ff', '#eef6ff'], colors: ['#a78bfa', '#60a5fa', '#f472b6', '#34d399', '#fbbf24', '#fb923c'] },
  { id: 'paper', label: 'کاغذی', bg: ['#ffffff', '#f1f5f9'], colors: ['#0f172a', '#2563eb', '#64748b', '#0d9488', '#e11d48', '#7c3aed'] },
];

export interface ArtParamDef {
  key: 'a' | 'b' | 'c';
  label: string;
  min: number;
  max: number;
  step: number;
  def: number;
}

export interface ArtGenerator {
  id: string;
  label: string;
  tag: string;
  desc: string;
  params: ArtParamDef[];
}

export const GENERATORS: ArtGenerator[] = [
  {
    id: 'golden',
    label: 'مارپیچ طلایی',
    tag: 'φ = ۱٫۶۱۸',
    desc: 'مارپیچ لگاریتمی با نسبت طلایی؛ همان نسبتی که در صدف، گل آفتابگردان و کهکشان‌ها دیده می‌شود.',
    params: [
      { key: 'a', label: 'دورهای مارپیچ', min: 2, max: 8, step: 0.5, def: 4.5 },
      { key: 'b', label: 'ضخامت خط', min: 1, max: 10, step: 0.5, def: 3 },
      { key: 'c', label: 'چرخش', min: 0, max: 360, step: 15, def: 0 },
    ],
  },
  {
    id: 'mandelbrot',
    label: 'برخال مندلبروت',
    tag: 'z ↦ z² + c',
    desc: 'مجموعه مندلبروت؛ مرز بی‌نهایت پیچیده که از تکرار یک فرمول ساده ساخته می‌شود.',
    params: [
      { key: 'a', label: 'بزرگ‌نمایی', min: 1, max: 12, step: 0.25, def: 1.5 },
      { key: 'b', label: 'جابه‌جایی افقی', min: -1, max: 1, step: 0.02, def: -0.55 },
      { key: 'c', label: 'تعداد تکرار', min: 40, max: 220, step: 10, def: 110 },
    ],
  },
  {
    id: 'julia',
    label: 'مجموعه جولیا',
    tag: 'z² + c',
    desc: 'برخال جولیا با ثابت $c$؛ با تغییر $c$ شکل آن از گردابه به شاخه‌های ظریف تغییر می‌کند.',
    params: [
      { key: 'a', label: 'بخش حقیقی c', min: -1, max: 1, step: 0.02, def: -0.72 },
      { key: 'b', label: 'بخش موهومی c', min: -1, max: 1, step: 0.02, def: 0.27 },
      { key: 'c', label: 'تعداد تکرار', min: 40, max: 200, step: 10, def: 100 },
    ],
  },
  {
    id: 'sierpinski',
    label: 'مثلث سیرپینسکی',
    tag: 'بی‌نهایت خودمتشابه',
    desc: 'با بازی تصادفی میان سه رأس مثلث، برخالی خودمتشابه ساخته می‌شود؛ یک آزمایش احتمال و هندسه!',
    params: [
      { key: 'a', label: 'تعداد نقطه', min: 1000, max: 12000, step: 500, def: 6000 },
      { key: 'b', label: 'اندازه نقطه', min: 0.6, max: 3, step: 0.2, def: 1.4 },
      { key: 'c', label: 'چرخش', min: 0, max: 360, step: 15, def: 0 },
    ],
  },
  {
    id: 'pythagoras',
    label: 'درخت فیثاغورس',
    tag: 'قضیه فیثاغورس',
    desc: 'در هر شاخه، مربعی روی وتر مثلث قائم‌الزاویه ساخته می‌شود؛ نتیجه یک درخت برخالی زنده است.',
    params: [
      { key: 'a', label: 'عمق شاخه‌ها', min: 4, max: 11, step: 1, def: 9 },
      { key: 'b', label: 'زاویه شاخه (°)', min: 20, max: 65, step: 1, def: 42 },
    ],
  },
  {
    id: 'phyllotaxis',
    label: 'گل آفتابگردان',
    tag: 'زاویه ۱۳۷٫۵°',
    desc: 'چیدمان دانه‌های آفتابگردان با زاویه طلایی ۱۳۷٫۵ درجه؛ نسبت طلایی در دل طبیعت.',
    params: [
      { key: 'a', label: 'تعداد دانه', min: 200, max: 1400, step: 50, def: 750 },
      { key: 'b', label: 'زاویه (°)', min: 130, max: 145, step: 0.5, def: 137.5 },
      { key: 'c', label: 'اندازه دانه', min: 1, max: 9, step: 0.5, def: 4.5 },
    ],
  },
  {
    id: 'lissajous',
    label: 'منحنی لیساژو',
    tag: 'sin(a·t) , sin(b·t)',
    desc: 'منحنی‌های لیساژو از ترکیب دو حرکت نوسانی در دو راستای عمود ساخته می‌شوند؛ نسبت بسامدها شکل را تعیین می‌کند.',
    params: [
      { key: 'a', label: 'بسامد افقی', min: 1, max: 9, step: 1, def: 3 },
      { key: 'b', label: 'بسامد عمودی', min: 1, max: 9, step: 1, def: 4 },
      { key: 'c', label: 'اختلاف فاز (°)', min: 0, max: 180, step: 5, def: 90 },
    ],
  },
  {
    id: 'tessellation',
    label: 'کاشی‌کاری ستاره‌ای',
    tag: 'تقارن و دوران',
    desc: 'کاشی‌کاری هندسی اسلامی با مربع‌ها و ستاره‌های هشت‌پر؛ ترکیب دوران و تقارن در شبکه‌ای منظم.',
    params: [
      { key: 'a', label: 'تعداد شبکه', min: 3, max: 9, step: 1, def: 5 },
      { key: 'b', label: 'زاویه دوران (°)', min: 0, max: 45, step: 2.5, def: 22.5 },
      { key: 'c', label: 'ضخامت خط', min: 1, max: 8, step: 0.5, def: 3 },
    ],
  },
];

export function getGenerator(id: string): ArtGenerator {
  return GENERATORS.find((g) => g.id === id) ?? GENERATORS[0];
}

export function defaultParams(id: string): { a: number; b: number; c: number } {
  const gen = getGenerator(id);
  const out = { a: 0, b: 0, c: 0 };
  for (const p of gen.params) out[p.key] = p.def;
  return out;
}

export function getPalette(id: string): ArtPalette {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

/* ---------- helpers ---------- */

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(colors: string[], t: number, alpha = 1): string {
  const n = colors.length;
  const x = ((t % 1) + 1) % 1;
  const pos = x * n;
  const i = Math.floor(pos) % n;
  const j = (i + 1) % n;
  const f = pos - Math.floor(pos);
  const a = hexToRgb(colors[i]);
  const b = hexToRgb(colors[j]);
  const r = Math.round(a[0] + (b[0] - a[0]) * f);
  const g = Math.round(a[1] + (b[1] - a[1]) * f);
  const bl = Math.round(a[2] + (b[2] - a[2]) * f);
  return `rgba(${r},${g},${bl},${alpha})`;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paintBackground(ctx: CanvasRenderingContext2D, W: number, H: number, pal: ArtPalette, angle = 135) {
  const rad = (angle * Math.PI) / 180;
  const cx = W / 2;
  const cy = H / 2;
  const len = Math.max(W, H);
  const dx = Math.cos(rad) * len * 0.6;
  const dy = Math.sin(rad) * len * 0.6;
  const g = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
  g.addColorStop(0, pal.bg[0]);
  g.addColorStop(1, pal.bg[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function isLight(pal: ArtPalette): boolean {
  const [r, g, b] = hexToRgb(pal.bg[0]);
  return (r + g + b) / 3 > 180;
}

/* ---------- generators ---------- */

function drawGolden(ctx: CanvasRenderingContext2D, W: number, H: number, pal: ArtPalette, p: { a: number; b: number; c: number }, seed: number) {
  paintBackground(ctx, W, H, pal);
  const phi = (1 + Math.sqrt(5)) / 2;
  const b = Math.log(phi) / (Math.PI / 2);
  const cx = W * 0.5;
  const cy = H * 0.5;
  const turns = p.a;
  const maxTheta = turns * Math.PI * 2;
  const R = Math.min(W, H) * 0.47;
  const r0 = R * Math.exp(-b * maxTheta);
  const rot = (p.c * Math.PI) / 180 + seed * 0.0001;
  const rng = mulberry32(seed);
  const light = isLight(pal);

  // faint concentric guide rings
  for (let i = 0; i < 6; i++) {
    const rr = R * (0.35 + i * 0.11);
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.strokeStyle = light ? 'rgba(15,23,42,0.05)' : 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // spiral layers
  const layers = 3;
  for (let layer = layers - 1; layer >= 0; layer--) {
    ctx.beginPath();
    const steps = 520;
    const scale = 1 - layer * 0.16;
    for (let i = 0; i <= steps; i++) {
      const theta = (i / steps) * maxTheta;
      const r = r0 * Math.exp(b * theta) * scale;
      const x = cx + Math.cos(theta + rot) * r;
      const y = cy + Math.sin(theta + rot) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    const grad = ctx.createLinearGradient(0, 0, W, H);
    const base = layer === 0 ? 0 : layer * 0.27 + rng() * 0.05;
    grad.addColorStop(0, lerpColor(pal.colors, base, layer === 0 ? 1 : 0.55));
    grad.addColorStop(0.5, lerpColor(pal.colors, base + 0.33, layer === 0 ? 1 : 0.55));
    grad.addColorStop(1, lerpColor(pal.colors, base + 0.66, layer === 0 ? 1 : 0.55));
    ctx.strokeStyle = grad;
    ctx.lineWidth = p.b * (layer === 0 ? 1.6 : 0.9);
    ctx.lineCap = 'round';
    if (layer === 0) {
      ctx.shadowColor = lerpColor(pal.colors, 0.2, 0.8);
      ctx.shadowBlur = p.b * 6;
    } else {
      ctx.shadowBlur = 0;
    }
    ctx.stroke();
  }
  ctx.shadowBlur = 0;

  // Fibonacci dots along the main spiral
  const dots = 10;
  for (let i = 0; i <= dots; i++) {
    const theta = (i / dots) * maxTheta;
    const r = r0 * Math.exp(b * theta);
    const x = cx + Math.cos(theta + rot) * r;
    const y = cy + Math.sin(theta + rot) * r;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(2, p.b * (0.9 + (i / dots) * 1.6)), 0, Math.PI * 2);
    ctx.fillStyle = lerpColor(pal.colors, i / dots + 0.1, 0.95);
    ctx.shadowColor = lerpColor(pal.colors, i / dots + 0.1, 0.9);
    ctx.shadowBlur = 14;
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  // golden rectangles outline
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  const rw = Math.min(W, H) * 0.9;
  const rh = rw / phi;
  ctx.strokeStyle = light ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1.5;
  let x = -rw / 2;
  let y = -rh / 2;
  let w = rw;
  let h = rh;
  for (let i = 0; i < 7; i++) {
    ctx.strokeRect(x, y, w, h);
    if (w >= h) {
      x += h;
      w -= h;
    } else {
      y += w;
      h -= w;
    }
    const tmp = w;
    w = h;
    h = tmp;
  }
  ctx.restore();
}

function fractalPixels(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  pal: ArtPalette,
  maxIter: number,
  pick: (px: number, py: number) => { cr: number; ci: number; zr: number; zi: number }
) {
  const img = ctx.createImageData(W, H);
  const data = img.data;
  const n = pal.colors.length;
  const rgb = pal.colors.map(hexToRgb);
  const light = isLight(pal);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const start = pick(x, y);
      let zr = start.zr;
      let zi = start.zi;
      let i = 0;
      let zr2 = zr * zr;
      let zi2 = zi * zi;
      while (zr2 + zi2 <= 16 && i < maxIter) {
        zi = 2 * zr * zi + start.ci;
        zr = zr2 - zi2 + start.cr;
        zr2 = zr * zr;
        zi2 = zi * zi;
        i++;
      }
      const idx = (y * W + x) * 4;
      if (i >= maxIter) {
        const [r, g, b] = hexToRgb(pal.bg[0]);
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      } else {
        const mag = Math.sqrt(zr2 + zi2);
        const smooth = i + 1 - Math.log2(Math.max(1, Math.log2(Math.max(2, mag))));
        const t = (smooth / maxIter) * 6 + 0.1;
        const pos = ((t % 1) + 1) % 1 * n;
        const a = Math.floor(pos) % n;
        const b2 = (a + 1) % n;
        const f = pos - Math.floor(pos);
        const c0 = rgb[a];
        const c1 = rgb[b2];
        const shade = light ? 0.25 + 0.75 * (smooth / maxIter) : 0.35 + 0.65 * (smooth / maxIter);
        data[idx] = Math.round((c0[0] + (c1[0] - c0[0]) * f) * shade);
        data[idx + 1] = Math.round((c0[1] + (c1[1] - c0[1]) * f) * shade);
        data[idx + 2] = Math.round((c0[2] + (c1[2] - c0[2]) * f) * shade);
        data[idx + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

function drawMandelbrot(ctx: CanvasRenderingContext2D, W: number, H: number, pal: ArtPalette, p: { a: number; b: number; c: number }) {
  const zoom = Math.max(1, p.a);
  const span = 3.1 / zoom;
  const centerX = p.b;
  const centerY = 0;
  const scale = Math.min(W, H) / span;
  const maxIter = Math.round(p.c);
  fractalPixels(ctx, W, H, pal, maxIter, (x, y) => ({
    cr: centerX + (x - W / 2) / scale,
    ci: centerY + (y - H / 2) / scale,
    zr: 0,
    zi: 0,
  }));
}

function drawJulia(ctx: CanvasRenderingContext2D, W: number, H: number, pal: ArtPalette, p: { a: number; b: number; c: number }) {
  const span = 3.4;
  const scale = Math.min(W, H) / span;
  const maxIter = Math.round(p.c);
  const cr = p.a;
  const ci = p.b;
  fractalPixels(ctx, W, H, pal, maxIter, (x, y) => ({
    cr,
    ci,
    zr: (x - W / 2) / scale,
    zi: (y - H / 2) / scale,
  }));
}

function drawSierpinski(ctx: CanvasRenderingContext2D, W: number, H: number, pal: ArtPalette, p: { a: number; b: number; c: number }, seed: number) {
  paintBackground(ctx, W, H, pal);
  const rng = mulberry32(seed);
  const rot = (p.c * Math.PI) / 180;
  const cx = W / 2;
  const cy = H / 2;
  const R = Math.min(W, H) * 0.44;
  const verts = [0, 1, 2].map((i) => {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / 3 + rot;
    return { x: cx + Math.cos(ang) * R, y: cy + Math.sin(ang) * R };
  });
  const total = Math.round(p.a);
  let px = cx;
  let py = cy;
  const size = p.b;
  ctx.globalCompositeOperation = isLight(pal) ? 'source-over' : 'lighter';
  for (let i = 0; i < total; i++) {
    const v = Math.floor(rng() * 3);
    px = (px + verts[v].x) / 2;
    py = (py + verts[v].y) / 2;
    if (i < 30) continue;
    ctx.fillStyle = lerpColor(pal.colors, v / 3 + (i / total) * 0.15, isLight(pal) ? 0.55 : 0.8);
    ctx.beginPath();
    ctx.arc(px, py, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  // vertex markers
  for (const v of verts) {
    ctx.beginPath();
    ctx.arc(v.x, v.y, Math.max(4, size * 3), 0, Math.PI * 2);
    ctx.fillStyle = lerpColor(pal.colors, 0.1, 1);
    ctx.shadowColor = lerpColor(pal.colors, 0.1, 0.9);
    ctx.shadowBlur = 18;
    ctx.fill();
  }
  ctx.shadowBlur = 0;
}

function drawPythagoras(ctx: CanvasRenderingContext2D, W: number, H: number, pal: ArtPalette, p: { a: number; b: number; c: number }, seed: number) {
  paintBackground(ctx, W, H, pal);
  const rng = mulberry32(seed);
  const maxDepth = Math.round(p.a);
  const alpha = (p.b * Math.PI) / 180;
  const light = isLight(pal);
  const base = Math.min(W, H) * 0.16;
  const cx = W / 2;
  const baseY = H * 0.93;

  function node(x: number, y: number, s: number, angle: number, depth: number) {
    const c = Math.cos(angle);
    const sn = Math.sin(angle);
    const p1 = { x, y };
    const p2 = { x: x + s * c, y: y + s * sn };
    const p3 = { x: p2.x + s * sn, y: p2.y - s * c };
    const p4 = { x: x + s * sn, y: y - s * c };
    const t = depth / Math.max(1, maxDepth);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.lineTo(p4.x, p4.y);
    ctx.closePath();
    ctx.fillStyle = lerpColor(pal.colors, t + rng() * 0.06, light ? 0.24 : 0.2);
    ctx.fill();
    ctx.strokeStyle = lerpColor(pal.colors, t + 0.12, light ? 0.9 : 0.95);
    ctx.lineWidth = Math.max(0.8, 3.2 - depth * 0.26);
    ctx.stroke();
    if (depth >= maxDepth || s < 3.2) return;
    const cosA = Math.cos(alpha);
    const sinA = Math.sin(alpha);
    const apex = { x: p4.x + Math.cos(angle - alpha) * s * cosA, y: p4.y + Math.sin(angle - alpha) * s * cosA };
    node(p4.x, p4.y, s * cosA, angle - alpha, depth + 1);
    node(apex.x, apex.y, s * sinA, angle + Math.PI / 2 - alpha, depth + 1);
  }

  node(cx - base / 2, baseY, base, 0, 0);
}

function drawPhyllotaxis(ctx: CanvasRenderingContext2D, W: number, H: number, pal: ArtPalette, p: { a: number; b: number; c: number }, seed: number) {
  paintBackground(ctx, W, H, pal, 160);
  const n = Math.round(p.a);
  const angle = (p.b * Math.PI) / 180;
  const dot = p.c;
  const cx = W / 2;
  const cy = H / 2;
  const maxR = Math.min(W, H) * 0.46;
  const c = maxR / Math.sqrt(n);
  const rng = mulberry32(seed);
  const jitter = (rng() - 0.5) * 0.004;
  const light = isLight(pal);
  for (let i = 1; i <= n; i++) {
    const theta = i * (angle + jitter);
    const r = c * Math.sqrt(i);
    const x = cx + r * Math.cos(theta);
    const y = cy + r * Math.sin(theta);
    const size = Math.max(0.6, dot * (0.35 + (i / n) * 1.5));
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fillStyle = lerpColor(pal.colors, i / n, light ? 0.85 : 0.9);
    ctx.fill();
  }
  // center glow
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR * 0.35);
  glow.addColorStop(0, lerpColor(pal.colors, 0.1, light ? 0.25 : 0.4));
  glow.addColorStop(1, lerpColor(pal.colors, 0.1, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.35, 0, Math.PI * 2);
  ctx.fill();
}

function drawLissajous(ctx: CanvasRenderingContext2D, W: number, H: number, pal: ArtPalette, p: { a: number; b: number; c: number }, seed: number) {
  paintBackground(ctx, W, H, pal);
  const a = Math.round(p.a);
  const b = Math.round(p.b);
  const phase = (p.c * Math.PI) / 180;
  const cx = W / 2;
  const cy = H / 2;
  const R = Math.min(W, H) * 0.44;
  const light = isLight(pal);
  const layers = 5;
  const rng = mulberry32(seed);
  for (let layer = layers - 1; layer >= 0; layer--) {
    const scale = 1 - layer * 0.11;
    const steps = 1800;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI * 2;
      const x = cx + Math.sin(a * t + phase + layer * 0.22) * R * scale;
      const y = cy + Math.sin(b * t) * R * scale;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    const grad = ctx.createLinearGradient(0, 0, W, H);
    const base = layer * 0.2 + rng() * 0.04;
    grad.addColorStop(0, lerpColor(pal.colors, base, layer === 0 ? 1 : 0.5));
    grad.addColorStop(0.5, lerpColor(pal.colors, base + 0.35, layer === 0 ? 1 : 0.5));
    grad.addColorStop(1, lerpColor(pal.colors, base + 0.7, layer === 0 ? 1 : 0.5));
    ctx.strokeStyle = grad;
    ctx.lineWidth = layer === 0 ? 3 : 1.2;
    if (layer === 0) {
      ctx.shadowColor = lerpColor(pal.colors, 0.3, 0.85);
      ctx.shadowBlur = 16;
    } else {
      ctx.shadowBlur = 0;
    }
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  // grid cross
  ctx.strokeStyle = light ? 'rgba(15,23,42,0.07)' : 'rgba(255,255,255,0.07)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - R, cy);
  ctx.lineTo(cx + R, cy);
  ctx.moveTo(cx, cy - R);
  ctx.lineTo(cx, cy + R);
  ctx.stroke();
}

function drawTessellation(ctx: CanvasRenderingContext2D, W: number, H: number, pal: ArtPalette, p: { a: number; b: number; c: number }, seed: number) {
  paintBackground(ctx, W, H, pal, 120);
  const n = Math.round(p.a);
  const cell = Math.max(W, H) / n;
  const cols = Math.ceil(W / cell) + 1;
  const rows = Math.ceil(H / cell) + 1;
  const rot = (p.b * Math.PI) / 180;
  const lw = p.c;
  const light = isLight(pal);
  const rng = mulberry32(seed);
  const offsetX = (W - (cols - 1) * cell) / 2;
  const offsetY = (H - (rows - 1) * cell) / 2;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = offsetX + c * cell;
      const y = offsetY + r * cell;
      const idx = (r + c) % 3;
      const baseColor = pal.colors[(r * 2 + c + Math.floor(rng() * 2)) % pal.colors.length];
      // filled diamond
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot + (idx === 1 ? Math.PI / 4 : 0));
      const s = cell * 0.48;
      ctx.beginPath();
      ctx.rect(-s, -s, s * 2, s * 2);
      ctx.fillStyle = lerpColor(pal.colors, (r + c) / (rows + cols), light ? 0.1 : 0.12);
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = baseColor;
      ctx.stroke();
      // inner rotated square
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.rect(-s * 0.62, -s * 0.62, s * 1.24, s * 1.24);
      ctx.strokeStyle = lerpColor(pal.colors, (r * 3 + c * 2) / (rows * 3 + cols * 2), 0.95);
      ctx.lineWidth = Math.max(1, lw * 0.75);
      ctx.stroke();
      // small center star
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const ang = (k * Math.PI) / 4;
        const rr = k % 2 === 0 ? s * 0.34 : s * 0.15;
        const px = Math.cos(ang) * rr;
        const py = Math.sin(ang) * rr;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = lerpColor(pal.colors, (r + c + 1) / (rows + cols), 0.9);
      ctx.fill();
      ctx.restore();
    }
  }
}

/* ---------- public render ---------- */

export interface RenderOptions {
  genId: string;
  paletteId: string;
  params: { a: number; b: number; c: number };
  seed: number;
}

export function renderMathArt(canvas: HTMLCanvasElement, opts: RenderOptions) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  const pal = getPalette(opts.paletteId);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  try {
    switch (opts.genId) {
      case 'golden':
        drawGolden(ctx, W, H, pal, opts.params, opts.seed);
        break;
      case 'mandelbrot':
        drawMandelbrot(ctx, W, H, pal, opts.params);
        break;
      case 'julia':
        drawJulia(ctx, W, H, pal, opts.params);
        break;
      case 'sierpinski':
        drawSierpinski(ctx, W, H, pal, opts.params, opts.seed);
        break;
      case 'pythagoras':
        drawPythagoras(ctx, W, H, pal, opts.params, opts.seed);
        break;
      case 'phyllotaxis':
        drawPhyllotaxis(ctx, W, H, pal, opts.params, opts.seed);
        break;
      case 'lissajous':
        drawLissajous(ctx, W, H, pal, opts.params, opts.seed);
        break;
      case 'tessellation':
        drawTessellation(ctx, W, H, pal, opts.params, opts.seed);
        break;
      default:
        drawGolden(ctx, W, H, pal, opts.params, opts.seed);
    }
  } catch {
    paintBackground(ctx, W, H, pal);
  }
  ctx.restore();
}

export function makeThumb(source: HTMLCanvasElement, maxSize = 480): string {
  const ratio = Math.min(1, maxSize / Math.max(source.width, source.height));
  const tw = Math.max(1, Math.round(source.width * ratio));
  const th = Math.max(1, Math.round(source.height * ratio));
  const c = document.createElement('canvas');
  c.width = tw;
  c.height = th;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.drawImage(source, 0, 0, tw, th);
    return c.toDataURL('image/jpeg', 0.82);
  }
  return source.toDataURL('image/jpeg', 0.82);
}
