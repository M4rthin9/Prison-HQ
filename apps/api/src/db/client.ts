import type { D1Database, D1PreparedStatement, D1Result } from '@cloudflare/workers-types';

/**
 * A thin typed wrapper over D1. Deliberately not an ORM: queries stay readable
 * SQL, but every call site gets a row type and every list query is forced
 * through an explicit limit.
 */

export type Bind = string | number | null;

export class Db {
  constructor(private readonly d1: D1Database) {}

  private prepare(sql: string, binds: readonly Bind[]): D1PreparedStatement {
    const stmt = this.d1.prepare(sql);
    return binds.length > 0 ? stmt.bind(...binds) : stmt;
  }

  /** One row or null. */
  async first<T>(sql: string, ...binds: Bind[]): Promise<T | null> {
    return await this.prepare(sql, binds).first<T>();
  }

  /**
   * All matching rows. `sql` must carry its own LIMIT — an unbounded list query
   * against a table that grows with traffic is a bug waiting for launch day.
   */
  async all<T>(sql: string, ...binds: Bind[]): Promise<T[]> {
    if (!/\blimit\b/i.test(sql)) {
      throw new Error(`Db.all() requires an explicit LIMIT: ${sql}`);
    }
    const result = await this.prepare(sql, binds).all<T>();
    return result.results;
  }

  /** Rows from a query that is bounded by construction (aggregates, IN (...)). */
  async allUnbounded<T>(sql: string, ...binds: Bind[]): Promise<T[]> {
    const result = await this.prepare(sql, binds).all<T>();
    return result.results;
  }

  /** A single scalar, e.g. `SELECT COUNT(*) AS value FROM ...`. */
  async value<T extends number | string>(sql: string, ...binds: Bind[]): Promise<T | null> {
    const row = await this.first<{ value: T }>(sql, ...binds);
    return row?.value ?? null;
  }

  async run(sql: string, ...binds: Bind[]): Promise<D1Result> {
    return await this.prepare(sql, binds).run();
  }

  /**
   * D1 batches run in a single implicit transaction and roll back together.
   * Use this for any multi-statement write — capacity checks, credit debits,
   * order + items — never a sequence of bare run() calls.
   */
  async batch(
    statements: readonly { sql: string; binds?: readonly Bind[] }[]
  ): Promise<D1Result[]> {
    return await this.d1.batch(statements.map(({ sql, binds = [] }) => this.prepare(sql, binds)));
  }
}

export interface Page<T> {
  items: T[];
  page: number;
  per_page: number;
  has_more: boolean;
}

export const MAX_PER_PAGE = 100;

/**
 * Offset pagination that fetches one extra row to decide `has_more` without a
 * second COUNT query over the same filtered set.
 */
export async function paginate<T>(
  db: Db,
  sql: string,
  binds: readonly Bind[],
  page: number,
  perPage: number
): Promise<Page<T>> {
  const safePage = Math.max(1, Math.trunc(page));
  const safePerPage = Math.min(Math.max(1, Math.trunc(perPage)), MAX_PER_PAGE);
  const rows = await db.allUnbounded<T>(
    `${sql} LIMIT ? OFFSET ?`,
    ...binds,
    safePerPage + 1,
    (safePage - 1) * safePerPage
  );
  return {
    items: rows.slice(0, safePerPage),
    page: safePage,
    per_page: safePerPage,
    has_more: rows.length > safePerPage
  };
}

/** `?, ?, ?` for an IN clause, with the binds kept in step. */
export function placeholders(count: number): string {
  return Array.from({ length: count }, () => '?').join(', ');
}
