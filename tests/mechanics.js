/* Map-specific mechanics: fog of war, Pirate Cove's split sides and burning wood, low gravity on the Moon and
   extra fall damage in Desert Canyon. Thresholds are deliberately loose so that random terrain does not make them flaky. */
const { open, check, summary, startMap } = require('./lib');

(async () => {
  console.log('Mechanics');
  const { browser, page, errors } = await open(',fastcpu');

  /* Fog (Haunted Graveyard): an enemy is visible exactly when one of your squad is within 380 px, and a hit reveals it. */
  let hidden = 0, total = 0, mismatch = 0, rev = null;
  for (let k = 0; k < 6; k++) {
    await startMap(page, 'grave');
    const r = await page.evaluate(() => { const G = __cc.G; return G.units.filter(u => u.team === 1).map(u => [G.units.some(v => v.team === 0 && Math.hypot(v.x - u.x, v.y - u.y) < 380), __cc.seen(u)]); });
    for (const [near, seen] of r) { total++; if (!seen) hidden++; if (near !== seen) mismatch++; }
    if (rev === null) rev = await page.evaluate(() => { const u = __cc.G.units.find(v => v.team === 1 && !__cc.seen(v)); if (!u) return null; __cc.damage(u, 5); return __cc.seen(u); });
  }
  check(hidden > 0, 'fog: some enemies are hidden', hidden + ' of ' + total);
  check(mismatch === 0, 'fog: visibility matches distance', mismatch);
  check(rev === true, 'fog: a hit reveals the enemy', rev);

  /* Pirate Cove: each squad starts on its own ship. */
  let wrong = 0;
  for (let k = 0; k < 8; k++) { await startMap(page, 'pirate'); wrong += await page.evaluate(() => __cc.G.units.filter(u => u.team === 0 ? u.x > 760 : u.x < 1240).length); }
  check(wrong === 0, 'pirate: squads start on their own ships', wrong);

  /* Pirate Cove: the flamethrower burns wood. Whether a shot reaches wood depends on the aim, so try a few angles. */
  const wood = () => page.evaluate(() => { let n = 0; for (let i = 0; i < __cc.mat.length; i++) if (__cc.mat[i] === 20 && __cc.solid(i % 2000, (i / 2000) | 0)) n++; return n; });
  let burned = 0;
  for (const a of [0.35, 0.8, -0.2]) {
    await startMap(page, 'pirate');
    const before = await wood();
    await page.evaluate(a => { const G = __cc.G, u = G.cur; G.ammo[0].flame = 5; __cc.setWeapon('flame'); u.aim = u.x < 1000 ? a : Math.PI - a; __cc.fire(); }, a);
    await page.evaluate(() => __cc.tick(3.5));
    burned = before - await wood();
    if (burned > 0) break;
  }
  check(burned > 0, 'pirate: flamethrower burns wood', burned + ' px');

  /* Moon: a jump rises about three times higher than the 46 px on normal maps. */
  await startMap(page, 'moon');
  const rise = await page.evaluate(() => { const G = __cc.G, u = G.cur, y0 = u.y; let mn = y0; u.vy = -G.jumpV; u.vx = 0; u.ground = false; for (let i = 0; i < 600 && !u.ground; i++) { __cc.tick(1 / 60); mn = Math.min(mn, u.y); } return Math.round(y0 - mn); });
  check(rise > 100, 'moon: low gravity jump', rise + ' px');

  /* Desert Canyon: a 480 px drop does more damage than elsewhere (about 52 versus about 31). */
  await startMap(page, 'canyon');
  const dmg = await page.evaluate(() => { const G = __cc.G, u = G.cur; let best = null;
    for (let x = 200; x < 1800; x += 4) { let y = 0; while (y < 1000 && !__cc.solid(x, y)) y++; if (y > 820 && (!best || y > best.y)) best = { x, y }; }
    u.x = best.x; u.y = best.y - 480; u.vx = 0; u.vy = 0; u.ground = false; const hp = u.hp;
    for (let i = 0; i < 600 && !u.ground && u.alive; i++) __cc.tick(1 / 60); return hp - u.hp; });
  check(dmg >= 40, 'canyon: long falls hurt more', dmg);

  /* Ice Planet: a critter sliding in a narrow dip used to rock back and forth forever and stall the turn.
     Play the opening turns of several games and make sure no turn waits more than 20 s. */
  let worstIce = 0;
  for (let k = 0; k < 8; k++) {
    await page.evaluate(() => { __cc.G.autoAll = true; __cc.startGame(__cc.LV.findIndex(l => l.id === 'ice')); });
    let last = -1, same = 0;
    for (let t = 0; t < 60; t++) {
      const s = await page.evaluate(() => { __cc.tick(1); return [__cc.G.state, __cc.G.turns]; });
      if (s[0] === 'over') break;
      if (s[1] === last) { same++; worstIce = Math.max(worstIce, same); } else { same = 0; last = s[1]; }
      if (same > 20) break;
    }
  }
  check(worstIce <= 20, 'ice: sliding never stalls a turn', 'longest turn ' + worstIce + 's');
  await page.evaluate(() => { __cc.G.autoAll = false; });

  check(errors.length === 0, 'no script errors', errors);
  await browser.close();
  process.exitCode = summary('Mechanics') ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });  // exit even if a browser is still open
