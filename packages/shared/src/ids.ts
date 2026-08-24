/**
 * Primary keys are ULIDs: sortable by creation time, generated without
 * coordination, safe to mint on the edge. Public-facing order numbers are a
 * separate, human-readable identifier — never expose the ULID to a relative.
 */

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const TIME_LEN = 10;
const RANDOM_LEN = 16;

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

function encodeTime(ms: number): string {
  let remaining = ms;
  let out = '';
  for (let i = 0; i < TIME_LEN; i += 1) {
    const mod = remaining % 32;
    out = CROCKFORD[mod] + out;
    remaining = (remaining - mod) / 32;
  }
  return out;
}

function encodeRandom(): string {
  const bytes = randomBytes(RANDOM_LEN);
  let out = '';
  for (let i = 0; i < RANDOM_LEN; i += 1) {
    out += CROCKFORD[(bytes[i] ?? 0) % 32];
  }
  return out;
}

/** Generate a 26-character ULID. */
export function ulid(seedTime: number = Date.now()): string {
  return encodeTime(seedTime) + encodeRandom();
}

const ULID_PATTERN = /^[0-9A-HJKMNP-TV-Z]{26}$/;

export function isUlid(value: unknown): value is string {
  return typeof value === 'string' && ULID_PATTERN.test(value);
}

const ORDER_NO_RANDOM_LEN = 5;
const ORDER_NO_PATTERN = /^ORD-\d{4}-[0-9A-HJKMNP-TV-Z]{5}$/;

/**
 * Human-readable order number: `ORD-YYMM-XXXXX`.
 *
 * `YY` is the Buddhist-era year, two digits (2026 CE -> 69), and `MM` is the
 * Bangkok-local month — this is the form staff already read on paperwork
 * (cf. the `xxx/68` references in the report spec). Storage everywhere else
 * stays CE.
 */
export function orderNo(now: Date = new Date(), bangkokMonth?: string): string {
  const month =
    bangkokMonth ?? new Date(now.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 7);
  const [yearPart, monthPart] = month.split('-');
  const ceYear = Number(yearPart);
  if (!Number.isInteger(ceYear) || !monthPart) {
    throw new TypeError(`Invalid Bangkok month: ${month}`);
  }
  const beYear = String((ceYear + 543) % 100).padStart(2, '0');
  const bytes = randomBytes(ORDER_NO_RANDOM_LEN);
  let suffix = '';
  for (let i = 0; i < ORDER_NO_RANDOM_LEN; i += 1) {
    suffix += CROCKFORD[(bytes[i] ?? 0) % 32];
  }
  return `ORD-${beYear}${monthPart}-${suffix}`;
}

export function isOrderNo(value: unknown): value is string {
  return typeof value === 'string' && ORDER_NO_PATTERN.test(value);
}
