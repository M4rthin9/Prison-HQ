/**
 * Seed helpers. Everything here is deterministic: the same seed constant
 * produces byte-identical SQL, so `pnpm db:reset && pnpm db:seed` is
 * reproducible and diffable.
 */

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** mulberry32 — small, fast, good enough for fixture data. */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Rng {
  next(): number;
  int(minInclusive: number, maxInclusive: number): number;
  pick<T>(items: readonly T[]): T;
  sample<T>(items: readonly T[], count: number): T[];
  chance(probability: number): boolean;
  /** A ULID-shaped id: sortable prefix from `ms`, remainder deterministic. */
  id(ms: number): string;
}

export function createRng(seed: number): Rng {
  const rand = makeRng(seed);
  return {
    next: rand,
    int(min, max) {
      return min + Math.floor(rand() * (max - min + 1));
    },
    pick(items) {
      const item = items[Math.floor(rand() * items.length)];
      if (item === undefined) throw new Error('pick() from an empty list');
      return item;
    },
    sample(items, count) {
      const pool = [...items];
      const out = [];
      for (let i = 0; i < count && pool.length > 0; i += 1) {
        out.push(...pool.splice(Math.floor(rand() * pool.length), 1));
      }
      return out;
    },
    chance(probability) {
      return rand() < probability;
    },
    id(ms) {
      let remaining = ms;
      let time = '';
      for (let i = 0; i < 10; i += 1) {
        const mod = remaining % 32;
        time = CROCKFORD[mod] + time;
        remaining = (remaining - mod) / 32;
      }
      let random = '';
      for (let i = 0; i < 16; i += 1) {
        random += CROCKFORD[Math.floor(rand() * 32)];
      }
      return time + random;
    }
  };
}

export type SqlValue = string | number | null;

export function sqlLiteral(value: SqlValue): string {
  if (value === null) return 'NULL';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError(`Non-finite value in seed: ${value}`);
    return String(value);
  }
  return `'${value.replace(/'/g, "''")}'`;
}

/**
 * Emit one multi-row INSERT per chunk. A few hundred statements load in
 * seconds; a few thousand single-row inserts do not.
 */
export function insertMany(
  table: string,
  columns: readonly string[],
  rows: readonly Record<string, SqlValue>[],
  chunkSize = 100
): string[] {
  const out: string[] = [];
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const values = chunk
      .map((row) => `(${columns.map((col) => sqlLiteral(row[col] ?? null)).join(', ')})`)
      .join(',\n  ');
    out.push(`INSERT INTO ${table} (${columns.join(', ')}) VALUES\n  ${values};`);
  }
  return out;
}
