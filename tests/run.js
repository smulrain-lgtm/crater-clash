/* Runs every check in turn and exits non-zero if any fail. Used by `npm test` and by the GitHub workflow. */
const { spawnSync } = require('child_process');
const path = require('path');
let failed = [];
for (const t of ['smoke', 'mechanics', 'offline', 'soak']) {
  console.log('\n=== ' + t + ' ===');
  const r = spawnSync(process.execPath, [path.join(__dirname, t + '.js')], { stdio: 'inherit' });
  if (r.status !== 0) failed.push(t);
}
console.log(failed.length ? '\nFailed: ' + failed.join(', ') : '\nAll checks passed');
process.exitCode = failed.length ? 1 : 0;
