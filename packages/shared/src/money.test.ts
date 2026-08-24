import { describe, expect, it } from 'vitest';
import {
  bahtInputToSatangSchema,
  bahtToSatang,
  formatSatang,
  formatSatangTHB,
  multiplySatang,
  satangToBaht,
  sumSatang
} from './money.js';

describe('bahtToSatang', () => {
  it('converts without float drift', () => {
    expect(bahtToSatang(19.99)).toBe(1999);
    expect(bahtToSatang(0.1)).toBe(10);
    expect(bahtToSatang(1234.56)).toBe(123456);
    expect(bahtToSatang(0)).toBe(0);
  });

  it('rejects non-finite input', () => {
    expect(() => bahtToSatang(Number.NaN)).toThrow(TypeError);
  });
});

describe('formatSatang', () => {
  it('formats with grouping and two decimals', () => {
    expect(formatSatang(123450)).toBe('1,234.50');
    expect(formatSatang(5)).toBe('0.05');
    expect(formatSatang(0)).toBe('0.00');
    expect(formatSatang(-2550)).toBe('-25.50');
  });

  it('prefixes the baht symbol', () => {
    expect(formatSatangTHB(10000)).toBe('฿100.00');
  });

  it('refuses a non-integer, which would mean baht leaked into storage', () => {
    expect(() => formatSatang(12.5)).toThrow(TypeError);
  });
});

describe('arithmetic', () => {
  it('sums and multiplies as integers', () => {
    expect(sumSatang([1999, 1, 100])).toBe(2100);
    expect(multiplySatang(1999, 3)).toBe(5997);
  });

  it('rejects fractional quantities', () => {
    expect(() => multiplySatang(1999, 1.5)).toThrow(TypeError);
  });

  it('round-trips through baht for display', () => {
    expect(satangToBaht(123456)).toBe(1234.56);
  });
});

describe('bahtInputToSatangSchema', () => {
  it('transforms admin form baht into satang', () => {
    expect(bahtInputToSatangSchema.parse(19.99)).toBe(1999);
  });

  it('rejects more than two decimal places instead of silently rounding', () => {
    expect(bahtInputToSatangSchema.safeParse(19.999).success).toBe(false);
  });

  it('rejects negative prices', () => {
    expect(bahtInputToSatangSchema.safeParse(-1).success).toBe(false);
  });
});
