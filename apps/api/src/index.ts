import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { ulid } from '@prison-hq/shared/ids';
import { onError, onNotFound } from './middleware/error.js';
import { health } from './routes/health.js';
import type { AppEnv } from './types.js';

const app = new Hono<AppEnv>();

app.use('*', secureHeaders());

app.use('*', async (c, next) => {
  c.set('requestId', ulid());
  await next();
  c.header('x-request-id', c.get('requestId'));
});

// Both surfaces are browser clients on their own origins and carry the session
// cookie, so the allow-list is explicit — never a wildcard with credentials.
app.use('*', (c, next) =>
  cors({
    origin: [c.env.ADMIN_ORIGIN, c.env.LIFF_ORIGIN],
    credentials: true,
    allowHeaders: ['content-type', 'authorization', 'idempotency-key'],
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS']
  })(c, next)
);

app.route('/', health);

app.onError(onError);
app.notFound(onNotFound);

export default app;
