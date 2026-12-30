import { spawn } from 'node:child_process';

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const procs = [
  spawn(npmCmd, ['run', 'dev:server'], { stdio: 'inherit' }),
  spawn(npmCmd, ['run', 'dev:client'], { stdio: 'inherit' }),
];

const shutdown = (sig = 'SIGINT') => {
  for (const p of procs) if (!p.killed) p.kill(sig);
  process.exit(0);
};
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
