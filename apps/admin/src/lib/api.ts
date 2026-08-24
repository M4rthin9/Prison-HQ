const BASE_URL = import.meta.env['VITE_API_URL'] ?? 'http://localhost:8787';

export interface Health {
  ok: boolean;
  db: 'up' | 'down';
  environment: string;
  time: string;
}

export interface ApiErrorBody {
  error: { code: string; message: string; requestId: string };
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Session lives in an httpOnly cookie, so every call is credentialed. */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, { credentials: 'include', ...init });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(
      res.status,
      body?.error.code ?? 'unknown',
      body?.error.message ?? 'เกิดข้อผิดพลาด'
    );
  }
  return (await res.json()) as T;
}

export const getHealth = () => apiFetch<Health>('/health');
