import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';

const CHROME =
  process.env.CHROME_PATH ||
  (process.platform === 'win32'
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
    : process.platform === 'darwin'
      ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
      : '/usr/bin/google-chrome');
const BASE = 'http://127.0.0.1:4173/';
const OUT = process.env.SHOT_DIR || 'C:/Users/salam/.capy/work/shots-v4';
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function dateKey(d) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function seedState() {
  const today = new Date();
  const dailyCounts = {};
  const pattern = [0, 3, 5, 0, 7, 2, 0, 9, 4, 6, 0, 8, 3, 5, 0, 2, 7, 4, 6, 9, 0, 5, 8, 3, 6, 4, 7, 5];
  for (let i = 0; i < pattern.length; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - (pattern.length - 1 - i));
    if (pattern[i] > 0) dailyCounts[dateKey(d)] = pattern[i];
  }
  const stats = {
    'sets-probability': { seen: 8, correct: 7, mastery: 82 },
    'real-numbers': { seen: 6, correct: 4, mastery: 58 },
    'absolute-value': { seen: 7, correct: 6, mastery: 76 },
    similarity: { seen: 4, correct: 2, mastery: 34 },
    roots: { seen: 5, correct: 4, mastery: 64 },
    exponents: { seen: 3, correct: 2, mastery: 28 },
    identities: { seen: 6, correct: 5, mastery: 70 },
    'polynomial-division': { seen: 2, correct: 1, mastery: 18 },
    'line-equation': { seen: 9, correct: 8, mastery: 91 },
    'linear-systems': { seen: 3, correct: 2, mastery: 30 },
    inequalities: { seen: 2, correct: 1, mastery: 14 },
    'rational-expressions': { seen: 0, correct: 0, mastery: 0 },
    'pyramid-cone': { seen: 4, correct: 3, mastery: 48 },
    sphere: { seen: 1, correct: 1, mastery: 12 },
  };
  const answered = {};
  for (const [cid, st] of Object.entries(stats)) {
    for (let i = 0; i < st.seen; i++) {
      answered[`${cid}:q${i + 1}`] = { attempts: 1, correct: i < st.correct ? 1 : 0, lastCorrect: i < st.correct };
    }
  }
  return {
    name: 'حسین',
    xp: 520,
    streak: 4,
    lastActive: dateKey(today),
    todayDate: dateKey(today),
    todayCount: 6,
    dailyGoal: 10,
    answered,
    conceptStats: stats,
    badges: ['first-step', 'ten-correct', 'fifty-correct', 'streak-3', 'lab-explorer', 'exam-taker', 'mastery-50', 'formula-fan', 'presenter', 'ai-friend', 'solver'],
    visited: ['formulas', 'present', 'ai-chat', 'solver', 'lab:line', 'lab:sets', 'lab:probability', 'daily:1', 'concept:line-equation'],
    examHistory: [
      { date: new Date().toISOString(), title: 'آزمون فصل ۶: خط و معادله‌های خطی', score: 8, total: 10, seconds: 420 },
      { date: new Date(Date.now() - 86400000 * 3).toISOString(), title: 'آزمون فصل ۱: مجموعه‌ها', score: 6, total: 10, seconds: 380 },
    ],
    dailyCounts,
    mood: 'blue',
    gameBest: { speed: 14, game24: 3 },
    onboarded: true,
    todayFlags: ['lesson', 'lab', 'game'],
    missionsClaimed: { date: '', ids: [] },
    lastConcept: { id: 'absolute-value', date: Date.now() },
  };
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1'],
});

async function newPage(width = 1440, height = 900) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument((state) => {
    try {
      localStorage.setItem('mathkade:v1', JSON.stringify(state));
    } catch {}
  }, seedState());
  return page;
}

async function shot(page, name, opts = {}) {
  await sleep(opts.wait ?? 700);
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: Boolean(opts.full) });
  console.log('shot', name);
}

async function clickText(page, text) {
  await page.evaluate((t) => {
    const els = Array.from(document.querySelectorAll('button, a'));
    const el = els.find((e) => (e.textContent || '').trim().includes(t) && !e.disabled);
    if (el) el.click();
  }, text);
}

const page = await newPage();

// Home
await page.goto(BASE + '#/', { waitUntil: 'domcontentloaded' });
await shot(page, 'home-top');
await shot(page, 'home-full', { full: true });

// AI chat
await page.goto(BASE + '#/ai', { waitUntil: 'domcontentloaded' });
await sleep(700);
await clickText(page, 'قدر مطلق را ساده توضیح بده');
const t0 = Date.now();
while (Date.now() - t0 < 45000) {
  const done = await page.evaluate(() => {
    const bubbles = document.querySelectorAll('.chat-msg.tutor .chat-bubble');
    return !document.querySelector('.chat-bubble.streaming') && bubbles.length >= 2;
  });
  if (done) break;
  await sleep(600);
}
await sleep(500);
await shot(page, 'ai-chat');

// Solver
await page.goto(BASE + '#/solver', { waitUntil: 'domcontentloaded' });
await sleep(700);
await page.evaluate(() => {
  const el = document.querySelector('#solver-question');
  const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
  setter.call(el, 'معادله ۳x − ۷ = ۲x + ۵ را حل کن.');
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
await sleep(200);
await clickText(page, 'حل کن');
const t1 = Date.now();
while (Date.now() - t1 < 45000) {
  const done = await page.evaluate(() => {
    const body = document.querySelector('.solver-answer-body .md');
    return body && body.textContent.trim().length > 60 && !document.querySelector('.solver-loading') && !document.querySelector('.solver-answer-panel .typing-caret');
  });
  if (done) break;
  await sleep(600);
}
await shot(page, 'solver');

// QuizGen
await page.goto(BASE + '#/quizgen', { waitUntil: 'domcontentloaded' });
await shot(page, 'quizgen-setup');
await clickText(page, 'ساخت آزمون با هوش مصنوعی');
const t2 = Date.now();
while (Date.now() - t2 < 45000) {
  const ready = await page.evaluate(() => Boolean(document.querySelector('.quiz-card .quiz-question')));
  if (ready) break;
  await sleep(600);
}
await sleep(400);
await shot(page, 'quizgen-quiz');

// Art workshop (offline algorithmic)
await page.goto(BASE + '#/art', { waitUntil: 'domcontentloaded' });
await sleep(1800);
await shot(page, 'art-golden');
await clickText(page, 'برخال مندلبروت');
await sleep(2200);
await shot(page, 'art-mandelbrot');
await clickText(page, 'درخت فیثاغورس');
await sleep(1200);
await clickText(page, 'ذخیره در گالری');
await sleep(500);
await shot(page, 'art-pythagoras');
await clickText(page, 'تصویر با هوش مصنوعی');
await sleep(500);
await shot(page, 'art-ai-tab');

// Function explorer
await page.goto(BASE + '#/functions', { waitUntil: 'domcontentloaded' });
await sleep(900);
await shot(page, 'functions');
await clickText(page, 'خط گذرنده از مبدأ');
await sleep(800);
await shot(page, 'functions-origin');

// Board
await page.goto(BASE + '#/board', { waitUntil: 'domcontentloaded' });
await sleep(700);
const box = await page.evaluate(() => {
  const r = document.querySelector('.board-canvas')?.getBoundingClientRect();
  return r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null;
});
if (box) {
  await page.mouse.move(box.x + box.w * 0.55, box.y + box.h * 0.32);
  await page.mouse.down();
  await page.mouse.move(box.x + box.w * 0.62, box.y + box.h * 0.42, { steps: 6 });
  await page.mouse.move(box.x + box.w * 0.72, box.y + box.h * 0.28, { steps: 6 });
  await page.mouse.move(box.x + box.w * 0.8, box.y + box.h * 0.45, { steps: 6 });
  await page.mouse.up();
  await page.mouse.move(box.x + box.w * 0.28, box.y + box.h * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.w * 0.4, box.y + box.h * 0.5, { steps: 4 });
  await page.mouse.up();
  await page.mouse.move(box.x + box.w * 0.34, box.y + box.h * 0.42);
  await page.mouse.down();
  await page.mouse.move(box.x + box.w * 0.34, box.y + box.h * 0.58, { steps: 4 });
  await page.mouse.up();
}
await sleep(400);
await shot(page, 'board');

// Games
await page.goto(BASE + '#/games', { waitUntil: 'domcontentloaded' });
await shot(page, 'games-intro');
await clickText(page, 'شروع چالش');
await sleep(1200);
await page.evaluate(() => document.querySelector('.speed-choice')?.click());
await sleep(250);
await shot(page, 'games-speed');
await clickText(page, 'معمای ۲۴');
await sleep(700);
await shot(page, 'games-24');

// Explore
await page.goto(BASE + '#/explore', { waitUntil: 'domcontentloaded' });
await shot(page, 'explore');

// Galaxy
await page.goto(BASE + '#/galaxy', { waitUntil: 'domcontentloaded' });
await sleep(800);
const nodeBox = await page.evaluate(() => {
  const nodes = Array.from(document.querySelectorAll('.galaxy-node'));
  const target = nodes.find((n) => (n.textContent || '').includes('قدر مطلق')) || nodes[0];
  const r = target?.getBoundingClientRect();
  return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
});
if (nodeBox) {
  await page.mouse.move(nodeBox.x, nodeBox.y);
  await sleep(500);
}
await shot(page, 'galaxy');

// Profile
await page.goto(BASE + '#/profile', { waitUntil: 'domcontentloaded' });
await shot(page, 'profile', { full: true });

// Mobile
const m = await newPage(390, 844);
await m.goto(BASE + '#/', { waitUntil: 'domcontentloaded' });
await shot(m, 'mobile-home', { full: true });
await m.goto(BASE + '#/ai', { waitUntil: 'domcontentloaded' });
await shot(m, 'mobile-ai');
await m.goto(BASE + '#/games', { waitUntil: 'domcontentloaded' });
await shot(m, 'mobile-games');
await m.goto(BASE + '#/galaxy', { waitUntil: 'domcontentloaded' });
await shot(m, 'mobile-galaxy');

await browser.close();
console.log('DONE');
