import { describe, expect, it } from 'vitest';
import { isOrderNo, isUlid, orderNo, ulid } from './ids.js';

describe('ulid', () => {
  it('produces 26 valid Crockford characters', () => {
    const id = ulid();
    expect(id).toHaveLength(26);
    expect(isUlid(id)).toBe(true);
  });

  it('sorts lexicographically by creation time', () => {
    const earlier = ulid(1_700_000_000_000);
    const later = ulid(1_700_000_001_000);
    expect(earlier < later).toBe(true);
  });

  it('does not collide across a batch', () => {
    const ids = new Set(Array.from({ length: 1000 }, () => ulid()));
    expect(ids.size).toBe(1000);
  });
});

describe('orderNo', () => {
  it('uses the Buddhist-era year and the Bangkok-local month', () => {
    // 2026-08-31T17:00Z is already September in Bangkok. พ.ศ. 2569 -> "69".
    expect(orderNo(new Date('2026-08-31T17:00:00.000Z'))).toMatch(/^ORD-6909-/);
    expect(orderNo(new Date('2026-08-24T05:00:00.000Z'))).toMatch(/^ORD-6908-/);
  });

  it('matches the documented shape', () => {
    expect(isOrderNo(orderNo())).toBe(true);
    expect(isOrderNo('ORD-6908-ABC')).toBe(false);
  });
});
