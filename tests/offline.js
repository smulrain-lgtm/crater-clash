/* Offline support: serves the game from a local web server (service workers need http, not file://), lets the
   service worker store it, then cuts the network and reloads. The game must still start and play. */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { check, summary } = require('./lib');
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

(async () => {
  console.log('Offline');
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  }).listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  const url = 'http://localhost:' + server.address().port + '/#unlockall';
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(url);
  const ready = await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  check(ready, 'service worker installs');
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 10000 });
  await ctx.setOffline(true);
  await page.reload();
  const ok = await page.evaluate(() => !!window.__cc).catch(() => false);
  check(ok, 'game loads with no network');
  if (ok) {
    await page.evaluate(() => __cc.startGame(0));
    await page.waitForFunction(() => __cc.G.state === 'aim' || __cc.G.state === 'think', null, { timeout: 10000 }).catch(() => {});
    check(await page.evaluate(() => __cc.G.units.length > 0), 'a map starts with no network');
  }
  check(errors.length === 0, 'no script errors', errors);
  await browser.close(); server.close();
  process.exitCode = summary('Offline') ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });  // exit even if a browser is still open
