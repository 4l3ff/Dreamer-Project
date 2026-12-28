const path = require('path');
const { spawnSync } = require('child_process');

const frontend = path.resolve(__dirname, '../frontend');
const craco = require.resolve('@craco/craco/bin/craco.js', { paths: [frontend] });
const result = spawnSync(process.execPath, [craco, 'build'], {
  cwd: frontend,
  env: { ...process.env, BUILD_PATH: 'dist-web' },
  stdio: 'inherit',
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
