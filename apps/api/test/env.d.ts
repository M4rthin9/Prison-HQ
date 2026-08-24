import type { D1Migration } from 'cloudflare:test';
import type { Env as WorkerEnv } from '../src/types.js';

declare global {
  // `env` from "cloudflare:test" resolves to Cloudflare.Env; give it the same
  // shape the Worker sees so binding typos fail at typecheck, not at runtime.
  namespace Cloudflare {
    interface Env extends WorkerEnv {
      TEST_MIGRATIONS: D1Migration[];
    }
  }
}

export {};
