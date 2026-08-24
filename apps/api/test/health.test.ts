import { env, SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';

describe('GET /health', () => {
  it('reports ok with a live D1 binding', async () => {
    const res = await SELF.fetch('https://api.test/health');
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({ ok: true, db: 'up' });
  });

  it('stamps a request id on the response', async () => {
    const res = await SELF.fetch('https://api.test/health');
    expect(res.headers.get('x-request-id')).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
  });

  it('exposes every binding the later phases depend on', () => {
    expect(env.DB).toBeDefined();
    expect(env.SESSIONS).toBeDefined();
    expect(env.CACHE).toBeDefined();
    expect(env.IDEMPOTENCY).toBeDefined();
    expect(env.PRIVATE_FILES).toBeDefined();
  });
});

describe('unknown routes', () => {
  it('returns the Thai not-found envelope', async () => {
    const res = await SELF.fetch('https://api.test/nope');
    expect(res.status).toBe(404);
    await expect(res.json()).resolves.toMatchObject({
      error: { code: 'not_found', message: 'ไม่พบข้อมูลที่ร้องขอ' }
    });
  });
});
