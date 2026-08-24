/**
 * Timestamps are stored as UTC ISO-8601 strings. Everything a human sees or that
 * a report buckets by is Asia/Bangkok (+07:00, no DST, ever).
 *
 * In SQL the equivalent is `date(created_at, '+7 hours')` — a bare
 * `date(created_at)` is a bug. Use `SQL_BANGKOK_SHIFT` so the offset is spelled
 * in exactly one place.
 */

export const BANGKOK_OFFSET_MINUTES = 7 * 60;
export const BANGKOK_OFFSET_MS = BANGKOK_OFFSET_MINUTES * 60 * 1000;
export const BANGKOK_OFFSET_SUFFIX = '+07:00';

/** Drop into D1 queries: `date(created_at, ${SQL_BANGKOK_SHIFT})`. */
export const SQL_BANGKOK_SHIFT = "'+7 hours'";

export const BUDDHIST_ERA_OFFSET = 543;

/** `YYYY-MM-DD` as understood in Bangkok local time. */
export type BangkokDate = string;

/** Weekday numbering used by `visit_rules.day_of_week`: Monday = 1 … Sunday = 7. */
export type IsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.'
] as const;

const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม'
] as const;

function toDate(input: Date | string): Date {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    throw new TypeError(`Invalid timestamp: ${String(input)}`);
  }
  return date;
}

/** Shift a UTC instant onto the Bangkok wall clock, read back via UTC getters. */
function bangkokClock(input: Date | string): Date {
  return new Date(toDate(input).getTime() + BANGKOK_OFFSET_MS);
}

/** Current instant as a UTC ISO-8601 string — the only form we store. */
export function nowIso(): string {
  return new Date().toISOString();
}

/** Bangkok-local calendar date of a UTC instant, as `YYYY-MM-DD`. */
export function toBangkokDate(input: Date | string): BangkokDate {
  return bangkokClock(input).toISOString().slice(0, 10);
}

/** Bangkok-local month bucket of a UTC instant, as `YYYY-MM`. */
export function toBangkokMonth(input: Date | string): string {
  return bangkokClock(input).toISOString().slice(0, 7);
}

/** Bangkok-local `HH:MM` of a UTC instant. */
export function toBangkokTime(input: Date | string): string {
  return bangkokClock(input).toISOString().slice(11, 16);
}

/** Bangkok-local weekday, Monday = 1 … Sunday = 7. Matches `visit_rules.day_of_week`. */
export function toBangkokWeekday(input: Date | string): IsoWeekday {
  const day = bangkokClock(input).getUTCDay();
  return (day === 0 ? 7 : day) as IsoWeekday;
}

/**
 * UTC half-open range `[start, end)` covering one Bangkok-local calendar day.
 * Use for `created_at >= ? AND created_at < ?` — never `BETWEEN`.
 */
export function bangkokDayRangeUtc(date: BangkokDate): { start: string; end: string } {
  const start = new Date(`${date}T00:00:00${BANGKOK_OFFSET_SUFFIX}`);
  if (Number.isNaN(start.getTime())) {
    throw new TypeError(`Invalid Bangkok date: ${date}`);
  }
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start: start.toISOString(), end: end.toISOString() };
}

/** UTC half-open range covering an inclusive span of Bangkok-local dates. */
export function bangkokRangeUtc(
  from: BangkokDate,
  to: BangkokDate
): { start: string; end: string } {
  return { start: bangkokDayRangeUtc(from).start, end: bangkokDayRangeUtc(to).end };
}

/** UTC half-open range covering one Bangkok-local month, `YYYY-MM`. */
export function bangkokMonthRangeUtc(month: string): { start: string; end: string } {
  const [yearPart, monthPart] = month.split('-');
  const year = Number(yearPart);
  const monthIndex = Number(monthPart);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(monthIndex) ||
    monthIndex < 1 ||
    monthIndex > 12
  ) {
    throw new TypeError(`Invalid Bangkok month: ${month}`);
  }
  const nextYear = monthIndex === 12 ? year + 1 : year;
  const nextMonth = monthIndex === 12 ? 1 : monthIndex + 1;
  const pad = (value: number) => String(value).padStart(2, '0');
  return {
    start: new Date(`${year}-${pad(monthIndex)}-01T00:00:00${BANGKOK_OFFSET_SUFFIX}`).toISOString(),
    end: new Date(`${nextYear}-${pad(nextMonth)}-01T00:00:00${BANGKOK_OFFSET_SUFFIX}`).toISOString()
  };
}

/** CE year → พ.ศ. Storage stays CE; only display converts. */
export function toBuddhistYear(ceYear: number): number {
  return ceYear + BUDDHIST_ERA_OFFSET;
}

export function fromBuddhistYear(beYear: number): number {
  return beYear - BUDDHIST_ERA_OFFSET;
}

/** Thai display date, e.g. `24 ส.ค. 2569`. */
export function formatThaiDate(input: Date | string, style: 'short' | 'full' = 'short'): string {
  const clock = bangkokClock(input);
  const monthNames = style === 'full' ? THAI_MONTHS_FULL : THAI_MONTHS_SHORT;
  const month = monthNames[clock.getUTCMonth()] ?? '';
  return `${clock.getUTCDate()} ${month} ${toBuddhistYear(clock.getUTCFullYear())}`;
}

/** Thai display date and time, e.g. `24 ส.ค. 2569 14:30 น.`. */
export function formatThaiDateTime(
  input: Date | string,
  style: 'short' | 'full' = 'short'
): string {
  return `${formatThaiDate(input, style)} ${toBangkokTime(input)} น.`;
}
