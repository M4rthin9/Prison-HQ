import { describe, expect, it } from 'vitest';
import {
  bangkokDayRangeUtc,
  bangkokMonthRangeUtc,
  bangkokRangeUtc,
  formatThaiDate,
  formatThaiDateTime,
  toBangkokDate,
  toBangkokMonth,
  toBangkokWeekday,
  toBuddhistYear
} from './time.js';

describe('Bangkok bucketing', () => {
  it('rolls a late-evening UTC instant into the next Bangkok day', () => {
    // 2026-08-24T18:30Z is 2026-08-25 01:30 in Bangkok.
    expect(toBangkokDate('2026-08-24T18:30:00.000Z')).toBe('2026-08-25');
  });

  it('keeps a same-day instant on the same Bangkok day', () => {
    expect(toBangkokDate('2026-08-24T03:00:00.000Z')).toBe('2026-08-24');
  });

  it('rolls a month boundary', () => {
    // 2026-08-31T17:00Z is 2026-09-01 in Bangkok — a naive UTC month bucket
    // would file this sale under August.
    expect(toBangkokMonth('2026-08-31T17:00:00.000Z')).toBe('2026-09');
  });

  it('numbers weekdays Monday=1 in Bangkok local time', () => {
    // 2026-08-24 is a Monday in Bangkok.
    expect(toBangkokWeekday('2026-08-24T05:00:00.000Z')).toBe(1);
    // Still Monday-eve in UTC, already Tuesday in Bangkok.
    expect(toBangkokWeekday('2026-08-24T17:30:00.000Z')).toBe(2);
  });
});

describe('UTC ranges for Bangkok buckets', () => {
  it('produces a half-open day range starting at 17:00Z the day before', () => {
    expect(bangkokDayRangeUtc('2026-08-24')).toEqual({
      start: '2026-08-23T17:00:00.000Z',
      end: '2026-08-24T17:00:00.000Z'
    });
  });

  it('spans an inclusive date range', () => {
    expect(bangkokRangeUtc('2026-08-01', '2026-08-31')).toEqual({
      start: '2026-07-31T17:00:00.000Z',
      end: '2026-08-31T17:00:00.000Z'
    });
  });

  it('spans a month, including across a year boundary', () => {
    expect(bangkokMonthRangeUtc('2026-08')).toEqual({
      start: '2026-07-31T17:00:00.000Z',
      end: '2026-08-31T17:00:00.000Z'
    });
    expect(bangkokMonthRangeUtc('2026-12')).toEqual({
      start: '2026-11-30T17:00:00.000Z',
      end: '2026-12-31T17:00:00.000Z'
    });
  });

  it('rejects a malformed month', () => {
    expect(() => bangkokMonthRangeUtc('2026-13')).toThrow(TypeError);
  });
});

describe('Thai display', () => {
  it('renders the Buddhist era year', () => {
    expect(toBuddhistYear(2026)).toBe(2569);
    expect(formatThaiDate('2026-08-24T05:00:00.000Z')).toBe('24 ส.ค. 2569');
    expect(formatThaiDate('2026-08-24T05:00:00.000Z', 'full')).toBe('24 สิงหาคม 2569');
  });

  it('renders date and time in Bangkok local', () => {
    expect(formatThaiDateTime('2026-08-24T07:30:00.000Z')).toBe('24 ส.ค. 2569 14:30 น.');
  });
});
