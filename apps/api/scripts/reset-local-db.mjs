/**
 * Drops the local D1 state so `wrangler d1 migrations apply --local` replays
 * every migration from scratch. Local only — it never touches a remote D1.
 */

import { rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const localState = resolve(here, '..', '.wrangler', 'state', 'v3', 'd1');

rmSync(localState, { recursive: true, force: true });
console.log(`Removed local D1 state: ${localState}`);
