import { defineConfig } from 'vitest/config';
import { cloudflareTest } from '@cloudflare/vitest-pool-workers';

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        d1Databases: ['DB'],
        kvNamespaces: ['SESSIONS', 'CACHE', 'IDEMPOTENCY'],
        r2Buckets: ['PRIVATE_FILES']
      }
    })
  ],
  test: {
    globals: true,
    include: ['test/**/*.test.ts']
  }
});
