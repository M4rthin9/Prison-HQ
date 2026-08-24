# ศูนย์บริการระบบโปรแกรมจำหน่ายสินค้าเรือนจำ — Conventions

`PLAN.md` is the build brief. This file is the enforced subset: the things that get
built wrong by default. Violations are review blockers.

## Process

- One phase at a time. After each phase: stop, list built / skipped, wait for approval.
- No scope creep. Anything out of phase goes in `DEFERRED.md`.
- Migrations are forward-only. New numbered file in `migrations/`. Never edit an applied one.
- No secrets in the repo. Use `wrangler secret` / `.dev.vars` (gitignored). Keep `.dev.vars.example` current.
- Every phase ships runnable: `pnpm dev` works, `pnpm test` passes.
- Migration + seed before API; API before UI. Never mock an API you are about to build.
- Ask before inventing business rules.

## Money

- All money is `INTEGER` **satang**. Never float, never Decimal, never store baht.
- Every money column and field name ends in `_satang`.
- One conversion boundary: satang → display at render time. Helpers in `packages/shared/src/money.ts`.
- Baht entered in a form is converted to satang at the API boundary via a Zod transform.

## Time

- Store UTC ISO-8601. Display and **bucket** in `Asia/Bangkok` (+07:00, no DST).
- `date(created_at)` in SQL is a bug. Use `date(created_at, '+7 hours')`.
- Display years in พ.ศ. (CE + 543). Store CE.

## Language

- All user-facing strings are Thai. Identifiers, table names, comments are English.
- No mixed-language identifiers.

## Prison scoping (แดน)

- **แดน** = zone. Table `zones`, UI label `แดน`.
- Rows are scoped by `prison_id`, most also by `zone_id`.
- Every admin query goes through the single `scopeToPrisons(query, user)` helper. Never copy-paste the filter.
- Out-of-scope entities return **404, not 403**. Cross-prison leakage is the top security risk.

## IDs and idempotency

- Primary keys are ULID. Public order numbers are separate: `ORD-YYMM-XXXXX`.
- Retryable mutating endpoints (checkout, booking, deposit submit) require an `Idempotency-Key`
  header backed by KV (24h TTL).

## Payments

- Order/top-up QR codes are dynamic PromptPay payloads. Bill payment = tag-30, credit transfer = tag-29.
  Different rails — pick per merchant config, never mix.
- **A slip's mini-QR payload is unsigned plaintext and is NOT proof of payment.**
- Path: extract `transRef` → store with UNIQUE constraint → verify (API or admin manual) → mark paid.
- Slip upload is evidence for a human reviewer. No code path may mark an order paid from a slip alone.

## Status enums

Declared once in `packages/shared/src/enums.ts`. No free-text status columns.

## Stack (fixed)

Cloudflare Workers · D1 (raw SQL, thin helper, no heavy ORM) · KV · R2 (private, signed Worker route)
· ImageKit (public images) · Hono + Zod · Svelte 5 runes only (`$state/$derived/$props/$effect`;
never `$:` or `export let`) · Tailwind v4 · ECharts · SvelteKit `adapter-cloudflare` for LIFF
· Vitest + `@cloudflare/vitest-pool-workers` · Playwright · Anuphan + Inter.

## Local database

```
pnpm db:reset   # drop local D1 state, replay every migration
pnpm db:seed    # regenerate .seed.generated.sql and load it
pnpm db:docs    # regenerate docs/schema.md from the applied schema
```

Migrations live in `migrations/` and are read by both wrangler and the worker
tests, so a test can never run against a schema the deploy does not have.

## Confirmed product decisions

See `DEFERRED.md` § Decisions. Short form:
admin auth = username + password · payment verification = manual · inmates = manual entry
· deposits = record-only · both prisons live, HQ oversees all · orders delivered by ward staff
· retention: letters 180d, slips 1y, audit 3y.
