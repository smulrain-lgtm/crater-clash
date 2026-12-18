/* Soak test: on every battleground the CPU plays both squads until the game ends. The game is stepped faster than
   real time through __cc.tick, so all 17 maps take a few minutes. #fastcpu removes the CPU's short real-time pause before each turn. The WebGL pass is off here (#nogl): the smoke test covers it, and drawing it on a software GPU would only slow the run. Fails on a script error or on a turn that never ends.
   Pass map ids to limit it, e.g. `node tests/soak.js peaks,hell`. */
const { open, check, summary, mapIds, startMap } = require('./lib');
const MAX_GAME = 420;   // simulated seconds before a game counts as a stalemate (allowed: sewer games can run long)
const MAX_TURN = 40;    // simulated seconds a single turn may take before it counts as stuck

(async () => {
  console.log('Soak');
  const { browser, page, errors } = await open(',nogl,fastcpu');
  const ids = process.argv[2] ? process.argv[2].split(',') : await mapIds(page);
  for (const id of ids) {
    await startMap(page, id, true);
    let t = 0, lastTurn = -1, turnT = 0, worst = 0, state = '';
    while (t < MAX_GAME) {
      const s = await page.evaluate(() => { __cc.tick(1); return [__cc.G.state, __cc.G.turns]; });
      t++; state = s[0];
      if (state === 'over') break;
      if (s[1] === lastTurn) { turnT++; worst = Math.max(worst, turnT); } else { turnT = 0; lastTurn = s[1]; }
      if (turnT > MAX_TURN) break;
    }
    const r = await page.evaluate(() => ({ round: __cc.G.round, alive: [0, 1].map(k => __cc.G.units.filter(u => u.team === k && u.alive).length) }));
    check(turnT <= MAX_TURN, id + ': no stuck turns', (state === 'over' ? 'finished' : 'still going') + ' after ' + t + 's, round ' + r.round + ', longest turn ' + worst + 's, alive ' + r.alive.join(' v '));
  }
  check(errors.length === 0, 'no script errors', errors);
  await browser.close();
  process.exitCode = summary('Soak') ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });  // exit even if a browser is still open
