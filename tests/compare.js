/* Refactor check: renders every battleground from the working copy of index.html and from a git revision
   (default HEAD) with the same random seed and frozen clocks, including the WebGL pass and an explosion,
   and reports any map whose pixels differ. Use it when tidying code that should not change how the game looks:
     node tests/compare.js            compare against the last commit
     node tests/compare.js HEAD~3     compare against an older revision
   Not part of npm test, because intended visual changes would fail it. */
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { GL_ARGS, outDir } = require('./lib');
const ROOT = path.resolve(__dirname, '..');
const HOOK = 'window.__cc={draw:()=>{for(let i=0;i<40;i++)camUpdate(0.05);render();glPost()},';

/* Older revisions may predate the draw hook, so add it when missing. */
function withHook(html) { return html.includes('window.__cc={draw:') ? html : html.replace('window.__cc={', HOOK); }

(async () => {
  const ref = process.argv[2] || 'HEAD';
  const dir = outDir();
  const files = { [ref]: path.join(dir, 'compare-ref.html'), working: path.join(dir, 'compare-work.html') };
  fs.writeFileSync(files[ref], withHook(execFileSync('git', ['show', ref + ':index.html'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 })));
  fs.writeFileSync(files.working, withHook(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')));
  const browser = await chromium.launch({ args: GL_ARGS });
  const shots = {};
  for (const [name, file] of Object.entries(files)) {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      let s = 777; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      performance.now = () => 1000; Date.now = () => 1700000000000; window.requestAnimationFrame = () => 0;
    });
    await page.goto('file://' + file + '#unlockall,glforce');
    const ids = await page.evaluate(() => __cc.LV.map(l => l.id));
    shots[name] = {};
    for (const id of ids) {
      shots[name][id] = await page.evaluate(id => {
        __cc.startGame(__cc.LV.findIndex(l => l.id === id)); __cc.G.overview = true; __cc.tick(0.5);
        __cc.explode(1000, 300, 60, 0, {}); __cc.tick(0.1); __cc.draw();
        const g = __cc.glState(); return document.getElementById(g && g.vis ? 'gl' : 'cv').toDataURL();
      }, id);
    }
    if (errors.length) console.log(name + ': script errors', errors);
    await page.close();
  }
  await browser.close();
  let diff = 0;
  const ids = Object.keys(shots.working);
  for (const id of ids) {
    const same = shots[ref][id] === shots.working[id];
    if (!same) diff++;
    console.log((same ? '  same     ' : '  CHANGED  ') + id);
  }
  for (const id of Object.keys(shots[ref])) if (!(id in shots.working)) { diff++; console.log('  MISSING  ' + id); }
  console.log(diff ? diff + ' map(s) look different from ' + ref : 'All ' + ids.length + ' maps identical to ' + ref);
  process.exitCode = diff ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });  // exit even if a browser is still open
