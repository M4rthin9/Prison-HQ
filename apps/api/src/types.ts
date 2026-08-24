export interface Env {
  DB: D1Database;
  SESSIONS: KVNamespace;
  CACHE: KVNamespace;
  IDEMPOTENCY: KVNamespace;
  PRIVATE_FILES: R2Bucket;

  ENVIRONMENT: 'dev' | 'staging' | 'prod';
  ADMIN_ORIGIN: string;
  LIFF_ORIGIN: string;

  // Secrets — supplied via .dev.vars locally, `wrangler secret put` remotely.
  SESSION_SECRET?: string;
  LINE_CHANNEL_ID?: string;
  LINE_CHANNEL_SECRET?: string;
  LINE_LIFF_ID?: string;
  LINE_MESSAGING_ACCESS_TOKEN?: string;
  IMAGEKIT_PUBLIC_KEY?: string;
  IMAGEKIT_PRIVATE_KEY?: string;
  IMAGEKIT_URL_ENDPOINT?: string;
  PROMPTPAY_TARGET?: string;
}

/** Populated by auth middleware in Phase 2. */
export interface Variables {
  requestId: string;
}

export type AppEnv = { Bindings: Env; Variables: Variables };
