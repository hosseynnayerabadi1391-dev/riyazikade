import { useEffect, useMemo, useRef, useState } from 'react';
import { awardXp, markToday, markVisited, recordGame, useAppState } from '../lib/store';
import { faNumber } from '../lib/grade';
import { Confetti } from '../components/Confetti';
import { PageHeader } from '../components/ui';
import { Icon } from '../components/Icon';

type GameTab = 'speed' | 'game24';

/* ============================ Speed Challenge ============================ */

interface SpeedQ {
  prompt: string;
  answer: number;
  choices: number[];
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeChoices(answer: number): number[] {
  const set = new Set<number>([answer]);
  const offsets = [1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, 9, 10, -10];
  let guard = 0;
  while (set.size < 4 && guard < 80) {
    guard++;
    const off = offsets[Math.floor(Math.random() * offsets.length)];
    const cand = answer + off;
    if (cand >= 0 && cand !== answer) set.add(cand);
  }
  while (set.size < 4) set.add(answer + set.size * 7);
  return shuffle(Array.from(set));
}

function genSpeedQuestion(level: number): SpeedQ {
  const lv = Math.min(5, level);
  const type = Math.floor(Math.random() * 8);
  let prompt = '';
  let answer = 0;
  if (type === 0) {
    const a = 12 + Math.floor(Math.random() * (20 + lv * 12));
    const b = 8 + Math.floor(Math.random() * (15 + lv * 10));
    prompt = `${faNumber(a)} + ${faNumber(b)}`;
    answer = a + b;
  } else if (type === 1) {
    const a = 30 + Math.floor(Math.random() * (30 + lv * 15));
    const b = 5 + Math.floor(Math.random() * (a - 5));
    prompt = `${faNumber(a)} − ${faNumber(b)}`;
    answer = a - b;
  } else if (type === 2) {
    const a = 3 + Math.floor(Math.random() * (7 + lv));
    const b = 3 + Math.floor(Math.random() * (6 + lv));
    prompt = `${faNumber(a)} × ${faNumber(b)}`;
    answer = a * b;
  } else if (type === 3) {
    const b = 2 + Math.floor(Math.random() * (5 + lv));
    const q = 2 + Math.floor(Math.random() * (8 + lv));
    prompt = `${faNumber(b * q)} ÷ ${faNumber(b)}`;
    answer = q;
  } else if (type === 4) {
    const a = 4 + Math.floor(Math.random() * (8 + lv * 2));
    prompt = `${faNumber(a)}²`;
    answer = a * a;
  } else if (type === 5) {
    const percents = [10, 20, 25, 50];
    const p = percents[Math.floor(Math.random() * percents.length)];
    const base = 20 * (2 + Math.floor(Math.random() * (8 + lv)));
    prompt = `${faNumber(p)}٪ از ${faNumber(base)}`;
    answer = (base * p) / 100;
  } else if (type === 6) {
    const a = 2 + Math.floor(Math.random() * (7 + lv));
    const x = 2 + Math.floor(Math.random() * (9 + lv * 2));
    prompt = `اگر ${faNumber(a)}x = ${faNumber(a * x)} باشد، x چند است؟`;
    answer = x;
  } else {
    const a = 4 + Math.floor(Math.random() * (10 + lv * 2));
    prompt = `√${faNumber(a * a)}`;
    answer = a;
  }
  return { prompt, answer, choices: makeChoices(answer) };
}

function SpeedGame() {
  const state = useAppState();
  const [phase, setPhase] = useState<'idle' | 'playing' | 'done'>('idle');
  const [timeLeft, setTimeLeft] = useState(60);
  const [q, setQ] = useState<SpeedQ | null>(null);
  const [hud, setHud] = useState({ correct: 0, wrong: 0, combo: 0, bestCombo: 0, score: 0 });
  const [picked, setPicked] = useState<number | null>(null);
  const [newRecord, setNewRecord] = useState(false);
  const hudRef = useRef(hud);
  hudRef.current = hud;
  const qIndex = useRef(0);
  const timeoutRef = useRef<number | null>(null);
  const best = state.gameBest?.speed ?? 0;

  useEffect(() => {
    markVisited('games');
    markToday('game');
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return undefined;
    const id = window.setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === 'playing' && timeLeft <= 0) {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      const h = hudRef.current;
      const prevBest = state.gameBest?.speed ?? 0;
      setNewRecord(h.correct > prevBest);
      recordGame('speed', h.correct);
      awardXp(Math.min(60, h.correct * 2 + h.bestCombo), 'چالش سرعت');
      setPhase('done');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase]);

  function start() {
    setTimeLeft(60);
    setHud({ correct: 0, wrong: 0, combo: 0, bestCombo: 0, score: 0 });
    qIndex.current = 0;
    setPicked(null);
    setNewRecord(false);
    setQ(genSpeedQuestion(0));
    setPhase('playing');
  }

  function answer(choice: number) {
    if (!q || picked !== null || phase !== 'playing') return;
    setPicked(choice);
    const ok = choice === q.answer;
    setHud((prev) => {
      const combo = ok ? prev.combo + 1 : 0;
      return {
        correct: prev.correct + (ok ? 1 : 0),
        wrong: prev.wrong + (ok ? 0 : 1),
        combo,
        bestCombo: Math.max(prev.bestCombo, combo),
        score: prev.score + (ok ? 10 + Math.min(20, combo * 2) : 0),
      };
    });
    timeoutRef.current = window.setTimeout(() => {
      if (timeLeft <= 0) return;
      qIndex.current += 1;
      setQ(genSpeedQuestion(Math.floor(qIndex.current / 3)));
      setPicked(null);
    }, ok ? 300 : 650);
  }

  const accuracy = hud.correct + hud.wrong > 0 ? Math.round((hud.correct / (hud.correct + hud.wrong)) * 100) : 0;
  const timePct = (timeLeft / 60) * 100;

  return (
    <div className="speed-game">
      {phase === 'idle' && (
        <section className="panel game-intro">
          <div className="game-intro-art">
            <Icon name="bolt" size={42} />
          </div>
          <h2>چالش سرعت ریاضی</h2>
          <p>در ۶۰ ثانیه بیشترین تعداد پاسخ درست را بزن! هرچه زنجیره پاسخ‌های درستت طولانی‌تر شود، امتیاز بیشتری می‌گیری.</p>
          <div className="game-intro-stats">
            <div>
              <b>{faNumber(best)}</b>
              <span>بهترین رکورد تو</span>
            </div>
            <div>
              <b>۶۰</b>
              <span>ثانیه زمان</span>
            </div>
            <div>
              <b>∞</b>
              <span>سؤال</span>
            </div>
          </div>
          <button className="btn btn-primary btn-lg" onClick={start}>
            <Icon name="play" size={18} /> شروع چالش
          </button>
        </section>
      )}

      {phase === 'playing' && q && (
        <section className="panel speed-stage">
          <div className="speed-hud">
            <div className="speed-hud-item">
              <small>امتیاز</small>
              <b>{faNumber(hud.score)}</b>
            </div>
            <div className="speed-hud-item">
              <small>زنجیره</small>
              <b className={hud.combo >= 3 ? 'hot' : ''}>×{faNumber(hud.combo)}</b>
            </div>
            <div className="speed-hud-item">
              <small>درست</small>
              <b>{faNumber(hud.correct)}</b>
            </div>
            <div className="speed-timer">
              <b>{faNumber(timeLeft)}</b>
              <span>ثانیه</span>
            </div>
          </div>
          <div className="speed-timer-track">
            <div className={`speed-timer-fill${timeLeft <= 10 ? ' danger' : ''}`} style={{ width: `${timePct}%` }} />
          </div>
          <div className="speed-question" key={q.prompt}>
            {q.prompt}
          </div>
          <div className="speed-choices">
            {q.choices.map((c) => {
              let cls = 'speed-choice';
              if (picked !== null) {
                if (c === q.answer) cls += ' correct';
                else if (c === picked) cls += ' wrong';
              }
              return (
                <button key={c} className={cls} onClick={() => answer(c)} disabled={picked !== null}>
                  {faNumber(c)}
                </button>
              );
            })}
          </div>
          <div className="speed-feedback">
            {picked !== null ? (picked === q.answer ? 'آفرین! درست بود ⚡' : `پاسخ درست: ${faNumber(q.answer)}`).toString() : ' '}
          </div>
        </section>
      )}

      {phase === 'done' && (
        <>
          <Confetti trigger={newRecord || hud.correct >= 10} />
          <section className="panel result-card game-result">
            <div className="game-result-badge">
              <Icon name={newRecord ? 'trophy' : 'bolt'} size={34} />
            </div>
            <h1>{newRecord ? 'رکورد جدید زدی! 🎉' : 'پایان چالش سرعت'}</h1>
            <p className="quiz-result-sub">{faNumber(hud.correct)} پاسخ درست در ۶۰ ثانیه</p>
            <div className="game-result-grid">
              <div>
                <b>{faNumber(hud.score)}</b>
                <span>امتیاز</span>
              </div>
              <div>
                <b>{faNumber(hud.correct)}</b>
                <span>پاسخ درست</span>
              </div>
              <div>
                <b>{faNumber(accuracy)}٪</b>
                <span>دقت</span>
              </div>
              <div>
                <b>×{faNumber(hud.bestCombo)}</b>
                <span>بهترین زنجیره</span>
              </div>
            </div>
            <div className="quiz-result-actions">
              <button className="btn btn-primary" onClick={start}>
                <Icon name="refresh" size={16} /> دوباره بازی کن
              </button>
              <button className="btn btn-ghost" onClick={() => setPhase('idle')}>
                بازگشت
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

/* ============================ 24 Game ============================ */

interface Frac {
  n: number;
  d: number;
}

interface Item {
  v: Frac;
  e: string;
}

function solve24(nums: number[]): string | null {
  const items: Item[] = nums.map((n) => ({ v: { n, d: 1 }, e: String(n) }));
  function rec(list: Item[]): string | null {
    if (list.length === 1) {
      const { n, d } = list[0].v;
      return d !== 0 && n === 24 * d ? list[0].e : null;
    }
    for (let i = 0; i < list.length; i++) {
      for (let j = 0; j < list.length; j++) {
        if (i === j) continue;
        const a = list[i];
        const b = list[j];
        const rest = list.filter((_, k) => k !== i && k !== j);
        const cands: Item[] = [];
        cands.push({ v: { n: a.v.n * b.v.d + b.v.n * a.v.d, d: a.v.d * b.v.d }, e: `(${a.e} + ${b.e})` });
        cands.push({ v: { n: a.v.n * b.v.d - b.v.n * a.v.d, d: a.v.d * b.v.d }, e: `(${a.e} - ${b.e})` });
        if (i < j) cands.push({ v: { n: a.v.n * b.v.n, d: a.v.d * b.v.d }, e: `(${a.e} × ${b.e})` });
        if (b.v.n !== 0) cands.push({ v: { n: a.v.n * b.v.d, d: a.v.d * b.v.n }, e: `(${a.e} ÷ ${b.e})` });
        for (const c of cands) {
          const found = rec([...rest, c]);
          if (found) return found;
        }
      }
    }
    return null;
  }
  return rec(items);
}

function makePuzzle(): { nums: number[]; solution: string } {
  for (let attempt = 0; attempt < 120; attempt++) {
    const nums = Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 13));
    const sol = solve24(nums);
    if (sol) return { nums, solution: sol };
  }
  return { nums: [4, 6, 2, 3], solution: '((4 × 6) × (3 - 2))' };
}

function normalizeExpr(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[×✕xX*]/g, '*')
    .replace(/[÷/]/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
    .replace(/\s+/g, '');
}

interface EvalResult {
  ok: boolean;
  value?: number;
  numbers?: number[];
  error?: string;
}

function evalExpression(raw: string): EvalResult {
  const s = normalizeExpr(raw);
  if (!s) return { ok: false, error: 'یک عبارت بنویس.' };
  if (!/^[0-9+\-*/().]+$/.test(s)) return { ok: false, error: 'فقط از عددها و عملگرهای + − × ÷ و پرانتز استفاده کن.' };
  const tokens: string[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/[0-9.]/.test(ch)) {
      let num = '';
      while (i < s.length && /[0-9.]/.test(s[i])) num += s[i++];
      if (!/^\d+(\.\d+)?$/.test(num)) return { ok: false, error: 'عدد نامعتبر در عبارت هست.' };
      tokens.push(num);
    } else {
      tokens.push(ch);
      i++;
    }
  }
  const numbers: number[] = [];
  let pos = 0;
  let failed = false;
  function parseExpr(): number {
    let val = parseTerm();
    while (tokens[pos] === '+' || tokens[pos] === '-') {
      const op = tokens[pos++];
      const rhs = parseTerm();
      val = op === '+' ? val + rhs : val - rhs;
    }
    return val;
  }
  function parseTerm(): number {
    let val = parseFactor();
    while (tokens[pos] === '*' || tokens[pos] === '/') {
      const op = tokens[pos++];
      const rhs = parseFactor();
      if (op === '/') {
        if (Math.abs(rhs) < 1e-12) {
          failed = true;
          return 0;
        }
        val = val / rhs;
      } else {
        val = val * rhs;
      }
    }
    return val;
  }
  function parseFactor(): number {
    const tok = tokens[pos];
    if (tok === '-') {
      pos++;
      return -parseFactor();
    }
    if (tok === '(') {
      pos++;
      const v = parseExpr();
      if (tokens[pos] !== ')') {
        failed = true;
        return 0;
      }
      pos++;
      return v;
    }
    if (tok !== undefined && /^\d/.test(tok)) {
      pos++;
      const n = Number(tok);
      numbers.push(n);
      return n;
    }
    failed = true;
    return 0;
  }
  const value = parseExpr();
  if (failed || pos !== tokens.length) return { ok: false, error: 'عبارت کامل نیست؛ پرانتزها و عملگرها را بررسی کن.' };
  return { ok: true, value, numbers };
}

function sameNumbers(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort((x, y) => x - y);
  const sb = [...b].sort((x, y) => x - y);
  return sa.every((v, idx) => Math.abs(v - sb[idx]) < 1e-9);
}

function prettyExpr(e: string): string {
  let s = e;
  while (s.startsWith('(') && s.endsWith(')')) {
    let depth = 0;
    let wraps = true;
    for (let i = 0; i < s.length - 1; i++) {
      if (s[i] === '(') depth++;
      else if (s[i] === ')') depth--;
      if (depth === 0) {
        wraps = false;
        break;
      }
    }
    if (!wraps) break;
    s = s.slice(1, -1);
  }
  return s;
}

function Game24() {
  const state = useAppState();
  const [puzzle, setPuzzle] = useState(() => makePuzzle());
  const [expr, setExpr] = useState('');
  const [status, setStatus] = useState<'idle' | 'solved' | 'revealed'>('idle');
  const [msg, setMsg] = useState('');
  const [streak, setStreak] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const best = state.gameBest?.game24 ?? 0;

  useEffect(() => {
    markVisited('games');
    markToday('game');
  }, []);

  const exprNumbers = useMemo(() => evalExpression(expr).numbers ?? [], [expr]);

  function append(token: string) {
    if (status === 'solved') return;
    setExpr((prev) => prev + token);
    setMsg('');
    inputRef.current?.focus();
  }

  function check() {
    if (status === 'solved') return;
    const res = evalExpression(expr);
    if (!res.ok) {
      setMsg(res.error ?? 'عبارت نامعتبر است.');
      return;
    }
    if (!sameNumbers(res.numbers ?? [], puzzle.nums)) {
      setMsg('باید از هر چهار عدد داده‌شده دقیقاً یک بار استفاده کنی.');
      return;
    }
    if (Math.abs((res.value ?? 0) - 24) > 1e-6) {
      setMsg(`حاصل عبارتت ${faNumber(Math.round((res.value ?? 0) * 1000) / 1000)} شد؛ باید دقیقاً ۲۴ شود.`);
      return;
    }
    setStatus('solved');
    setMsg('آفرین! به ۲۴ رسیدی 🎉');
    const nextSolved = solvedCount + 1;
    setSolvedCount(nextSolved);
    setStreak((s) => s + 1);
    recordGame('game24', nextSolved);
    awardXp(15 + Math.min(20, streak * 3), 'معمای ۲۴');
  }

  function newPuzzle() {
    setPuzzle(makePuzzle());
    setExpr('');
    setStatus('idle');
    setMsg('');
    setStreak(0);
    inputRef.current?.focus();
  }

  function reveal() {
    setStatus('revealed');
    setStreak(0);
    setMsg(`یکی از راه‌حل‌ها: ${prettyExpr(puzzle.solution)} = ۲۴`);
  }

  const keypad: Array<{ label: string; token: string }> = [
    ...puzzle.nums.map((n) => ({ label: faNumber(n), token: String(n) })),
    { label: '+', token: '+' },
    { label: '−', token: '-' },
    { label: '×', token: '*' },
    { label: '÷', token: '/' },
    { label: '(', token: '(' },
    { label: ')', token: ')' },
  ];

  return (
    <div className="game24">
      {status === 'solved' && <Confetti />}
      <section className="panel game24-panel">
        <div className="game24-head">
          <div>
            <h2>معمای ۲۴</h2>
            <p>با هر چهار عدد، دقیقاً یک بار، و عملگرهای + − × ÷ به عدد ۲۴ برس!</p>
          </div>
          <div className="game24-stats">
            <span className="pill">
              <Icon name="flame" size={13} /> زنجیره: {faNumber(streak)}
            </span>
            <span className="pill">
              <Icon name="trophy" size={13} /> بهترین تو: {faNumber(best)}
            </span>
          </div>
        </div>

        <div className="game24-cards">
          {puzzle.nums.map((n, i) => (
            <button
              key={i}
              className="game24-card"
              onClick={() => append(String(n))}
              style={{ ['--i' as string]: i }}
              title="برای افزودن به عبارت کلیک کن"
            >
              {faNumber(n)}
            </button>
          ))}
        </div>

        <div className="game24-input-row">
          <input
            ref={inputRef}
            dir="ltr"
            className="game24-input"
            value={expr}
            placeholder="مثلاً (3+3)×(6−2)"
            onChange={(e) => {
              setExpr(e.target.value);
              setMsg('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') check();
            }}
            disabled={status === 'solved'}
          />
          <button className="btn btn-ghost" onClick={() => setExpr('')} title="پاک کردن عبارت">
            <Icon name="close" size={16} />
          </button>
          <button className="btn btn-primary" onClick={check} disabled={status === 'solved'}>
            <Icon name="check" size={16} /> بررسی
          </button>
        </div>

        <div className="game24-keypad">
          {keypad.map((k) => (
            <button key={k.label} className="keypad-btn" onClick={() => append(k.token)} disabled={status === 'solved'}>
              {k.label}
            </button>
          ))}
          <button className="keypad-btn wide" onClick={() => setExpr((p) => p.slice(0, -1))} disabled={status === 'solved'}>
            ⌫
          </button>
        </div>

        <div className="game24-used">
          {puzzle.nums.map((n, i) => (
            <span key={i} className={`used-chip${exprNumbers.filter((x) => x === n).length >= 1 ? ' used' : ''}`}>
              {faNumber(n)}
            </span>
          ))}
          <small>عددهای به‌کاررفته</small>
        </div>

        {msg && <div className={`game24-msg${status === 'solved' ? ' ok' : ''}`}>{msg}</div>}

        <div className="game24-actions">
          <button className="btn btn-ghost" onClick={newPuzzle}>
            <Icon name="refresh" size={16} /> عددهای جدید
          </button>
          <button className="btn btn-ghost" onClick={reveal} disabled={status === 'solved'}>
            <Icon name="bulb" size={16} /> دیدن یک راه‌حل
          </button>
        </div>
      </section>
    </div>
  );
}

/* ============================ Page ============================ */

export default function GamesPage() {
  const [tab, setTab] = useState<GameTab>('speed');
  return (
    <div className="page games-page">
      <PageHeader
        title="باشگاه بازی‌های ریاضی"
        subtitle="با بازی‌های سریع و هیجانی، ذهن ریاضی‌ات را گرم نگه دار: **چالش سرعت** و **معمای ۲۴**. رکورد بزن، زنجیره بساز و امتیاز بگیر!"
        icon={<Icon name="gamepad" size={26} />}
        color="#f59e0b"
      />

      <div className="game-tabs">
        <button className={`game-tab${tab === 'speed' ? ' active' : ''}`} onClick={() => setTab('speed')}>
          <span className="game-tab-icon">
            <Icon name="bolt" size={20} />
          </span>
          <span>
            <b>چالش سرعت</b>
            <small>۶۰ ثانیه، بیشترین پاسخ درست</small>
          </span>
        </button>
        <button className={`game-tab${tab === 'game24' ? ' active' : ''}`} onClick={() => setTab('game24')}>
          <span className="game-tab-icon">
            <Icon name="target" size={20} />
          </span>
          <span>
            <b>معمای ۲۴</b>
            <small>با چهار عدد به ۲۴ برس</small>
          </span>
        </button>
      </div>

      {tab === 'speed' ? <SpeedGame /> : <Game24 />}
    </div>
  );
}
