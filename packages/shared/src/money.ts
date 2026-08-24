import { z } from 'zod';

/**
 * All money in this system is an integer number of satang (1 baht = 100 satang).
 * Baht never enters storage or transport. Conversion happens at exactly two
 * boundaries: form input (baht -> satang) and render (satang -> display string).
 */

export const SATANG_PER_BAHT = 100;

export type Satang = number;

/** Runtime guard for a storable money value. */
export function isSatang(value: unknown): value is Satang {
  return typeof value === 'number' && Number.isSafeInteger(value);
}

export function assertSatang(value: unknown): asserts value is Satang {
  if (!isSatang(value)) {
    throw new TypeError(`Expected an integer satang value, received: ${String(value)}`);
  }
}

/**
 * Convert a baht amount (as typed by a human, max 2 decimal places) to satang.
 * Uses string-free rounding on a scaled value to avoid float drift such as
 * 19.99 * 100 === 1998.9999999999998.
 */
export function bahtToSatang(baht: number): Satang {
  if (!Number.isFinite(baht)) {
    throw new TypeError(`Expected a finite baht amount, received: ${String(baht)}`);
  }
  return Math.round(baht * SATANG_PER_BAHT);
}

/** Convert satang to a baht number. For display and export only — never for storage. */
export function satangToBaht(satang: Satang): number {
  assertSatang(satang);
  return satang / SATANG_PER_BAHT;
}

/** Format satang as Thai baht for display, e.g. 123450 -> "1,234.50". */
export function formatSatang(satang: Satang): string {
  assertSatang(satang);
  const negative = satang < 0;
  const abs = Math.abs(satang);
  const baht = Math.trunc(abs / SATANG_PER_BAHT);
  const remainder = abs % SATANG_PER_BAHT;
  const grouped = baht.toLocaleString('en-US');
  return `${negative ? '-' : ''}${grouped}.${String(remainder).padStart(2, '0')}`;
}

/** Format satang with the Thai baht symbol, e.g. "฿1,234.50". */
export function formatSatangTHB(satang: Satang): string {
  return `฿${formatSatang(satang)}`;
}

/** Sum satang values with an integer guarantee. */
export function sumSatang(values: readonly Satang[]): Satang {
  let total = 0;
  for (const value of values) {
    assertSatang(value);
    total += value;
  }
  return total;
}

/** Multiply a unit price by an integer quantity. Both operands stay integers. */
export function multiplySatang(unitPriceSatang: Satang, qty: number): Satang {
  assertSatang(unitPriceSatang);
  if (!Number.isSafeInteger(qty) || qty < 0) {
    throw new TypeError(`Expected a non-negative integer qty, received: ${String(qty)}`);
  }
  return unitPriceSatang * qty;
}

/** Zod schema for a satang value arriving over the wire. */
export const satangSchema = z
  .number()
  .int({ error: 'จำนวนเงินต้องเป็นจำนวนเต็ม (สตางค์)' })
  .nonnegative({ error: 'จำนวนเงินต้องไม่ติดลบ' });

/**
 * Zod schema for a baht amount typed into an admin form, transformed to satang
 * at the API boundary. Rejects more than two decimal places rather than
 * silently rounding a price the operator did not intend.
 */
export const bahtInputToSatangSchema = z
  .number()
  .nonnegative({ error: 'จำนวนเงินต้องไม่ติดลบ' })
  .refine((baht) => Math.abs(baht * SATANG_PER_BAHT - Math.round(baht * SATANG_PER_BAHT)) < 1e-6, {
    error: 'จำนวนเงินมีทศนิยมได้ไม่เกิน 2 ตำแหน่ง'
  })
  .transform(bahtToSatang);
