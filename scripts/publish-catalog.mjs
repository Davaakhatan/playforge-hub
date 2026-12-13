import { execFileSync } from 'node:child_process';
// Deployed game links only go live after a successful production compilation.
if (
  process.env.VERCEL_ENV === 'production' &&
  process.env.PLAYFORGE_SYNC !== 'off'
)
  execFileSync(process.execPath, ['--import', 'tsx', 'prisma/sync-arcade.ts'], {
    stdio: 'inherit',
  });
