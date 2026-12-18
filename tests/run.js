/* Runs every check in turn and exits non-zero if any fail. Used by `npm test` and by the GitHub workflow. */
const { spawnSync } = require('child_process');
const path = require('path');
let failed = [];
for (const t of ['smoke', 'mechanics', 'offline', 'soak']) {
  console.log('\n=== ' + t + ' ===');
  /* Each group gets 8 minutes, so one that hangs fails on its own instead of using up the whole CI job. */
  const r = spawnSync(process.execPath, [path.join(__dirname, t + '.js')], { stdio: 'inherit', timeout: 8 * 60 * 1000, killSignal: 'SIGKILL' });
  if (r.status !== 0) failed.push(t + (r.signal ? ' (timed out)' : ''));
}
console.log(failed.length ? '\nFailed: ' + failed.join(', ') : '\nAll checks passed');
process.exitCode = failed.length ? 1 : 0;
