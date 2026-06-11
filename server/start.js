// Cross-platform launcher for json-server.
//
// We can't use bash-style ${PORT:-3000} in the npm start script because
// Windows' shell doesn't expand it. This wrapper reads PORT from process.env,
// falls back to 3000, and spawns json-server with the right flags.

const { spawn } = require('node:child_process');

const port = process.env.PORT || '3000';
const host = '0.0.0.0';

console.log(`[server] starting json-server on ${host}:${port}`);

// shell: true is required on Windows + Node 24+ to resolve .cmd shims;
// it's harmless on Linux (Railway), which has a real `json-server` binary.
const child = spawn(
  'json-server',
  ['db.json', '--host', host, '--port', port],
  { stdio: 'inherit', shell: true }
);

child.on('exit', (code) => process.exit(code ?? 0));
child.on('error', (err) => {
  console.error('[server] failed to start json-server:', err);
  process.exit(1);
});
