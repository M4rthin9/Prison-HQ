import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-pool-workers';

// Tests run against the same migrations the app deploys — never a hand-written
// schema that can drift from migrations/.
const migrations = await readD1Migrations(resolve(import.meta.dirname, '../../migrations'));

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        d1Databases: ['DB'],
        kvNamespaces: ['SESSIONS', 'CACHE', 'IDEMPOTENCY'],
        r2Buckets: ['PRIVATE_FILES'],
        bindings: { TEST_MIGRATIONS: migrations }
      }
    })
  ],
  test: {
    globals: true,
    include: ['test/**/*.test.ts'],
    setupFiles: ['./test/apply-migrations.ts']
  }
});
