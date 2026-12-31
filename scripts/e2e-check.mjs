import puppeteer from 'puppeteer-core';

const CHROME =
  process.env.CHROME_PATH ||
  (process.platform === 'win32'
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
    : process.platform === 'darwin'
      ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
      : '/usr/bin/google-chrome');
const BASE = 'http://127.0.0.1:4173/';
const routes = [
  '',
  'concept/line-equation',
  'concept/sets-probability',
  'concept/exponents',
  'concept/reasoning-proof',
  'lab/solids',
  'lab/line',
  'lab/system',
  'lab/sets',
  'lab/absolute',
  'lab/similarity',
  'lab/algebra',
  'lab/roots',
  'lab/inequality',
  'lab/probability',
  'practice/line-equation',
  'exam',
  'labs',
  'ai',
  'solver',
  'quizgen',
  'art',
  'board',
  'games',
  'explore',
  'galaxy',
  'functions',
  'profile',
  'project',
  'chapter/6',
  'roadmap',
  'daily',
  'formulas',
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'],
});

const page = await browser.newPage();
const consoleErrors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', (err) => consoleErrors.push('PAGEERROR: ' + err.message));

async function clickByText(text) {
  return page.evaluate((t) => {
    const els = Array.from(document.querySelectorAll('button, a'));
    const el = els.find((e) => (e.textContent || '').trim().includes(t) && !e.disabled);
    if (el) {
      el.click();
      return true;
    }
    return false;
  }, text);
}

async function setNativeValue(selector, value) {
  return page.evaluate(
    (sel, val) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const proto = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    },
    selector,
    value
  );
}

async function waitFor(fn, timeout = 45000, interval = 600) {
  const start = Date.now();
  for (;;) {
    const val = await page.evaluate(fn);
    if (val) return val;
    if (Date.now() - start > timeout) return null;
    await sleep(interval);
  }
}

// ---------- onboarding (fresh profile) ----------
await page.setViewport({ width: 1280, height: 900 });
await page.goto(BASE + '#/', { waitUntil: 'domcontentloaded' });
await sleep(900);
const hadOnboarding = await page.evaluate(() => Boolean(document.querySelector('.onboarding-card')));
if (hadOnboarding) {
  await setNativeValue('#ob-name', 'حسین');
  await sleep(150);
  await clickByText('بزن بریم');
  await sleep(500);
}
const onboardingClosed = await page.evaluate(() => !document.querySelector('.onboarding-card'));
console.log('ONBOARDING:', JSON.stringify({ shown: hadOnboarding, closed: onboardingClosed }));

// ---------- overflow audits ----------
async function auditViewport(width, height) {
  await page.setViewport({ width, height });
  const results = [];
  for (const route of routes) {
    await page.goto(BASE + '#/' + route, { waitUntil: 'domcontentloaded' });
    await sleep(650);
    const info = await page.evaluate(() => {
      const vw = window.innerWidth;
      const sw = document.documentElement.scrollWidth;
      const offenders = [];
      if (sw > vw + 1) {
        const all = Array.from(document.querySelectorAll('body *'));
        for (const el of all) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && (r.right > vw + 1 || r.left < -1)) {
            const style = getComputedStyle(el);
            if (style.position === 'fixed') continue;
            offenders.push({
              tag: el.tagName.toLowerCase(),
              cls: (el.className && typeof el.className === 'string' ? el.className : '').slice(0, 60),
              left: Math.round(r.left),
              right: Math.round(r.right),
              w: Math.round(r.width),
              text: (el.textContent || '').trim().slice(0, 35),
            });
          }
        }
      }
      return { vw, sw, offenders: offenders.slice(0, 6) };
    });
    if (info.sw > info.vw + 1) results.push({ route, ...info });
  }
  return results;
}

const overflow390 = await auditViewport(390, 844);
console.log('OVERFLOW@390:', JSON.stringify(overflow390, null, 1));
const overflow768 = await auditViewport(768, 1024);
console.log('OVERFLOW@768:', JSON.stringify(overflow768.slice(0, 3), null, 1));

await page.setViewport({ width: 1280, height: 900 });

// ---------- command palette ----------
await page.goto(BASE + '#/', { waitUntil: 'domcontentloaded' });
await sleep(700);
await page.keyboard.down('Control');
await page.keyboard.press('KeyK');
await page.keyboard.up('Control');
await sleep(350);
const paletteOpen = await page.evaluate(() => Boolean(document.querySelector('.palette')));
await page.keyboard.type('بازی');
await sleep(350);
const paletteFirst = await page.evaluate(() => document.querySelector('.palette-item')?.textContent?.trim().slice(0, 40));
await page.keyboard.press('Enter');
await sleep(500);
const paletteNav = await page.evaluate(() => location.hash);
console.log('PALETTE:', JSON.stringify({ paletteOpen, paletteFirst, paletteNav }));

// ---------- mood switch ----------
await page.goto(BASE + '#/', { waitUntil: 'domcontentloaded' });
await sleep(600);
await page.evaluate(() => document.querySelector('.mood-btn')?.click());
await sleep(250);
const moodPicked = await page.evaluate(() => {
  const btn = Array.from(document.querySelectorAll('.mood-popover .mood-option')).find((b) => b.textContent.includes('فیروزه‌ای'));
  if (btn) btn.click();
  return Boolean(btn);
});
await sleep(300);
const moodValue = await page.evaluate(() => document.documentElement.dataset.mood);
await page.evaluate(() => {
  const btn = document.querySelector('.mood-btn');
  btn?.click();
});
await sleep(200);
await page.evaluate(() => {
  const btn = Array.from(document.querySelectorAll('.mood-popover .mood-option')).find((b) => b.textContent.includes('آبی کلاسیک'));
  if (btn) btn.click();
});
console.log('MOOD:', JSON.stringify({ moodPicked, moodValue }));

// ---------- practice flow ----------
await page.goto(BASE + '#/practice/line-equation', { waitUntil: 'domcontentloaded' });
await sleep(800);
const before = await page.evaluate(() => localStorage.getItem('mathkade:v1'));
for (let i = 0; i < 5; i++) {
  await sleep(350);
  const kind = await page.evaluate(() => {
    const choice = document.querySelector('.choices .choice:not(.locked)');
    if (choice) {
      choice.click();
      return 'choice';
    }
    const input = document.querySelector('#answer-input');
    if (input) {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(input, '2');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return 'number';
    }
    return 'none';
  });
  await sleep(250);
  const submitted = await clickByText('ثبت پاسخ');
  await sleep(350);
  const fb = await page.evaluate(() => {
    const el = document.querySelector('.feedback');
    return el ? el.textContent.slice(0, 40) : null;
  });
  const advanced = await clickByText(i === 4 ? 'دیدن نتیجه' : 'سؤال بعدی');
  await sleep(400);
  console.log(`practice step ${i + 1}: kind=${kind} submitted=${submitted} feedback=${fb} advanced=${advanced}`);
}
const after = await page.evaluate(() => localStorage.getItem('mathkade:v1'));
const resultVisible = await page.evaluate(() => Boolean(document.querySelector('.result-card')) && document.body.textContent.includes('در تمرین'));
console.log('PRACTICE RESULT CARD:', resultVisible, '| state changed:', before !== after);

// ---------- exam flow ----------
await page.goto(BASE + '#/exam', { waitUntil: 'domcontentloaded' });
await sleep(700);
await clickByText('۵ سؤال');
await sleep(200);
await clickByText('شروع آزمون');
await sleep(700);
const examRunning = await page.evaluate(() => document.body.textContent.includes('آزمون در جریان'));
console.log('EXAM RUNNING:', examRunning);
for (let i = 0; i < 5; i++) {
  await sleep(250);
  await page.evaluate(() => {
    const choice = document.querySelector('.choices .choice');
    if (choice) choice.click();
  });
  await sleep(150);
  await clickByText(i === 4 ? 'پایان و دیدن کارنامه' : 'سؤال بعدی');
  await sleep(400);
}
const examResult = await page.evaluate(() => ({
  card: Boolean(document.querySelector('.result-card')),
  title: document.querySelector('.result-card h1')?.textContent,
  reviewCount: document.querySelectorAll('.review-item').length,
  bodyHasScore: document.body.textContent.includes('کارنامه آزمون'),
}));
console.log('EXAM RESULT:', JSON.stringify(examResult));

// ---------- AI chat (real free AI with offline fallback) ----------
await page.goto(BASE + '#/ai', { waitUntil: 'domcontentloaded' });
await sleep(800);
const chatBefore = await page.evaluate(() => document.querySelectorAll('.chat-msg').length);
await clickByText('قدر مطلق را ساده توضیح بده');
const chatDone = await waitFor(
  () => {
    const bubbles = document.querySelectorAll('.chat-msg.tutor .chat-bubble');
    const streaming = document.querySelector('.chat-bubble.streaming');
    return !streaming && bubbles.length >= 2 ? true : false;
  },
  50000
);
const chatAfter = await page.evaluate(() => {
  const bubbles = Array.from(document.querySelectorAll('.chat-msg.tutor .chat-bubble'));
  const last = bubbles[bubbles.length - 1];
  return {
    count: document.querySelectorAll('.chat-msg').length,
    links: document.querySelectorAll('.chat-link').length,
    hasKatex: Boolean(last?.querySelector('.katex')),
    provider: last?.querySelector('.chat-provider')?.textContent,
    lastText: (last?.textContent || '').slice(0, 100),
  };
});
console.log('AI CHAT:', JSON.stringify({ chatBefore, chatDone: Boolean(chatDone), ...chatAfter }));

// ---------- solver ----------
await page.goto(BASE + '#/solver', { waitUntil: 'domcontentloaded' });
await sleep(700);
await setNativeValue('#solver-question', 'معادله ۲x + ۳ = ۱۱ را حل کن.');
await sleep(200);
await clickByText('حل کن');
const solverDone = await waitFor(
  () => {
    const body = document.querySelector('.solver-answer-body .md');
    return body && body.textContent.trim().length > 60 && !document.querySelector('.solver-loading') && !document.querySelector('.solver-answer-panel .typing-caret');
  },
  50000
);
const solverState = await page.evaluate(() => {
  const body = document.querySelector('.solver-answer-body .md');
  return {
    hasAnswer: Boolean(body && body.textContent.trim().length > 40),
    hasKatex: Boolean(body?.querySelector('.katex')),
    badge: document.querySelector('.solver-answer-head .local-badge')?.textContent?.trim() || null,
    excerpt: (body?.textContent || '').slice(0, 90),
    error: document.querySelector('.solver-answer-panel .chat-error')?.textContent?.slice(0, 80) || null,
  };
});
console.log('SOLVER:', JSON.stringify({ done: Boolean(solverDone), ...solverState }));

// ---------- quiz generator (AI with bank fallback) ----------
await page.goto(BASE + '#/quizgen', { waitUntil: 'domcontentloaded' });
await sleep(700);
await clickByText('ساخت آزمون با هوش مصنوعی');
const quizReady = await waitFor(() => Boolean(document.querySelector('.quiz-card .quiz-question')), 50000);
let quizSteps = 0;
if (quizReady) {
  for (let i = 0; i < 8; i++) {
    const hasQ = await page.evaluate(() => Boolean(document.querySelector('.quiz-choices .choice:not(:disabled)')));
    if (!hasQ) break;
    await page.evaluate(() => document.querySelector('.quiz-choices .choice')?.click());
    await sleep(300);
    await clickByText('سؤال بعدی');
    await sleep(350);
    const done = await page.evaluate(() => Boolean(document.querySelector('.quiz-result')));
    quizSteps++;
    if (done) break;
    const nextIsResult = await page.evaluate(() => Boolean(document.querySelector('.quiz-card')) && document.body.textContent.includes('دیدن کارنامه'));
    if (nextIsResult) {
      await clickByText('دیدن کارنامه');
      await sleep(400);
      quizSteps++;
      break;
    }
  }
}
const quizState = await page.evaluate(() => ({
  source: document.querySelector('.ai-badge')?.textContent?.trim() || null,
  result: Boolean(document.querySelector('.quiz-result')),
  title: document.querySelector('.quiz-result h1')?.textContent || null,
}));
console.log('QUIZGEN:', JSON.stringify({ ready: Boolean(quizReady), quizSteps, ...quizState }));

// ---------- board drawing ----------
await page.goto(BASE + '#/board', { waitUntil: 'domcontentloaded' });
await sleep(700);
const box = await page.evaluate(() => {
  const r = document.querySelector('.board-canvas')?.getBoundingClientRect();
  return r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null;
});
if (box) {
  await page.mouse.move(box.x + box.w * 0.3, box.y + box.h * 0.4);
  await page.mouse.down();
  await page.mouse.move(box.x + box.w * 0.5, box.y + box.h * 0.6, { steps: 8 });
  await page.mouse.up();
  await sleep(300);
}
const boardState = await page.evaluate(() => ({
  hintGone: !document.querySelector('.board-hint'),
  askEnabled: !document.querySelector('.board-ai-panel .btn-primary')?.disabled,
}));
console.log('BOARD:', JSON.stringify({ hasCanvas: Boolean(box), ...boardState }));

// ---------- games ----------
await page.goto(BASE + '#/games', { waitUntil: 'domcontentloaded' });
await sleep(700);
await clickByText('شروع چالش');
await sleep(700);
const speedQ = await page.evaluate(() => document.querySelector('.speed-question')?.textContent || null);
await page.evaluate(() => document.querySelector('.speed-choice')?.click());
await sleep(700);
const speedState = await page.evaluate(() => ({
  question: document.querySelector('.speed-question')?.textContent || null,
  hud: document.querySelector('.speed-hud')?.textContent?.slice(0, 40),
}));
await clickByText('معمای ۲۴');
await sleep(600);
await page.evaluate(() => document.querySelector('.keypad-btn')?.click());
await sleep(250);
const game24State = await page.evaluate(() => ({
  cards: document.querySelectorAll('.game24-card').length,
  inputValue: document.querySelector('.game24-input')?.value || '',
  keypad: document.querySelectorAll('.keypad-btn').length,
}));
console.log('GAMES:', JSON.stringify({ speedQ, speedState, game24State }));

// ---------- explore geometry ----------
await page.goto(BASE + '#/explore', { waitUntil: 'domcontentloaded' });
await sleep(700);
const beforeArea = await page.evaluate(() => document.querySelector('.explore-stats-grid b')?.textContent);
await clickByText('قائم‌الزاویه');
await sleep(500);
const exploreState = await page.evaluate(() => ({
  types: Array.from(document.querySelectorAll('.type-badge')).map((e) => e.textContent),
  pyth: document.querySelector('.pyth-result')?.textContent?.slice(0, 60),
  area: document.querySelector('.explore-stats-grid b')?.textContent,
}));
console.log('EXPLORE:', JSON.stringify({ beforeArea, ...exploreState }));

// ---------- galaxy ----------
await page.goto(BASE + '#/galaxy', { waitUntil: 'domcontentloaded' });
await sleep(800);
const galaxyNodes = await page.evaluate(() => document.querySelectorAll('.galaxy-node').length);
const galaxyHover = await page.evaluate(() => {
  const node = document.querySelector('.galaxy-node');
  if (!node) return null;
  node.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
  return true;
});
await sleep(350);
const galaxyCard = await page.evaluate(() => document.querySelector('.galaxy-card h3')?.textContent || null);
await page.evaluate(() => document.querySelector('.galaxy-node')?.dispatchEvent(new MouseEvent('click', { bubbles: true })));
await sleep(600);
const galaxyNav = await page.evaluate(() => location.hash);
console.log('GALAXY:', JSON.stringify({ galaxyNodes, galaxyHover, galaxyCard, galaxyNav }));

// ---------- concept tabs ----------
await page.goto(BASE + '#/concept/line-equation', { waitUntil: 'domcontentloaded' });
await sleep(700);
await clickByText('آزمایشگاه تعاملی');
await sleep(600);
const labTab = await page.evaluate(() => ({
  svg: Boolean(document.querySelector('.lab-svg')),
  slider: document.querySelectorAll('.lab input[type=range]').length,
  tabs: document.querySelectorAll('.tab').length,
}));
console.log('CONCEPT LAB TAB:', JSON.stringify(labTab));

// ---------- function explorer ----------
await page.goto(BASE + '#/functions', { waitUntil: 'domcontentloaded' });
await sleep(900);
const fnBefore = await page.evaluate(() => document.querySelector('.fn-readout b')?.textContent || null);
await page.evaluate(() => {
  const el = document.querySelector('#fn-param-a');
  if (el) {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(el, '-2');
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
});
await sleep(500);
const fnState = await page.evaluate(() => ({
  canvas: Boolean(document.querySelector('.fn-canvas')),
  readouts: document.querySelectorAll('.fn-readout').length,
  after: document.querySelector('.fn-readout b')?.textContent || null,
  tableCells: document.querySelectorAll('.fn-table td').length,
}));
console.log('FUNCTIONS:', JSON.stringify({ before: fnBefore, ...fnState }));

// ---------- art workshop (offline algorithmic) ----------
await page.goto(BASE + '#/art', { waitUntil: 'domcontentloaded' });
await sleep(1800);
const artPixels = await page.evaluate(() => {
  const c = document.querySelector('.art-canvas');
  if (!c) return null;
  const ctx = c.getContext('2d');
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  let sum = 0;
  let n = 0;
  for (let i = 0; i < d.length; i += 4000) {
    sum += d[i] + d[i + 1] + d[i + 2];
    n++;
  }
  return { w: c.width, h: c.height, avg: Math.round(sum / n / 3) };
});
await page.evaluate(() => {
  const b = Array.from(document.querySelectorAll('.art-gen-card')).find((x) => (x.textContent || '').includes('مندلبروت'));
  b?.click();
});
await sleep(2200);
const artMandel = await page.evaluate(() => {
  const c = document.querySelector('.art-canvas');
  if (!c) return null;
  const ctx = c.getContext('2d');
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  let sum = 0;
  let n = 0;
  for (let i = 0; i < d.length; i += 4000) {
    sum += d[i] + d[i + 1] + d[i + 2];
    n++;
  }
  return Math.round(sum / n / 3);
});
await page.evaluate(() => {
  const b = Array.from(document.querySelectorAll('button')).find((x) => (x.textContent || '').includes('ذخیره در گالری'));
  b?.click();
});
await sleep(400);
const artGallery = await page.evaluate(() => document.querySelectorAll('.art-thumb').length);
console.log('ART WORKSHOP:', JSON.stringify({ golden: artPixels, mandelAvg: artMandel, gallery: artGallery, generators: await page.evaluate(() => document.querySelectorAll('.art-gen-card').length) }));

// ---------- daily missions ----------
await page.goto(BASE + '#/', { waitUntil: 'domcontentloaded' });
await sleep(900);
const missionsBefore = await page.evaluate(() => ({
  cards: document.querySelectorAll('.mission-card').length,
  tiles: document.querySelectorAll('.quick-tile').length,
  done: document.querySelectorAll('.mission-card.done, .mission-card.claimed').length,
  xp: JSON.parse(localStorage.getItem('mathkade:v1') || '{}').xp,
}));
const claimClicked = await page.evaluate(() => {
  const b = Array.from(document.querySelectorAll('.mission-card button')).find((x) => (x.textContent || '').includes('دریافت جایزه'));
  if (b) {
    b.click();
    return true;
  }
  return false;
});
await sleep(600);
const missionsAfter = await page.evaluate(() => ({
  claimed: document.querySelectorAll('.mission-card.claimed').length,
  xp: JSON.parse(localStorage.getItem('mathkade:v1') || '{}').xp,
}));
console.log('MISSIONS:', JSON.stringify({ ...missionsBefore, claimClicked, ...missionsAfter }));

console.log('CONSOLE ERRORS:', JSON.stringify(consoleErrors.slice(0, 10)));
await browser.close();
