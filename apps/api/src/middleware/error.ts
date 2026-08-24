import { HTTPException } from 'hono/http-exception';
import type { ErrorHandler, NotFoundHandler } from 'hono';
import type { AppEnv } from '../types.js';

/**
 * One error envelope for the whole API. `message` is Thai because it is shown to
 * a user; `code` is English because it is matched in code.
 */
export interface ApiError {
  error: { code: string; message: string; requestId: string };
}

export function apiError(code: string, message: string, requestId: string): ApiError {
  return { error: { code, message, requestId } };
}

export const onError: ErrorHandler<AppEnv> = (err, c) => {
  const requestId = c.get('requestId') ?? '';

  if (err instanceof HTTPException) {
    const res = err.getResponse();
    if (res.headers.get('content-type')?.includes('application/json')) return res;
    return c.json(apiError('http_error', err.message || 'เกิดข้อผิดพลาด', requestId), err.status);
  }

  console.error('unhandled_error', { requestId, message: String(err) });
  return c.json(apiError('internal_error', 'ระบบขัดข้อง กรุณาลองใหม่อีกครั้ง', requestId), 500);
};

export const onNotFound: NotFoundHandler<AppEnv> = (c) =>
  c.json(apiError('not_found', 'ไม่พบข้อมูลที่ร้องขอ', c.get('requestId') ?? ''), 404);
