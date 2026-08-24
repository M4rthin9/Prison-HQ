import { Hono } from 'hono';
import type { AppEnv } from '../types.js';

export const health = new Hono<AppEnv>();

/**
 * Liveness plus a real D1 round-trip. A green deploy that cannot reach its
 * database is not green.
 */
health.get('/health', async (c) => {
  let db: 'up' | 'down' = 'down';
  try {
    const row = await c.env.DB.prepare('SELECT 1 AS ok').first<{ ok: number }>();
    db = row?.ok === 1 ? 'up' : 'down';
  } catch (err) {
    console.error('health_db_check_failed', { message: String(err) });
  }

  return c.json(
    {
      ok: db === 'up',
      db,
      environment: c.env.ENVIRONMENT,
      time: new Date().toISOString()
    },
    db === 'up' ? 200 : 503
  );
});
