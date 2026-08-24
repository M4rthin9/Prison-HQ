# Deferred / out of scope

Anything discovered but not built, plus the decisions that shape later phases.

## Decisions (confirmed 2026-08-24)

| #   | Decision             | Resolution                                                                                                                                                                                                                             | Lands in                          |
| --- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| 1   | Admin authentication | **Username + password** (Argon2id), session JWT in KV. `users.username TEXT UNIQUE NULL` + `password_hash TEXT NULL` — NULL for relatives, who auth via LINE. No email column. SSO/DOC IdP deferred behind an `auth.provider` setting. | Phase 1 (columns), Phase 2 (flow) |
| 2   | Payment verification | **Manual admin confirmation** is the launch path. `SlipVerifier` interface with a `ManualVerifier` impl; aggregator API drops in later. `payments.trans_ref UNIQUE` enforced regardless.                                               | Phase 6                           |
| 3   | Inmate master data   | **Manual entry** in this admin. CSV import in Phase 4. `inmate_code` is the natural key so a future DOC sync can upsert on it. No live integration in v1.                                                                              | Phase 1 / 4                       |
| 4   | Deposit settlement   | **Record-only.** Records intent + evidence, tracks `pending → checking → completed`. Funds moved out-of-band by prison finance. No inmate account balance table in v1.                                                                 | Phase 7                           |
| 5   | Multi-prison rollout | **HQ model — both prisons live at launch.** HQ `superadmin` sees all; prison `admin`/`staff` scoped via `user_prisons`. Scoping tests run against both prisons from Phase 2.                                                           | Phase 2                           |
| 6   | Order delivery       | **Delivered to the inmate by ward staff.** `preparing → delivered` is a staff action stamping `delivered_at` + `delivered_by`. No pickup flow.                                                                                         | Phase 6                           |
| 7   | Data retention       | Letter `body_text` + images: **180 days** after `dispatched_at`, then hard-delete R2 objects and body, keep the row for reporting. Payment slips: **1 year** after `verified_at`. `audit_log`: **3 years**. Purge via Cron Trigger.    | Phase 9 / 13                      |

## Deferred items

| Item                                                                     | Why deferred                                                                                                    | Revisit        |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | -------------- |
| `orders.delivered_by` column                                             | Not in §4 of PLAN.md; required by decision #6.                                                                  | Phase 1        |
| Admin password reset                                                     | No contact channel exists — usernames carry no email. Needs a decision (staff phone? superadmin-issued reset?). | Before Phase 2 |
| PDPA consent copy + lawful basis for relatives                           | Not covered in PLAN.md. Correctional-context personal data.                                                     | Before Phase 5 |
| LINE channel provisioning (LIFF ID, channel secret, Messaging API token) | External prerequisite; stubbed in `.dev.vars.example`.                                                          | Before Phase 5 |
| DOC identity SSO                                                         | Decision #1 chose local auth for v1.                                                                            | Post-launch    |
| Slip verification aggregator integration                                 | Decision #2 chose manual.                                                                                       | Post-launch    |
| Inmate account balance integration                                       | Decision #4 chose record-only.                                                                                  | Post-launch    |

## Phase 1 — schema notes

Columns and constraints that go beyond the §4 sketch, and why:

| Change                                                                   | Reason                                                                                                                                                                              |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `orders.delivered_by`, `.cancelled_at`, `.cancel_reason`                 | Decision #6: delivery is a staff action, so a delivered order names its actor. A `CHECK` ties `delivered_at` and `delivered_by` together.                                           |
| `payments.user_id`, `.prison_id`, `.rail`                                | §5.11 filters the ledger by เรือนจำ, and scoping needs `prison_id` on the row itself. `rail` records which PromptPay rail generated the QR.                                         |
| `deposits.rejection_reason`                                              | `rejected` is meaningless without one; enforced by `CHECK`.                                                                                                                         |
| `letters.failure_reason`, `letter_packages`/`letters`.`updated_at`       | Print failures need a cause, and every mutable row needs `updated_at`.                                                                                                              |
| `deposit_cards UNIQUE(user_id, inmate_id)`                               | One card per relative↔inmate pair.                                                                                                                                                  |
| `settings.id` + two partial unique indexes                               | SQLite treats NULLs as distinct in a UNIQUE, so `UNIQUE(key, prison_id)` would allow duplicate global rows. Split into `WHERE prison_id IS NULL` and `WHERE prison_id IS NOT NULL`. |
| `visit_bookings` unique index is partial (`WHERE status <> 'cancelled'`) | A plain `UNIQUE(inmate_id, visit_date, session)` would stop a relative rebooking after cancelling.                                                                                  |
| `shops.kind` values `vocational \| prison_product \| general`            | The diagram names ร้านฝึกอาชีพ / ผลิตภัณฑ์จากเรือนจำ but no enum. Added to `packages/shared/enums.ts` with Thai labels.                                                             |
| `deposit_cards.status` values `requested \| active \| revoked`           | Same: §4 has a status column with no vocabulary.                                                                                                                                    |
| No `idempotency` table                                                   | §4 marks it KV with a 24h TTL. It lives in the `IDEMPOTENCY` KV namespace, not D1.                                                                                                  |

Open items from Phase 1:

| Item                                                                            | Why                                                                                                                     | Revisit        |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------- |
| Seeded `password_hash` is the literal `SEED-PLACEHOLDER-NO-LOGIN-UNTIL-PHASE-2` | No Argon2id yet, and no login route that would accept it. Phase 2 must reseed real hashes before any admin login ships. | Phase 2        |
| Order number uses the **Buddhist-era** two-digit year (`ORD-6908-…`)            | Matches the `xxx/68` convention in the report spec; confirm before order numbers reach real users.                      | Before Phase 6 |
| แดน 9 at Klong Prem has no visit slot                                           | The matrix in §5.8 never lists zone 9. Seeded as-is; confirm it is intentional and not a gap in the source table.       | Before Phase 8 |
| Settings keys are literal strings in the seed                                   | The typed registry (`packages/shared/settings.ts`) is Phase 3 work; these rows are the data it will validate.           | Phase 3        |
