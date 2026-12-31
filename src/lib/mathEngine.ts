/* Local, offline step-by-step math engine for 9th-grade problems. */

export type SolveMode = 'full' | 'hint' | 'concept';

export interface LocalSolution {
  kind: string;
  title: string;
  conceptId?: string;
  markdown: string;
  answerTex?: string;
  answerPlain?: string;
}

/* ---------- text helpers ---------- */

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

export function toFa(value: number | string): string {
  return String(value).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

function normalizeDigits(s: string): string {
  return s
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

function normalizeMathText(s: string): string {
  return normalizeDigits(s)
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\u200e\u200f]/g, '')
    .replace(/[×✕⋅·✖]/g, '*')
    .replace(/[÷∕]/g, '/')
    .replace(/[−–—ـ]/g, '-')
    .replace(/[٪%]/g, '%')
    .replace(/٫/g, '.')
    .replace(/٬|,/g, '')
    .replace(/≥|=>|≥/g, '>=')
    .replace(/≤|=</g, '<=')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/[«»"']/g, '');
}

function stripPersianWords(s: string): string {
  return s
    .replace(/[\u0600-\u06FF\u200c]+/g, '\u0001')
    .replace(/[؟?؛;:،!]/g, '\u0001')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\u0001[\s\u0001]*/g, '  ')
    .trim();
}

/* ---------- number formatting ---------- */

function gcdInt(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function toFraction(value: number, maxDen = 200): [number, number] | null {
  if (!Number.isFinite(value)) return null;
  if (Math.abs(value - Math.round(value)) < 1e-9) return [Math.round(value), 1];
  const sign = value < 0 ? -1 : 1;
  const x = Math.abs(value);
  let h1 = 1;
  let h2 = 0;
  let k1 = 0;
  let k2 = 1;
  let b = x;
  for (let i = 0; i < 30; i++) {
    const a = Math.floor(b);
    const h = a * h1 + h2;
    const k = a * k1 + k2;
    if (k > maxDen) break;
    h2 = h1;
    h1 = h;
    k2 = k1;
    k1 = k;
    if (Math.abs(x - h / k) < 1e-10) break;
    const frac = b - a;
    if (frac < 1e-12) break;
    b = 1 / frac;
  }
  if (k1 > 0 && Math.abs(x - h1 / k1) < 1e-8) return [sign * h1, k1];
  return null;
}

function texNum(value: number): string {
  const v = Math.abs(value) < 1e-10 ? 0 : value;
  if (Number.isInteger(v)) return String(v);
  const f = toFraction(v);
  if (f && f[1] <= 60) {
    const sign = f[0] < 0 ? '-' : '';
    const p = Math.abs(f[0]);
    if (f[1] === 1) return `${sign}${p}`;
    return `${sign}\\frac{${p}}{${f[1]}}`;
  }
  const rounded = Math.round(v * 1000) / 1000;
  return String(rounded);
}

function plainNum(value: number): string {
  const v = Math.abs(value) < 1e-10 ? 0 : value;
  if (Number.isInteger(v)) return String(v);
  const f = toFraction(v);
  if (f && f[1] <= 60) return f[1] === 1 ? String(f[0]) : `${f[0]}/${f[1]}`;
  return String(Math.round(v * 1000) / 1000);
}

function faPlain(value: number): string {
  return toFa(plainNum(value));
}

/* ---------- polynomial parser (single variable) ---------- */

class MathParseError extends Error {}

interface Poly {
  c: number[];
}

function polyConst(n: number): Poly {
  return { c: [n] };
}

function polyVar(): Poly {
  return { c: [0, 1] };
}

function polyTrim(p: Poly): Poly {
  const c = [...p.c];
  while (c.length > 1 && Math.abs(c[c.length - 1]) < 1e-12) c.pop();
  return { c };
}

function polyDeg(p: Poly): number {
  return polyTrim(p).c.length - 1;
}

function polyAdd(a: Poly, b: Poly): Poly {
  const n = Math.max(a.c.length, b.c.length);
  const c = Array.from({ length: n }, (_, i) => (a.c[i] ?? 0) + (b.c[i] ?? 0));
  return polyTrim({ c });
}

function polySub(a: Poly, b: Poly): Poly {
  const n = Math.max(a.c.length, b.c.length);
  const c = Array.from({ length: n }, (_, i) => (a.c[i] ?? 0) - (b.c[i] ?? 0));
  return polyTrim({ c });
}

function polyNeg(a: Poly): Poly {
  return { c: a.c.map((v) => -v) };
}

function polyMul(a: Poly, b: Poly): Poly {
  if (polyDeg(a) + polyDeg(b) > 4) throw new MathParseError('degree too high');
  const c = new Array(a.c.length + b.c.length - 1).fill(0);
  for (let i = 0; i < a.c.length; i++) {
    for (let j = 0; j < b.c.length; j++) c[i + j] += a.c[i] * b.c[j];
  }
  return polyTrim({ c });
}

function polyPow(a: Poly, n: number): Poly {
  if (!Number.isInteger(n) || n < 0 || n > 4) throw new MathParseError('bad exponent');
  let out = polyConst(1);
  for (let i = 0; i < n; i++) out = polyMul(out, a);
  return out;
}

interface Token {
  t: 'num' | 'var' | 'op' | 'lparen' | 'rparen' | 'bar' | 'sqrt';
  v: string;
  n?: number;
}

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const s = expr.replace(/\s+/g, '');
  while (i < s.length) {
    const ch = s[i];
    if (/[0-9.]/.test(ch)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      const num = Number(s.slice(i, j));
      if (!Number.isFinite(num)) throw new MathParseError('bad number');
      tokens.push({ t: 'num', v: s.slice(i, j), n: num });
      i = j;
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      tokens.push({ t: 'var', v: ch.toLowerCase() });
      i++;
      continue;
    }
    if (ch === '√') {
      tokens.push({ t: 'sqrt', v: ch });
      i++;
      continue;
    }
    if (ch === '|') {
      tokens.push({ t: 'bar', v: ch });
      i++;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') {
      tokens.push({ t: 'lparen', v: '(' });
      i++;
      continue;
    }
    if (ch === ')' || ch === ']' || ch === '}') {
      tokens.push({ t: 'rparen', v: ')' });
      i++;
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ t: 'op', v: ch });
      i++;
      continue;
    }
    throw new MathParseError(`unexpected char ${ch}`);
  }
  // implicit multiplication: 2x, 3(x+1), (x+1)(x-1), x2? no
  const out: Token[] = [];
  for (let k = 0; k < tokens.length; k++) {
    const prev = out[out.length - 1];
    const cur = tokens[k];
    const prevEndsValue = prev && (prev.t === 'num' || prev.t === 'var' || prev.t === 'rparen');
    const curStartsValue = cur.t === 'num' || cur.t === 'var' || cur.t === 'lparen' || cur.t === 'sqrt';
    if (prevEndsValue && curStartsValue) out.push({ t: 'op', v: '*' });
    out.push(cur);
  }
  return out;
}

class PolyParser {
  private pos = 0;
  constructor(private tokens: Token[]) {}

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private next(): Token {
    const t = this.tokens[this.pos++];
    if (!t) throw new MathParseError('unexpected end');
    return t;
  }

  parse(): Poly {
    const p = this.expr();
    if (this.pos < this.tokens.length) throw new MathParseError('trailing tokens');
    return p;
  }

  private expr(): Poly {
    let left = this.term();
    for (;;) {
      const t = this.peek();
      if (t && t.t === 'op' && (t.v === '+' || t.v === '-')) {
        this.next();
        const right = this.term();
        left = t.v === '+' ? polyAdd(left, right) : polySub(left, right);
      } else break;
    }
    return left;
  }

  private term(): Poly {
    let left = this.unary();
    for (;;) {
      const t = this.peek();
      if (t && t.t === 'op' && (t.v === '*' || t.v === '/')) {
        this.next();
        const right = this.unary();
        if (t.v === '*') left = polyMul(left, right);
        else {
          if (polyDeg(right) !== 0) throw new MathParseError('divide by variable');
          const d = right.c[0];
          if (Math.abs(d) < 1e-12) throw new MathParseError('divide by zero');
          left = { c: left.c.map((v) => v / d) };
        }
      } else break;
    }
    return left;
  }

  private unary(): Poly {
    const t = this.peek();
    if (t && t.t === 'op' && (t.v === '+' || t.v === '-')) {
      this.next();
      const val = this.unary();
      return t.v === '-' ? polyNeg(val) : val;
    }
    return this.power();
  }

  private power(): Poly {
    let base = this.primary();
    const t = this.peek();
    if (t && t.t === 'op' && t.v === '^') {
      this.next();
      const exp = this.unary();
      if (polyDeg(exp) !== 0) throw new MathParseError('bad exponent');
      const n = exp.c[0];
      if (polyDeg(base) === 0) base = polyConst(Math.pow(base.c[0], n));
      else base = polyPow(base, n);
    }
    return base;
  }

  private primary(): Poly {
    const t = this.next();
    if (t.t === 'num') return polyConst(t.n as number);
    if (t.t === 'var') return polyVar();
    if (t.t === 'sqrt') {
      const inner = this.unary();
      if (polyDeg(inner) !== 0 || inner.c[0] < 0) throw new MathParseError('bad sqrt');
      return polyConst(Math.sqrt(inner.c[0]));
    }
    if (t.t === 'bar') {
      const inner = this.expr();
      if (this.next().t !== 'bar') throw new MathParseError('unclosed bar');
      if (polyDeg(inner) !== 0) throw new MathParseError('abs of variable');
      return polyConst(Math.abs(inner.c[0]));
    }
    if (t.t === 'lparen') {
      const inner = this.expr();
      if (this.next().t !== 'rparen') throw new MathParseError('unclosed paren');
      return inner;
    }
    throw new MathParseError('unexpected token');
  }
}

function parsePoly(expr: string): Poly {
  return new PolyParser(tokenize(expr)).parse();
}

/* ---------- linear expression with x and y ---------- */

interface Lin2 {
  x: number;
  y: number;
  c: number;
}

function parseLin2(expr: string): Lin2 {
  const tokens = tokenize(expr);
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => {
    const t = tokens[pos++];
    if (!t) throw new MathParseError('end');
    return t;
  };
  function exprFn(): Lin2 {
    let left = term();
    for (;;) {
      const t = peek();
      if (t && t.t === 'op' && (t.v === '+' || t.v === '-')) {
        next();
        const r = term();
        left = t.v === '+' ? add(left, r) : add(left, neg(r));
      } else break;
    }
    return left;
  }
  function term(): Lin2 {
    let left = unary();
    for (;;) {
      const t = peek();
      if (t && t.t === 'op' && (t.v === '*' || t.v === '/')) {
        next();
        const r = unary();
        if (t.v === '*') left = mul(left, r);
        else left = div(left, r);
      } else break;
    }
    return left;
  }
  function unary(): Lin2 {
    const t = peek();
    if (t && t.t === 'op' && (t.v === '+' || t.v === '-')) {
      next();
      const v = unary();
      return t.v === '-' ? neg(v) : v;
    }
    const p = next();
    if (p.t === 'num') return { x: 0, y: 0, c: p.n as number };
    if (p.t === 'var') {
      if (p.v === 'x') return { x: 1, y: 0, c: 0 };
      if (p.v === 'y') return { x: 0, y: 1, c: 0 };
      throw new MathParseError('bad var');
    }
    if (p.t === 'lparen') {
      const inner = exprFn();
      if (next().t !== 'rparen') throw new MathParseError('paren');
      return inner;
    }
    throw new MathParseError('bad token');
  }
  const add = (a: Lin2, b: Lin2): Lin2 => ({ x: a.x + b.x, y: a.y + b.y, c: a.c + b.c });
  const neg = (a: Lin2): Lin2 => ({ x: -a.x, y: -a.y, c: -a.c });
  const mul = (a: Lin2, b: Lin2): Lin2 => {
    const aConst = Math.abs(a.x) < 1e-12 && Math.abs(a.y) < 1e-12;
    const bConst = Math.abs(b.x) < 1e-12 && Math.abs(b.y) < 1e-12;
    if (aConst) return { x: b.x * a.c, y: b.y * a.c, c: b.c * a.c };
    if (bConst) return { x: a.x * b.c, y: a.y * b.c, c: a.c * b.c };
    throw new MathParseError('nonlinear');
  };
  const div = (a: Lin2, b: Lin2): Lin2 => {
    if (Math.abs(b.x) > 1e-12 || Math.abs(b.y) > 1e-12 || Math.abs(b.c) < 1e-12) throw new MathParseError('bad div');
    return { x: a.x / b.c, y: a.y / b.c, c: a.c / b.c };
  };
  const result = exprFn();
  if (pos < tokens.length) throw new MathParseError('trailing');
  return result;
}

/* ---------- markdown builders ---------- */

function wrapSolution(
  parts: { kind: string; title: string; conceptId?: string; questionTex: string; steps: string[]; answerTex: string; tip: string; check?: string },
  mode: SolveMode
): LocalSolution {
  const md: string[] = [];
  md.push('## صورت سؤال');
  md.push(parts.questionTex);
  md.push('');
  if (mode === 'hint') {
    md.push('## راهنمایی (بدون گفتن جواب)');
    const hints = parts.steps.slice(0, 2);
    hints.forEach((h, i) => md.push(`${toFa(i + 1)}. ${h}`));
    md.push('');
    md.push('> حالا خودت ادامه بده؛ جوابت را روی کاغذ بنویس و بعد دوباره اینجا حل کن تا با راه‌حل کامل مقایسه کنی. اگر گیر کردی حالت «حل کامل» را بزن.');
    return { kind: parts.kind, title: parts.title, conceptId: parts.conceptId, markdown: md.join('\n') };
  }
  md.push('## راه‌حل گام‌به‌گام');
  parts.steps.forEach((s, i) => md.push(`**گام ${toFa(i + 1)}:** ${s}`));
  md.push('');
  md.push('## پاسخ نهایی');
  md.push(`$$\\boxed{${parts.answerTex}}$$`);
  if (parts.check) {
    md.push('');
    md.push('## بررسی جواب');
    md.push(parts.check);
  }
  md.push('');
  md.push('## نکته آزمونی');
  md.push(parts.tip);
  return {
    kind: parts.kind,
    title: parts.title,
    conceptId: parts.conceptId,
    markdown: md.join('\n'),
    answerTex: parts.answerTex,
    answerPlain: parts.answerTex,
  };
}

/* ---------- linear equation solver from poly ---------- */

function polyToTex(p: Poly, varName = 'x'): string {
  const terms: string[] = [];
  const c = polyTrim(p).c;
  for (let i = c.length - 1; i >= 0; i--) {
    const v = c[i];
    if (Math.abs(v) < 1e-12) continue;
    const abs = Math.abs(v);
    const sign = v < 0 ? '-' : '+';
    let coef = '';
    if (i === 0) coef = texNum(abs);
    else if (Math.abs(abs - 1) < 1e-12) coef = '';
    else coef = texNum(abs);
    const varPart = i === 0 ? '' : i === 1 ? varName : `${varName}^{${i}}`;
    terms.push(`${sign} ${coef}${varPart}`);
  }
  if (!terms.length) return '0';
  return terms.join(' ').replace(/^\+ /, '');
}

function solvePolyEquation(left: Poly, right: Poly, mode: SolveMode, originalTex: string): LocalSolution | null {
  const diff = polySub(left, right);
  const deg = polyDeg(diff);
  if (deg > 1) return null;
  if (deg === 0) {
    if (Math.abs(diff.c[0]) < 1e-9) {
      return wrapSolution(
        {
          kind: 'identity',
          title: 'اتحاد (بی‌شمار جواب)',
          questionTex: originalTex,
          steps: ['دو طرف معادله پس از ساده‌سازی کاملاً برابر می‌شوند.'],
          answerTex: 'x \\in \\mathbb{R}',
          tip: 'وقتی پس از ساده‌سازی، دو طرف برابر شوند، هر عددی جواب است؛ اگر به عدد نادرست برسیم (مثل ۰=۵) معادله جواب ندارد.',
        },
        mode
      );
    }
    return null;
  }
  if (deg === 1) {
    const a = diff.c[1];
    const b = diff.c[0];
    const x = -b / a;
    const steps: string[] = [];
    steps.push(`ابتدا معادله را ساده می‌کنیم و همه جمله‌ها را به یک طرف می‌آوریم: $${polyToTex(diff)} = 0$`);
    steps.push(`جمله‌های دارای $x$ را یک طرف و عددها را طرف دیگر می‌بریم: $${texNum(a)}x = ${texNum(-b)}$`);
    steps.push(`دو طرف را بر ضریب $x$ (یعنی $${texNum(a)}$) تقسیم می‌کنیم: $x = \\dfrac{${texNum(-b)}}{${texNum(a)}} = ${texNum(x)}$`);
    const checkVal = left.c.reduce((acc, c, i) => acc + c * Math.pow(x, i), 0);
    const check = `مقدار $x = ${texNum(x)}$ را در معادله اصلی جای‌گذاری می‌کنیم؛ طرف چپ $${texNum(checkVal)}$ می‌شود و تساوی برقرار است. ✅`;
    return wrapSolution(
      {
        kind: 'linear-equation',
        title: 'معادله خطی یک‌متغیره',
        conceptId: 'linear-systems',
        questionTex: originalTex,
        steps,
        answerTex: `x = ${texNum(x)}`,
        check,
        tip: 'در معادله‌های خطی، اول پرانتزها را باز کن، بعد جمله‌های $x$ را به یک طرف و عددها را به طرف دیگر ببر؛ علامت هر جمله هنگام عبور از دو طرف عوض می‌شود.',
      },
      mode
    );
  }
  return null;
}

/* ---------- radical simplification ---------- */

function simplifyRadical(n: number): { a: number; b: number } {
  if (n < 0 || !Number.isFinite(n)) return { a: 1, b: n };
  let a = 1;
  let b = Math.round(n);
  for (let i = 2; i * i <= b; i++) {
    while (b % (i * i) === 0) {
      a *= i;
      b /= i * i;
    }
  }
  return { a, b };
}

function simplifyRadicalTex(n: number): { tex: string; plain: string } {
  const { a, b } = simplifyRadical(n);
  if (b === 1) return { tex: String(a), plain: String(a) };
  const coef = a === 1 ? '' : String(a);
  return { tex: `${coef}\\sqrt{${b}}`, plain: `${a === 1 ? '' : a}√${b}` };
}

function solveRadicals(mathText: string, mode: SolveMode, original: string): LocalSolution | null {
  if (!/√/.test(mathText)) return null;
  const compact = mathText.replace(/\s+/g, '');
  if (!/^[0-9√+\-*/()]+$/.test(compact)) return null;
  if (!/√\s*\d/.test(mathText)) return null;
  // terms of the form [coef]√n
  const termRe = /([+-]?)(\d*)\s*√\s*(\d+)/g;
  const terms: Array<{ sign: number; coef: number; n: number }> = [];
  let m: RegExpExecArray | null;
  let covered = '';
  while ((m = termRe.exec(mathText)) !== null) {
    const sign = m[1] === '-' ? -1 : 1;
    const coef = m[2] ? Number(m[2]) : 1;
    const n = Number(m[3]);
    terms.push({ sign, coef, n });
    covered += m[0];
  }
  if (!terms.length) return null;
  // make sure the expression only contains these terms (no stray numbers/operators)
  const remainder = mathText
    .replace(termRe, '')
    .replace(/[+\-\s]/g, '');
  if (remainder) return null;
  const steps: string[] = [];
  const groups = new Map<number, number>();
  const simplified = terms.map((t) => {
    const { a, b } = simplifyRadical(t.n);
    const c = t.sign * t.coef * a;
    groups.set(b, (groups.get(b) ?? 0) + c);
    return { ...t, a, b, c };
  });
  steps.push(
    'هر رادیکال را ساده می‌کنیم؛ بزرگ‌ترین مربع کامل داخل عدد را جدا می‌کنیم: ' +
      simplified.map((s) => `$\\sqrt{${s.n}} = ${s.a === 1 ? '' : s.a}\\sqrt{${s.b}}$`).join(' ، ')
  );
  const rewritten = simplified
    .map((s, i) => `${i === 0 ? (s.c < 0 ? '-' : '') : s.c < 0 ? ' - ' : ' + '}${Math.abs(s.c) === 1 ? '' : Math.abs(s.c)}\\sqrt{${s.b}}`)
    .join('');
  steps.push(`عبارت را با رادیکال‌های ساده‌شده بازنویسی می‌کنیم: $${rewritten}$`);
  const answerParts: string[] = [];
  let answerValue = 0;
  for (const [b, coef] of Array.from(groups.entries()).sort((a, b) => a[0] - b[0])) {
    if (Math.abs(coef) < 1e-12) continue;
    answerParts.push(`${coef < 0 ? '-' : ''}${Math.abs(coef) === 1 ? '' : Math.abs(coef)}\\sqrt{${b}}`);
    answerValue += coef * Math.sqrt(b);
  }
  steps.push('حالا رادیکال‌های هم‌خانواده را با هم جمع یا کم می‌کنیم (مثل جمع جمله‌های مشابه).');
  const answerTex = answerParts.length ? answerParts.join(' ').replace(/^\+ /, '') : '0';
  return wrapSolution(
    {
      kind: 'radicals',
      title: 'ساده‌سازی و جمع رادیکال‌ها',
      conceptId: 'roots',
      questionTex: `$$${original.replace(/\$/g, '')}$$`,
      steps,
      answerTex,
      check: `مقدار تقریبی عبارت $\\approx ${answerValue.toFixed(2)}$ است. ✅`,
      tip: 'برای ساده کردن رادیکال، بزرگ‌ترین مربع کامل داخل عدد را پیدا کن: $\\sqrt{72}=\\sqrt{36\\times 2}=6\\sqrt{2}$. فقط رادیکال‌هایی که زیرشان یکی است با هم جمع می‌شوند.',
    },
    mode
  );
}

/* ---------- arithmetic ---------- */

function evaluateArithmetic(expr: string): { value: number; steps: string[] } | null {
  const s = expr.replace(/\s+/g, '');
  if (!s || !/^[0-9+\-*/().√|]+$/.test(s)) return null;
  if (!/[0-9]/.test(s)) return null;
  const tokens = tokenize(s);
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => {
    const t = tokens[pos++];
    if (!t) throw new MathParseError('end');
    return t;
  };
  function exprFn(): number {
    let left = term();
    for (;;) {
      const t = peek();
      if (t && t.t === 'op' && (t.v === '+' || t.v === '-')) {
        next();
        const r = term();
        left = t.v === '+' ? left + r : left - r;
      } else break;
    }
    return left;
  }
  function term(): number {
    let left = unary();
    for (;;) {
      const t = peek();
      if (t && t.t === 'op' && (t.v === '*' || t.v === '/')) {
        next();
        const r = unary();
        left = t.v === '*' ? left * r : left / r;
      } else break;
    }
    return left;
  }
  function unary(): number {
    const t = peek();
    if (t && t.t === 'op' && (t.v === '+' || t.v === '-')) {
      next();
      const v = unary();
      return t.v === '-' ? -v : v;
    }
    return power();
  }
  function power(): number {
    let base = primary();
    const t = peek();
    if (t && t.t === 'op' && t.v === '^') {
      next();
      const exp = unary();
      base = Math.pow(base, exp);
    }
    return base;
  }
  function primary(): number {
    const t = next();
    if (t.t === 'num') return t.n as number;
    if (t.t === 'sqrt') return Math.sqrt(unary());
    if (t.t === 'bar') {
      const v = exprFn();
      if (next().t !== 'bar') throw new MathParseError('bar');
      return Math.abs(v);
    }
    if (t.t === 'lparen') {
      const v = exprFn();
      if (next().t !== 'rparen') throw new MathParseError('paren');
      return v;
    }
    throw new MathParseError('bad');
  }
  const value = exprFn();
  if (pos < tokens.length || !Number.isFinite(value)) return null;
  return { value, steps: [] };
}

function solvePercent(mathText: string, original: string, mode: SolveMode): LocalSolution | null {
  const m = /(\d+(?:\.\d+)?)\s*%\s*(?:از|of)\s*(\d+(?:\.\d+)?)/i.exec(normalizeMathText(original));
  if (!m) return null;
  const p = Number(m[1]);
  const total = Number(m[2]);
  const value = (p / 100) * total;
  const steps = [
    `درصد یعنی «از هر ۱۰۰». پس ${toFa(plainNum(p))}٪ از ${toFa(plainNum(total))} یعنی $\\dfrac{${texNum(p)}}{100} \\times ${texNum(total)}$.`,
    `حساب می‌کنیم: $\\dfrac{${texNum(p)} \\times ${texNum(total)}}{100} = ${texNum(value)}$`,
  ];
  return wrapSolution(
    {
      kind: 'percent',
      title: 'محاسبه درصد',
      conceptId: 'real-numbers',
      questionTex: `$${toFa(plainNum(p))}\\% \\text{ از } ${toFa(plainNum(total))}$$`,
      steps,
      answerTex: `${texNum(value)}`,
      check: `یعنی ${toFa(plainNum(value))} از ${toFa(plainNum(total))}. ✅`,
      tip: 'برای درصد، ابتدا درصد را به کسر با مخرج ۱۰۰ تبدیل کن و بعد در عدد ضرب کن؛ مثلاً ۱۵٪ از ۲۰۰ می‌شود $0.15 \\times 200 = 30$.',
    },
    mode
  );
}

/* ---------- inequality ---------- */

function solveInequality(mathText: string, original: string, mode: SolveMode): LocalSolution | null {
  const m = /^(.+?)(>=|<=|>|<)(.+)$/.exec(mathText.replace(/\s+/g, ''));
  if (!m) return null;
  let left: Poly;
  let right: Poly;
  try {
    left = parsePoly(m[1]);
    right = parsePoly(m[3]);
  } catch {
    return null;
  }
  if (polyDeg(left) > 1 || polyDeg(right) > 1) return null;
  const op = m[2];
  const diff = polySub(left, right);
  const a = diff.c[1] ?? 0;
  const b = diff.c[0] ?? 0;
  if (Math.abs(a) < 1e-12) return null;
  const bound = -b / a;
  let finalOp = op;
  const flip = a < 0;
  if (flip) finalOp = op === '>' ? '<' : op === '<' ? '>' : op === '>=' ? '<=' : '>=';
  const steps: string[] = [];
  steps.push(`ابتدا همه جمله‌ها را به یک طرف می‌آوریم: $${polyToTex(diff)} ${op} 0$`);
  steps.push(`جمله ثابت را طرف دیگر می‌بریم: $${texNum(a)}x ${op} ${texNum(-b)}$`);
  if (flip) {
    steps.push(`چون بر عدد منفی ($${texNum(a)}$) تقسیم می‌کنیم، جهت علامت نامعادله برعکس می‌شود: $x ${finalOp} ${texNum(bound)}$`);
  } else {
    steps.push(`دو طرف را بر $${texNum(a)}$ تقسیم می‌کنیم: $x ${finalOp} ${texNum(bound)}$`);
  }
  const interval =
    finalOp === '>'
      ? `(${texNum(bound)}, +\\infty)`
      : finalOp === '>='
        ? `[${texNum(bound)}, +\\infty)`
        : finalOp === '<'
          ? `(-\\infty, ${texNum(bound)})`
          : `(-\\infty, ${texNum(bound)}]`;
  return wrapSolution(
    {
      kind: 'inequality',
      title: 'نامعادله درجه اول',
      conceptId: 'inequalities',
      questionTex: `$${original}$$`,
      steps,
      answerTex: `x \\in ${interval}`,
      check: `روی محور اعداد، همه نقطه‌های ${finalOp.includes('=') ? 'از جمله خود نقطه' : 'بزرگ‌تر/کوچک‌تر از'} $${texNum(bound)}$ جواب‌اند؛ با یک عدد مثل $x = 0$ امتحان کن.`,
      tip: 'مهم‌ترین نکته نامعادله: اگر دو طرف را در عدد منفی ضرب یا بر عدد منفی تقسیم کنی، جهت علامت عوض می‌شود.',
    },
    mode
  );
}

/* ---------- system of linear equations ---------- */

function solveSystem(mathText: string, original: string, mode: SolveMode): LocalSolution | null {
  const chunks = mathText
    .split(/\s{2,}|\n/)
    .map((s) => s.trim())
    .filter((s) => s.includes('='));
  if (chunks.length !== 2) return null;
  const eqs: Array<{ a: number; b: number; c: number }> = [];
  for (const chunk of chunks) {
    const parts = chunk.split('=');
    if (parts.length !== 2) return null;
    try {
      const L = parseLin2(parts[0]);
      const R = parseLin2(parts[1]);
      const a = L.x - R.x;
      const b = L.y - R.y;
      const c = R.c - L.c;
      if (Math.abs(a) < 1e-12 && Math.abs(b) < 1e-12) return null;
      eqs.push({ a, b, c });
    } catch {
      return null;
    }
  }
  const [e1, e2] = eqs;
  const det = e1.a * e2.b - e2.a * e1.b;
  const steps: string[] = [];
  steps.push(`دستگاه دو معادله و دو مجهول داریم:\n\n$$\\begin{cases} ${texNum(e1.a)}x ${e1.b < 0 ? '-' : '+'} ${texNum(Math.abs(e1.b))}y = ${texNum(e1.c)} \\\\ ${texNum(e2.a)}x ${e2.b < 0 ? '-' : '+'} ${texNum(Math.abs(e2.b))}y = ${texNum(e2.c)} \\end{cases}$$`);
  if (Math.abs(det) < 1e-9) {
    const consistent = Math.abs(e1.a * e2.c - e2.a * e1.c) < 1e-9 && Math.abs(e1.b * e2.c - e2.b * e1.c) < 1e-9;
    steps.push('ضریب‌ها متناسب‌اند (دترمینان صفر است)؛ یعنی دو خط موازی یا منطبق هستند.');
    return wrapSolution(
      {
        kind: 'system',
        title: 'دستگاه معادله‌های خطی',
        conceptId: 'linear-systems',
        questionTex: `$${original}$$`,
        steps,
        answerTex: consistent ? '\\text{بی‌شمار جواب}' : '\\text{جواب ندارد}',
        tip: 'اگر نسبت ضرایب $x$ و $y$ برابر ولی نسبت عددها متفاوت باشد، خط‌ها موازی‌اند و دستگاه جواب ندارد؛ اگر هر سه نسبت برابر باشند، خط‌ها منطبق‌اند و بی‌شمار جواب داریم.',
      },
      mode
    );
  }
  // elimination on y: multiply eq1 by b2 and eq2 by b1, then subtract
  const nx = det;
  const nc = e1.c * e2.b - e2.c * e1.b;
  const x = nc / nx;
  const y = Math.abs(e1.b) > 1e-12 ? (e1.c - e1.a * x) / e1.b : (e2.c - e2.a * x) / e2.b;
  steps.push(`برای حذف $y$، دو معادله را در عددهای مناسب ضرب می‌کنیم تا ضریب $y$ در آن‌ها قرینه شود.`);
  steps.push(`با جمع دو معادله، $y$ حذف می‌شود و می‌ماند: $${texNum(nx)}x = ${texNum(nc)}$ ⟹ $x = ${texNum(x)}$`);
  steps.push(`مقدار $x$ را در یکی از معادله‌ها جای‌گذاری می‌کنیم: $${texNum(e1.a)}(${texNum(x)}) ${e1.b < 0 ? '-' : '+'} ${texNum(Math.abs(e1.b))}y = ${texNum(e1.c)}$ ⟹ $y = ${texNum(y)}$`);
  return wrapSolution(
    {
      kind: 'system',
      title: 'دستگاه معادله‌های خطی',
      conceptId: 'linear-systems',
      questionTex: `$${original}$$`,
      steps,
      answerTex: `x = ${texNum(x)} \\;,\\; y = ${texNum(y)}`,
      check: `جواب را در هر دو معادله امتحان می‌کنیم: $${texNum(e1.a)}(${texNum(x)}) + ${texNum(e1.b)}(${texNum(y)}) = ${texNum(e1.a * x + e1.b * y)}$ ✅ و $${texNum(e2.a)}(${texNum(x)}) + ${texNum(e2.b)}(${texNum(y)}) = ${texNum(e2.a * x + e2.b * y)}$ ✅`,
      tip: 'در دستگاه‌ها روش حذفی معمولاً سریع‌تر است: ضریب یک متغیر را قرینه کن، دو معادله را جمع کن و بعد جواب را جای‌گذاری کن.',
    },
    mode
  );
}

/* ---------- expansion / identities ---------- */

function solveExpansion(mathText: string, original: string, mode: SolveMode): LocalSolution | null {
  if (mathText.includes('=') || !/[a-zA-Z]/.test(mathText) || !mathText.includes('(')) return null;
  let p: Poly;
  try {
    p = parsePoly(mathText);
  } catch {
    return null;
  }
  if (polyDeg(p) > 3) return null;
  const steps: string[] = [];
  const sq = /^\(([^()]+)\)\^2$/.exec(mathText.replace(/\s+/g, ''));
  const prod = /^\(([^()]+)\)\*?\(([^()]+)\)$/.exec(mathText.replace(/\s+/g, ''));
  if (sq) {
    const inner = sq[1];
    const plus = /^(.+?)\+(.+)$/.exec(inner.replace(/^-/, ''));
    steps.push('این عبارت از نوع اتحاد مربع است: $(a \\pm b)^2 = a^2 \\pm 2ab + b^2$');
    if (plus) {
      const a = plus[1];
      const b = plus[2];
      steps.push(`در اینجا $a = ${a.replace(/\*/g, '')}$ و $b = ${b.replace(/\*/g, '')}$ است؛ جای‌گذاری می‌کنیم:`);
      steps.push(`$$(${a}${inner.startsWith('-') ? '-' : '+'}${b})^2 = (${a})^2 ${inner.startsWith('-') ? '-' : '+'} 2(${a})(${b}) + (${b})^2$$`);
    }
  } else if (prod) {
    steps.push('دو پرانتز را در هم ضرب می‌کنیم (هر جمله در هر جمله)؛ اگر یکی $(a-b)$ و دیگری $(a+b)$ باشد، از اتحاد مزدوج استفاده می‌کنیم: $(a-b)(a+b)=a^2-b^2$.');
  } else {
    steps.push('ابتدا پرانتزها را باز می‌کنیم و سپس جمله‌های مشابه را با هم جمع می‌کنیم.');
  }
  steps.push(`پس از بسط و ساده‌سازی، عبارت برابر است با: $${polyToTex(p)}$`);
  return wrapSolution(
    {
      kind: 'expansion',
      title: 'بسط عبارت جبری و اتحادها',
      conceptId: 'identities',
      questionTex: `$${original}$$`,
      steps,
      answerTex: polyToTex(p),
      tip: 'سه اتحاد اصلی را حفظ باش: $(a+b)^2 = a^2+2ab+b^2$، $(a-b)^2 = a^2-2ab+b^2$ و $a^2-b^2=(a-b)(a+b)$. با اتحادها خیلی سریع‌تر از ضرب کردن تک‌تک جمله‌ها به جواب می‌رسی.',
    },
    mode
  );
}

/* ---------- geometry & formulas ---------- */

function findNumbers(text: string): number[] {
  const found = text.match(/\d+(?:\.\d+)?/g) ?? [];
  return found.map(Number).filter((n) => Number.isFinite(n));
}

function extractNumberAfter(text: string, keywords: string[]): number | null {
  for (const key of keywords) {
    const re = new RegExp(`${key}\\s*(?:=|برابر|است|:)?\\s*(\\d+(?:\\.\\d+)?)`);
    const m = re.exec(text);
    if (m) return Number(m[1]);
  }
  return null;
}

function solveGeometry(raw: string, original: string, mode: SolveMode): LocalSolution | null {
  const t = normalizeMathText(raw);
  const nums = findNumbers(t);
  const has = (words: string[]) => words.some((w) => t.includes(w));
  const pi = Math.PI;

  if (has(['ب.م.م', 'ب م م', 'بزرگترین مقسوم']) && nums.length >= 2) {
    const [a, b] = nums;
    const g = gcdInt(a, b);
    return wrapSolution(
      {
        kind: 'gcd',
        title: 'بزرگ‌ترین مقسوم‌علیه مشترک',
        conceptId: 'real-numbers',
        questionTex: `ب.م.م عددهای ${toFa(a)} و ${toFa(b)}`,
        steps: [
          `عددها را به عامل‌های اول تجزیه می‌کنیم: $${a} = ${factorTex(a)}$ و $${b} = ${factorTex(b)}$`,
          `عامل‌های مشترک با کوچک‌ترین توان را ضرب می‌کنیم: ب.م.م $= ${g}$`,
        ],
        answerTex: `\\text{ب.م.م} = ${g}`,
        tip: 'برای ب.م.م عامل‌های مشترک با توان کمتر و برای ک.م.م همه عامل‌ها با توان بیشتر را ضرب کن.',
      },
      mode
    );
  }

  if (has(['ک.م.م', 'ک م م', 'کوچکترین مضرب']) && nums.length >= 2) {
    const [a, b] = nums;
    const g = gcdInt(a, b);
    const l = Math.abs(a * b) / g;
    return wrapSolution(
      {
        kind: 'lcm',
        title: 'کوچک‌ترین مضرب مشترک',
        conceptId: 'real-numbers',
        questionTex: `ک.م.م عددهای ${toFa(a)} و ${toFa(b)}`,
        steps: [
          `عددها را به عامل‌های اول تجزیه می‌کنیم: $${a} = ${factorTex(a)}$ و $${b} = ${factorTex(b)}$`,
          `همه عامل‌ها را با بزرگ‌ترین توان ضرب می‌کنیم: ک.م.م $= ${l}$ (یا از رابطه $\\text{ک.م.م} = \\dfrac{a \\times b}{\\text{ب.م.م}} = \\dfrac{${a} \\times ${b}}{${g}} = ${l}$)`,
        ],
        answerTex: `\\text{ک.م.م} = ${l}`,
        tip: 'رابطه مفید: $\\text{ب.م.م} \\times \\text{ک.م.م} = a \\times b$.',
      },
      mode
    );
  }

  if (has(['فیثاغورس']) || (has(['وتر']) && has(['ضلع', 'ساق']))) {
    if (nums.length >= 2) {
      const [a, b] = nums;
      if (has(['وتر'])) {
        const c = Math.sqrt(a * a + b * b);
        return wrapSolution(
          {
            kind: 'pythagoras',
            title: 'قضیه فیثاغورس',
            conceptId: 'similarity',
            questionTex: `در مثلث قائم‌الزاویه دو ضلع زاویه راست ${toFa(a)} و ${toFa(b)} هستند؛ وتر چند است؟`,
            steps: [
              'در مثلث قائم‌الزاویه، مربع وتر برابر مجموع مربع دو ضلع دیگر است: $a^2 + b^2 = c^2$',
              `جای‌گذاری می‌کنیم: $c^2 = ${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${a * a + b * b}$`,
              `پس $c = \\sqrt{${a * a + b * b}} = ${texNum(c)}$`,
            ],
            answerTex: `c = ${texNum(c)}`,
            tip: 'سه‌تایی‌های فیثاغورسی معروف مثل (۳،۴،۵) و (۵،۱۲،۱۳) و (۸،۱۵،۱۷) را حفظ باش تا در آزمون سریع‌تر حل کنی.',
          },
          mode
        );
      }
    }
  }

  if (has(['حجم', 'مخروط']) && has(['مخروط'])) {
    const r = extractNumberAfter(t, ['شعاع']) ?? nums[0];
    const h = extractNumberAfter(t, ['ارتفاع']) ?? nums[1];
    if (r && h) {
      const v = (pi * r * r * h) / 3;
      return wrapSolution(
        {
          kind: 'cone',
          title: 'حجم مخروط',
          conceptId: 'pyramid-cone',
          questionTex: `حجم مخروطی با شعاع ${toFa(r)} و ارتفاع ${toFa(h)}`,
          steps: [
            'فرمول حجم مخروط: $V = \\dfrac{1}{3}\\pi r^2 h$',
            `جای‌گذاری: $V = \\dfrac{1}{3} \\times \\pi \\times ${r}^2 \\times ${h} = \\dfrac{${r * r * h}}{3}\\pi$`,
            `پس $V \\approx ${v.toFixed(2)}$ (با $\\pi \\approx 3.14$)`,
          ],
          answerTex: `V = ${texNum((r * r * h) / 3)}\\pi \\approx ${v.toFixed(2)}`,
          tip: 'حجم مخروط و هرم یک‌سومِ حجم استوانه یا منشور با همان قاعده و ارتفاع است؛ ضریب $\\dfrac{1}{3}$ را فراموش نکن.',
        },
        mode
      );
    }
  }

  if (has(['هرم']) && has(['حجم'])) {
    const s = extractNumberAfter(t, ['مساحت قاعده', 'قاعده']) ?? nums[0];
    const h = extractNumberAfter(t, ['ارتفاع']) ?? nums[1];
    if (s && h) {
      const v = (s * h) / 3;
      return wrapSolution(
        {
          kind: 'pyramid',
          title: 'حجم هرم',
          conceptId: 'pyramid-cone',
          questionTex: `حجم هرمی با مساحت قاعده ${toFa(s)} و ارتفاع ${toFa(h)}`,
          steps: ['فرمول حجم هرم: $V = \\dfrac{1}{3} S_{base} \\times h$', `جای‌گذاری: $V = \\dfrac{1}{3} \\times ${s} \\times ${h} = ${texNum(v)}$`],
          answerTex: `V = ${texNum(v)}`,
          tip: 'حجم هرم برابر یک‌سوم مساحت قاعده ضرب در ارتفاع است.',
        },
        mode
      );
    }
  }

  if (has(['کره'])) {
    const r = extractNumberAfter(t, ['شعاع']) ?? nums[0];
    if (r) {
      if (has(['حجم'])) {
        const v = (4 / 3) * pi * r * r * r;
        return wrapSolution(
          {
            kind: 'sphere-volume',
            title: 'حجم کره',
            conceptId: 'sphere',
            questionTex: `حجم کره‌ای با شعاع ${toFa(r)}`,
            steps: [
              'فرمول حجم کره: $V = \\dfrac{4}{3}\\pi r^3$',
              `جای‌گذاری: $V = \\dfrac{4}{3} \\times \\pi \\times ${r}^3 = ${texNum((4 * r * r * r) / 3)}\\pi$`,
              `پس $V \\approx ${v.toFixed(2)}$`,
            ],
            answerTex: `V = ${texNum((4 * r * r * r) / 3)}\\pi \\approx ${v.toFixed(2)}`,
            tip: 'حجم کره $\\dfrac{4}{3}\\pi r^3$ و مساحت سطح آن $4\\pi r^2$ است؛ توان‌ها را جابه‌جا نکن.',
          },
          mode
        );
      }
      if (has(['مساحت'])) {
        const s = 4 * pi * r * r;
        return wrapSolution(
          {
            kind: 'sphere-area',
            title: 'مساحت سطح کره',
            conceptId: 'sphere',
            questionTex: `مساحت سطح کره‌ای با شعاع ${toFa(r)}`,
            steps: ['فرمول مساحت سطح کره: $S = 4\\pi r^2$', `جای‌گذاری: $S = 4 \\times \\pi \\times ${r}^2 = ${4 * r * r}\\pi \\approx ${s.toFixed(2)}$`],
            answerTex: `S = ${4 * r * r}\\pi \\approx ${s.toFixed(2)}`,
            tip: 'مساحت سطح کره $4\\pi r^2$ است (چهار برابر مساحت دایره بزرگ).',
          },
          mode
        );
      }
    }
  }

  if (has(['دایره']) && has(['مساحت', 'محیط'])) {
    const r = extractNumberAfter(t, ['شعاع', 'r']) ?? nums[0];
    if (r) {
      if (has(['محیط']) && !has(['مساحت'])) {
        const c = 2 * pi * r;
        return wrapSolution(
          {
            kind: 'circle-perimeter',
            title: 'محیط دایره',
            questionTex: `محیط دایره‌ای با شعاع ${toFa(r)}`,
            steps: ['فرمول محیط دایره: $C = 2\\pi r$', `جای‌گذاری: $C = 2 \\times \\pi \\times ${r} = ${2 * r}\\pi \\approx ${c.toFixed(2)}$`],
            answerTex: `C = ${2 * r}\\pi \\approx ${c.toFixed(2)}`,
            tip: 'محیط دایره $2\\pi r$ و مساحت آن $\\pi r^2$ است.',
          },
          mode
        );
      }
      if (has(['مساحت'])) {
        const s = pi * r * r;
        return wrapSolution(
          {
            kind: 'circle-area',
            title: 'مساحت دایره',
            questionTex: `مساحت دایره‌ای با شعاع ${toFa(r)}`,
            steps: ['فرمول مساحت دایره: $S = \\pi r^2$', `جای‌گذاری: $S = \\pi \\times ${r}^2 = ${r * r}\\pi \\approx ${s.toFixed(2)}$`],
            answerTex: `S = ${r * r}\\pi \\approx ${s.toFixed(2)}`,
            tip: 'در دایره، شعاع را با قطر اشتباه نگیر؛ اگر قطر داده شد اول آن را نصف کن.',
          },
          mode
        );
      }
    }
  }

  if (has(['مثلث']) && has(['مساحت'])) {
    const base = extractNumberAfter(t, ['قاعده']) ?? nums[0];
    const height = extractNumberAfter(t, ['ارتفاع']) ?? nums[1];
    if (base && height) {
      const s = (base * height) / 2;
      return wrapSolution(
        {
          kind: 'triangle-area',
          title: 'مساحت مثلث',
          conceptId: 'similarity',
          questionTex: `مساحت مثلثی با قاعده ${toFa(base)} و ارتفاع ${toFa(height)}`,
          steps: ['فرمول مساحت مثلث: $S = \\dfrac{1}{2} \\times base \\times height$', `جای‌گذاری: $S = \\dfrac{1}{2} \\times ${base} \\times ${height} = ${texNum(s)}$`],
          answerTex: `S = ${texNum(s)}`,
          tip: 'مساحت مثلث نصف مساحت مستطیل با همان قاعده و ارتفاع است.',
        },
        mode
      );
    }
  }

  return null;
}

function factorTex(n: number): string {
  let x = Math.round(Math.abs(n));
  if (x <= 1) return String(x);
  const parts: string[] = [];
  for (let p = 2; p * p <= x; p++) {
    let count = 0;
    while (x % p === 0) {
      x /= p;
      count++;
    }
    if (count) parts.push(count === 1 ? `${p}` : `${p}^{${count}}`);
  }
  if (x > 1) parts.push(`${x}`);
  return parts.join(' \\times ');
}

/* ---------- orchestrator ---------- */

export function extractMath(raw: string): string {
  const norm = normalizeMathText(raw).replace(/\n/g, '  ');
  // keep percent phrases before stripping Persian words
  const percentMatch = /(\d+(?:\.\d+)?)\s*%\s*(?:از|of)\s*(\d+(?:\.\d+)?)/i.exec(norm);
  if (percentMatch) return `${percentMatch[1]}% از ${percentMatch[2]}`;
  const stripped = stripPersianWords(norm)
    .replace(/\s+\.\s*/g, ' ')
    .replace(/\.\s*$/, '')
    .trim();
  return stripped;
}

export function solveLocally(raw: string, mode: SolveMode = 'full'): LocalSolution | null {
  const q = (raw || '').trim();
  if (!q) return null;
  try {
    const percent = solvePercent(q, q, mode);
    if (percent) return percent;

    const mathText = extractMath(q);
    if (!mathText) return null;

    const geometry = solveGeometry(q, q, mode);
    if (geometry) return geometry;

    const radicals = solveRadicals(mathText, mode, mathText);
    if (radicals) return radicals;

    if (/[><]/.test(mathText) && mathText.includes('=') === false) {
      const ineq = solveInequality(mathText, `$${mathText}$`, mode);
      if (ineq) return ineq;
    }
    if (/(>=|<=|>|<)/.test(mathText)) {
      const ineq = solveInequality(mathText, `$${mathText}$`, mode);
      if (ineq) return ineq;
    }

    const eqCount = (mathText.match(/=/g) ?? []).length;
    if (eqCount >= 1) {
      const system = eqCount >= 2 ? solveSystem(mathText, `$${mathText}$`, mode) : null;
      if (system) return system;
      if (eqCount === 1) {
        const [l, r] = mathText.split('=');
        if (!l || !r) return null;
        try {
          const left = parsePoly(l);
          const right = parsePoly(r);
          const sol = solvePolyEquation(left, right, mode, `$${mathText}$`);
          if (sol) return sol;
        } catch {
          // try system with two equations separated by spaces?
          return null;
        }
      }
      return null;
    }

    // no equation: expansion or arithmetic
    const expansion = solveExpansion(mathText, mathText, mode);
    if (expansion) return expansion;

    if (!/[a-zA-Z]/.test(mathText)) {
      const arith = evaluateArithmetic(mathText);
      if (arith && arith.value !== null) {
        const steps = [
          `عبارت عددی را با رعایت ترتیب عمل‌ها (اول پرانتز، بعد توان و رادیکال، بعد ضرب و تقسیم، بعد جمع و تفریق) حساب می‌کنیم:`,
          `$$${mathText.replace(/\*/g, '\\times ').replace(/\//g, '\\div ')} = ${texNum(arith.value)}$$`,
        ];
        return wrapSolution(
          {
            kind: 'arithmetic',
            title: 'محاسبه عبارت عددی',
            questionTex: `$$${mathText}$$`,
            steps,
            answerTex: `${texNum(arith.value)}`,
            tip: 'ترتیب عمل‌ها را همیشه یادت باشد: پرانتز ← توان و رادیکال ← ضرب و تقسیم (از چپ به راست) ← جمع و تفریق.',
          },
          mode
        );
      }
    }
    return null;
  } catch {
    return null;
  }
}
