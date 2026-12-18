/* Shared helpers for the automated checks. Each test file opens the game in headless Chromium through Playwright,
   drives it through the window.__cc test hook and records pass/fail results. Run them all with `npm test`. */
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const GAME = 'file://' + path.resolve(__dirname, '..', 'index.html');
const OUT = path.join(__dirname, 'out');
/* SwiftShader gives headless Chromium a software GPU, so the WebGL effects pass can run.
   It is far slower than a phone's GPU, so frame times measured here say nothing about real devices. */
const GL_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

let failures = 0, passes = 0;
function check(ok, label, detail) {
  if (ok) passes++; else failures++;
  console.log((ok ? '  ok   ' : '  FAIL ') + label + (detail !== undefined ? '  ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
function summary(name) {
  console.log(name + ': ' + passes + ' passed, ' + failures + ' failed');
  return failures;
}

async function open(hash, opts) {
  opts = opts || {};
  const browser = await chromium.launch({ args: opts.args || GL_ARGS });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  if (opts.seed !== undefined) {
    await page.addInitScript(seed => { let s = seed; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }, opts.seed);
  }
  /* A page.evaluate has no time limit of its own, so if the game ever locks up (an endless loop, or the software GPU
     stalling) a test would hang until the CI job is killed. Give every evaluate a limit and fail with a clear message. */
  const evaluate = page.evaluate.bind(page);
  page.evaluate = (fn, arg) => {
    let timer;
    const limit = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('page stopped responding for 60 s (map ' + (page.__map || '?') + ')')), 60000); });
    return Promise.race([evaluate(fn, arg), limit]).finally(() => clearTimeout(timer));
  };
  await page.goto(GAME + '#unlockall' + (hash || ''));
  await page.waitForFunction(() => !!window.__cc);
  return { browser, page, errors };
}

/* The ids of all battlegrounds, in play order. */
const mapIds = page => page.evaluate(() => __cc.LV.map(l => l.id));

/* Start a map by id and wait until the first turn is ready to aim. */
async function startMap(page, id, auto) {
  page.__map = id;
  await page.evaluate(([id, auto]) => { __cc.G.autoAll = !!auto; __cc.startGame(__cc.LV.findIndex(l => l.id === id)); }, [id, auto]);
  /* Wait in game time, not real time: on a slow machine (software rendering on CI) few frames run per second, so a
     real-time wait can expire before critters finish settling. Ice Planet can take about 3 s of game time to settle.
     A CPU-controlled game can pass through 'think' before we look, so for those accept any state of a game in progress. */
  const ready = await page.evaluate(([id, auto]) => {
    const ok = () => { const G = __cc.G; return G.L && G.L.id === id && G.units.length > 0 &&
      (auto ? G.state && G.state !== 'over' && G.state !== 'between' : G.state === 'aim'); };
    for (let t = 0; t < 30 && !ok(); t += 0.1) __cc.tick(0.1);
    return ok() ? true : __cc.G.state;
  }, [id, auto]);
  if (ready !== true) throw new Error(id + ': first turn not ready after 30 s of game time (state ' + ready + ')');
}

function outDir() { fs.mkdirSync(OUT, { recursive: true }); return OUT; }

module.exports = { open, check, summary, mapIds, startMap, outDir, GL_ARGS };
