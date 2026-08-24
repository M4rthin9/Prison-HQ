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
