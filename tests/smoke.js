/* Smoke test: every battleground builds, places both squads, survives a small and a large explosion and draws
   without script errors, with the WebGL effects pass forced on. Saves an overview screenshot of each map to tests/out/
   for a quick visual review. Also checks the fallback when WebGL is unavailable. */
const path = require('path');
const { open, check, summary, mapIds, startMap, outDir } = require('./lib');

(async () => {
  console.log('Smoke test');
  const { browser, page, errors } = await open(',glforce', { seed: 4242 });
  const ids = await mapIds(page);
  check(ids.length === 17, 'there are 17 battlegrounds', ids.length);
  const dir = outDir();
  for (const id of ids) {
    await startMap(page, id);
    const teams = await page.evaluate(() => [0, 1].map(t => __cc.G.units.filter(u => u.team === t && u.alive).length));
    check(teams[0] > 0 && teams[1] > 0, id + ': both squads placed', teams);
    await page.evaluate(() => { __cc.G.overview = true; });
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(dir, 'map-' + id + '.png') });
    await page.evaluate(() => {
      const G = __cc.G, x = Math.round(G.cur.x + (G.cur.x < 1000 ? 170 : -170));
      let y = 0; while (y < 999 && !__cc.solid(x, y)) y++;
      __cc.explode(x, y, 40, 0, {}); __cc.explode(x, y - 20, 130, 0, {});
    });
    await page.waitForTimeout(400);
    const gl = await page.evaluate(() => __cc.glState());
    check(!!gl && gl.ok && gl.vis, id + ': WebGL effects pass running', gl);
  }
  check(errors.length === 0, 'no script errors', errors);
  await browser.close();

  /* Without WebGL the overlay must stay hidden so the plain 2D picture shows. */
  const nogl = await open(',glforce', { args: ['--disable-webgl', '--disable-3d-apis'] });
  await startMap(nogl.page, 'peaks');
  await nogl.page.waitForTimeout(500);
  const fb = await nogl.page.evaluate(() => ({ gl: __cc.glState(), display: getComputedStyle(document.getElementById('gl')).display }));
  check(fb.gl && fb.gl.dead && fb.display === 'none', 'no WebGL: falls back to the 2D picture', fb);
  const note = await nogl.page.evaluate(() => { const n = document.getElementById('gfxNote'); return n.hidden ? '' : n.textContent; });
  check(/no WebGL/.test(note), 'no WebGL: the menu explains why the effects are off', note);
  check(nogl.errors.length === 0, 'no WebGL: no script errors', nogl.errors);

  /* On a slow device the safety net switches the pass off and says so. #glslow lowers its threshold and shortens its sample to 10 frames, so it trips quickly on any machine. */
  const slow = await open(',glslow');
  await startMap(slow.page, 'peaks');
  await slow.page.waitForFunction(() => { const g = __cc.glState(); return g && g.dead; }, null, { timeout: 45000 }).catch(() => {});
  const sn = await slow.page.evaluate(() => ({ gl: __cc.glState(), note: document.getElementById('gfxNote').textContent }));
  check(sn.gl && sn.gl.dead && /running slowly/.test(sn.note), 'slow device: safety net switches effects off and explains why', sn);
  await slow.browser.close();
  await nogl.browser.close();

  process.exitCode = summary('Smoke test') ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });  // exit even if a browser is still open
