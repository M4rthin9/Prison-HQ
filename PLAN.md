# ศูนย์บริการระบบโปรแกรมจำหน่ายสินค้าเรือนจำ — Claude Code Build Brief

> Paste this whole file into Claude Code as the project brief (or save it as `PLAN.md` at repo root and tell Claude Code: _"Read PLAN.md. Confirm the open decisions, then execute Phase 0 only."_).

---

## 0. How to use this brief (rules for Claude Code)

1. **Execute one phase at a time.** After each phase: stop, list what was built, list what was skipped, and wait for approval before starting the next phase.
2. **Do not scope-creep.** If a phase description doesn't mention it, don't build it. Note it in a `DEFERRED.md` instead.
3. **Migrations are forward-only.** Every schema change is a new numbered file in `migrations/`. Never edit a migration that has been applied.
4. **No secrets in the repo.** Everything goes through `wrangler secret` / `.dev.vars` (gitignored). Commit a `.dev.vars.example`.
5. **Every phase ships runnable.** `pnpm dev` must work and `pnpm test` must pass at the end of each phase.
6. **Write the migration + seed data before the API, and the API before the UI.** Never mock an API you're about to build in the same phase.
7. **All user-facing strings are Thai.** Code identifiers, table names, and comments are English. No mixed-language identifiers.
8. **Ask before inventing business rules.** If the spec is ambiguous (e.g. what happens to a booking when a visit day is cancelled), stop and ask — do not guess.

---

## 1. Product summary

A Thai Department of Corrections commissary and family-services platform. Two surfaces over one API:

| Surface                            | Audience                            | Delivery                                           |
| ---------------------------------- | ----------------------------------- | -------------------------------------------------- |
| **LIFF app** (`apps/liff`)         | Inmates' relatives (ญาติผู้ต้องขัง) | LINE LIFF inside a LINE Official Account rich menu |
| **Admin dashboard** (`apps/admin`) | Prison staff, HQ admins             | Web SPA, desktop-first                             |
| **API** (`apps/api`)               | Both                                | Cloudflare Worker                                  |

Seven business domains: **การขายสินค้า** (commissary orders), **การฝากเงิน** (money deposits to inmate accounts), **การจองเยี่ยมผู้ต้องขัง** (visit booking), **จดหมายอิเล็กทรอนิกส์ / Domimail** (e-letters both directions), **ข่าวสาร** (news), **การชำระเงิน** (payments ledger), **รายงาน** (XLSX reports).

---

## 2. Stack (fixed — do not substitute)

- **Runtime:** Cloudflare Workers
- **DB:** Cloudflare D1 (SQLite). Use raw SQL via a thin query helper — no heavy ORM.
- **Cache/session:** Workers KV
- **File storage:** R2 for payment slips and letter scans (private, served via signed Worker route). ImageKit for product/news images (public CDN).
- **API:** Hono + Zod validation, deployed as one Worker
- **Admin:** Svelte 5 (runes) SPA + Tailwind v4 + ECharts, on Cloudflare Pages
- **LIFF:** SvelteKit (`adapter-cloudflare`) — SSR for catalog/news pages, client-side for cart/checkout
- **Monorepo:** pnpm workspaces + Turborepo. Shared `packages/shared` (Zod schemas, TS types, money utils, PromptPay utils) and `packages/ui`.
- **Tests:** Vitest + `@cloudflare/vitest-pool-workers` for API, Playwright for one happy-path E2E per surface.
- **Fonts:** Anuphan (Thai), Inter (Latin).

Everything must stay inside Cloudflare free-tier limits where possible; flag anything that won't (e.g. R2 egress, D1 row reads on report queries).

---

## 3. Non-negotiable conventions

These are the things that get built wrong by default. Enforce them in code review and in `CLAUDE.md`.

### Money

- **All money is an integer in satang** (`amount_satang INTEGER NOT NULL`). Never float, never Decimal, never store baht.
- One conversion boundary: `satang → display` at render time only. Helpers live in `packages/shared/money.ts`.
- Column names always end in `_satang` so a stray baht value is visible in review.

### Time

- Store UTC ISO-8601 strings. Display and **bucket** in `Asia/Bangkok` (+07:00, no DST).
- Report month/day boundaries, shop opening-hours checks, and visit-date validation all use Bangkok local dates. A naive `date(created_at)` in SQL is a bug — use `date(created_at, '+7 hours')`.
- Display dates in Thai Buddhist Era (พ.ศ. = CE + 543). Store CE. The report spec's `xxx/68` means fiscal/reference year พ.ศ. 2568.

### Prison scoping (แดน)

- **แดน** = _zone/ward_ inside a prison. Model it as `zones`, label it `แดน` in UI. A prison has N zones (Klong Prem has ~10 per the visit schedule).
- Almost every row is scoped by `prison_id` and most by `zone_id`. Every admin query must be filtered by the caller's permitted prisons. Build this as one reusable `scopeToPrisons(query, user)` helper, not as a filter copy-pasted per endpoint.
- Cross-prison data leakage is the top security risk here. Write a test that asserts a Prison-A admin gets 404 (not 403) on a Prison-B order.

### PromptPay / payment proof

- Order and top-up QR codes are **dynamic PromptPay payloads**. Bill-payment uses tag-30, credit-transfer uses tag-29 — these are different rails; pick per merchant config and don't mix them.
- **A slip's mini-QR payload is unsigned plaintext. It is NOT proof of payment.** Do not treat a decoded slip as verification.
- Correct reconciliation path: extract `transRef` → store it with a **UNIQUE constraint** → verify against the bank/PromptPay verification API (or manual admin confirmation) → mark paid. The unique constraint is what prevents one slip being reused across many orders.
- Slip upload is _evidence for a human reviewer_, not an auto-approve trigger, unless verification API returns success.

### IDs and idempotency

- Primary keys: ULID (sortable, no coordination). Public-facing order numbers are separate, human-readable: `ORD-YYMM-XXXXX`.
- Every mutating endpoint that a phone might retry (checkout, booking, deposit submit) accepts an `Idempotency-Key` header backed by a KV entry.

### Status enums

Define once in `packages/shared/enums.ts`. No free-text status columns.

- `order.status`: `pending_payment | paid | preparing | delivered | cancelled`
- `payment.status`: `pending | verifying | succeeded | failed | refunded`
- `deposit.status`: `pending | checking | completed | rejected`
- `letter.status`: `queued | printed | dispatched | failed`
- `booking.status`: `booked | confirmed | cancelled | checked_in | no_show`

---

## 4. Data model (D1)

Build this in Phase 1. Names are indicative; keep them.

```
prisons          id, name_th, name_en, address, zone_count, phone, is_active
zones            id, prison_id, number, name_th, is_active            -- แดน
work_units       id, prison_id, name_th                               -- กองงาน/หน่วยงาน

users            id, line_user_id UNIQUE, display_name, full_name, phone,
                 role(relative|staff|admin|superadmin), is_active
user_prisons     user_id, prison_id                                   -- admin scoping
inmates          id, prison_id, zone_id, work_unit_id, inmate_code UNIQUE,
                 prefix, first_name, last_name, is_active
user_inmates     user_id, inmate_id, relationship_th, verified_at, verified_by

shops            id, prison_id, zone_id NULL, name_th, kind, is_active
categories       id, name_th, sort_order, is_active
products         id, shop_id, category_id, sku, name_th, description,
                 price_satang, unit_th, image_url,
                 kind(handicraft|food_beverage), is_active

orders           id, order_no UNIQUE, user_id, inmate_id, prison_id, zone_id,
                 shop_id, subtotal_satang, fee_satang, total_satang,
                 status, note, created_at, paid_at, delivered_at
order_items      id, order_id, product_id, name_snapshot, unit_th,
                 unit_price_satang, qty, line_total_satang

payments         id, kind(order|deposit|letter_package), ref_id,
                 amount_satang, method(promptpay|bank_transfer),
                 qr_payload, trans_ref UNIQUE NULL, slip_r2_key,
                 status, submitted_at, verified_at, verified_by, failure_reason

deposits         id, user_id, inmate_id, prison_id, zone_id, amount_satang,
                 depositor_name, deposit_card_no, status, note,
                 created_at, checked_at, completed_at, handled_by
deposit_cards    id, user_id, inmate_id, card_no UNIQUE, status, issued_at

visit_rules      id, prison_id, day_of_week(1-5), session(am|pm),
                 zone_id, capacity, is_active                          -- weekly matrix
visit_blackouts  id, prison_id, date, reason_th
visit_bookings   id, user_id, inmate_id, prison_id, zone_id, visit_date,
                 session, round_no, time_slot, contact_phone, contact_line_id,
                 status, created_at
                 UNIQUE(inmate_id, visit_date, session)

letter_packages  id, service(to_prison|to_home), name_th, price_satang,
                 quota_letters, is_active
letter_credits   id, user_id, inmate_id, service, balance_letters
letter_credit_tx id, credit_id, delta, reason, payment_id, created_at
letters          id, direction(to_prison|to_home), sender_user_id NULL,
                 sender_inmate_id NULL, recipient_inmate_id NULL,
                 recipient_user_id NULL, prison_id, zone_id, body_text,
                 status, queued_at, printed_at, printed_by,
                 dispatched_at, tracking_note
letter_images    id, letter_id, r2_key, sort_order

news             id, title_th, body_html, cover_image_url,
                 published_at, is_published, created_by

settings         key, prison_id NULL, value_json, updated_at, updated_by
audit_log        id, actor_user_id, action, entity, entity_id,
                 before_json, after_json, ip, created_at
idempotency      key, response_json, created_at   (KV, 24h TTL)
```

**Settings registry pattern:** one `settings` table, one typed registry in `packages/shared/settings.ts` declaring `key → { zodSchema, default, scope: 'global'|'prison', label_th }`. Admin settings UI renders from the registry — adding a setting means adding one registry entry, not a migration and a form.

Registry entries needed at minimum:

- `shop.service_hours` → `{ days: [1..5], open: "01:00", close: "22:30" }` (per diagram: จันทร์–ศุกร์ 01:00–22:30)
- `visit.rounds_per_session`, `visit.default_capacity`, `visit.booking_lead_days`, `visit.cancel_cutoff_hours`
- `letter.packages_enabled`, `letter.max_body_chars`, `letter.max_images`
- `payment.promptpay_target`, `payment.rail` (`tag29|tag30`), `payment.slip_required`
- `notify.line_channel_enabled`

---

## 5. Module specs (from the diagram)

Each admin module follows the same shape: **List (with filters + pagination) → Detail → Actions**. Build a generic `DataTable` + `FilterBar` in `packages/ui` in Phase 3 and reuse it everywhere — do not hand-roll seven tables.

### 5.1 เรือนจำ (Prisons)

List → detail: ชื่อ, ที่อยู่, จำนวนแดน. Seed: Klong Prem Central Prison (กรุงเทพฯ), Bang Kwang Central Prison (นนทบุรี). Zones are managed inside the prison detail page.

### 5.2 ร้านค้า (Shops)

Fields: ชื่อร้าน, เรือนจำ, แดน. Real examples to seed: ร้านฝ่ายผักฯ, ร้านพวงหรีดแบ่งปัน. Shop service hours come from the settings registry (global default, per-prison override).

### 5.3 หมวดหมู่สินค้า (Categories)

ชื่อ (e.g. ขนม, น้ำ), สถานะ Active. Sortable.

### 5.4 สินค้า (Products)

List filters: by category. Fields: หมวดหมู่, รหัสสินค้า, ชื่อสินค้า, ราคา, หน่วย, รูปภาพ, ร้านค้า, ประเภท (สินค้าหัตถกรรม / อาหาร&เครื่องดื่ม), สถานะ (เปิดใช้งาน / ปิดการใช้งาน).
Image upload → ImageKit, store URL. Price entered in baht in the UI, converted to satang at the API boundary with a Zod transform.

### 5.5 คำสั่งซื้อ (Orders)

List: ตัวกรองตามวันที่, pagination. Columns: ลำดับ, วันที่, หมายเลขคำสั่งซื้อ, จำนวนเงิน, รายละเอียด, สถานะการชำระเงิน, วันที่ชำระเงิน, สลิป.
Detail: same fields + line items + slip image viewer + status transitions + audit trail.

### 5.6 ผู้ใช้งาน (Users)

List: ญาติผู้ต้องขัง and แอดมิน. Detail: ชื่อ-นามสกุล, ความสัมพันธ์, ผู้ต้องขัง.
Three sub-panels on the user detail page:

- **รายละเอียดผู้ต้องขัง** — ชื่อ, รหัสผู้ต้องขัง, แดน, กองงาน/หน่วยงาน
- **ประวัติการฝากเงิน** — deposit history list
- **ประวัติการเติมแพคเกจคูปองจดหมายอิเล็กทรอนิกส์** — coupon top-up history, split by บริการจดหมายถึงเรือนจำ / บริการจดหมายกลับบ้าน

### 5.7 การฝากเงิน (Deposits)

List: วันที่, จำนวนเงิน, ชื่อผู้ฝาก, ผู้ต้องขัง (ชื่อผู้รับ).
Detail + status update: `pending → checking (กำลังตรวจสอบ) → completed (เสร็จสิ้น)`. Status changes are audited with actor + timestamp. Deposit card registration (ลงทะเบียนทำบัตรฝากเงิน) is a prerequisite flow on the LIFF side.

### 5.8 การจองเยี่ยมผู้ต้องขัง (Visit booking)

Booking fields: ชื่อ, วันที่ต้องการเยี่ยม, รอบ, เวลา, เบอร์มือถือญาติ, LINE ID ญาติ.

**The weekly zone matrix is the core rule.** Per the settings page:

| วัน      | เช้า (แดน) | บ่าย (แดน) |
| -------- | ---------- | ---------- |
| จันทร์   | 6          | 3, 10      |
| อังคาร   | 4, 8       | 1, 7       |
| พุธ      | 2, 5       | 6          |
| พฤหัสบดี | 3, 10      | 4, 8       |
| ศุกร์    | 1, 7       | 2, 5       |

Rules to enforce server-side (not just in the date picker):

- The requested date's weekday + session must include the inmate's แดน, else reject with a Thai error naming the next valid date.
- Per-slot **capacity** (the "Capability" field in the settings diagram) caps confirmed bookings. Enforce with a transactional count check, not an optimistic read.
- One booking per inmate per date per session (DB unique constraint).
- Blackout dates (public holidays, lockdowns) override the matrix.
- The matrix is **editable per prison** in Settings — do not hardcode the table above outside the seed.

### 5.9 จดหมายอิเล็กทรอนิกส์ / Domimail (E-letters)

List filters: ตัวกรองตามวันที่, สถานะ (พิมพ์แล้ว / รอพิมพ์). Columns: ผู้ส่ง, เบอร์โทร, ผู้รับ, เขตเรือนจำ, พิมพ์.
Detail: เนื้อหา, รูปภาพ, ผู้ส่ง, ผู้รับ, เรือนจำ, แดน.
**แบบฟอร์มตอบกลับ (แบบจดหมายสแกน)** — a reply form that generates a scannable printed letter form for the inmate's handwritten reply, which is later scanned back in as a `to_home` letter.

Print workflow: staff selects a batch → generates a print-ready PDF (A4, Anuphan embedded, one letter per page with header showing แดน + รหัสผู้ต้องขัง for sorting) → marking as printed is a **batch action** that stamps `printed_at`/`printed_by`. Never let a letter be silently double-printed; reprinting requires a reason logged to audit.

Coupon economics (from Settings): **บริการจดหมายถึงเรือนจำ 100 บาท = ญาติส่งได้ 10 ฉบับ**, **บริการจดหมายกลับบ้าน 100 บาท = ผู้ต้องขังส่งได้ 10 ฉบับ**. The two balances are **separate counters** — never pool them. Debit on successful queue, refund the credit if the letter fails to print.

### 5.10 ข่าวสาร (News)

Create/edit: หัวข้อบทความ, วันที่, เนื้อหาบทความ, รูปภาพ. Draft/published states. Renders in LIFF news list + detail.

### 5.11 การชำระเงิน (Payments)

Summary tiles: ยอดเงินที่ได้รับทั้งหมด, ยอดเงินที่รอดำเนินการทั้งหมด.
List: วันที่, จำนวนเงิน, ประเภท (คำสั่งซื้อ / จดหมายอิเล็กทรอนิกส์ / การฝากเงิน), สถานะ.
Filters: วันที่, สถานะ, เรือนจำ.
This is a **read model over the `payments` table** — one ledger, three sources. Do not build three separate payment tables.

### 5.12 แดชบอร์ด (Dashboard)

Header: ข้อมูลสำคัญแบบสรุป, ภาพรวม ณ ปัจจุบัน, **selectable historical date range**. Four panels:

- **หน้าสรุปคำสั่งซื้อ** — จำนวนคำสั่งซื้อทั้งหมดในช่วงเวลาที่เลือก, ยอดขายรวม, จำนวนคำสั่งซื้อที่ยังไม่จัดการ, ยอดที่จัดส่งสำเร็จแล้ว
- **หน้าสรุปการเยี่ยม** — จำนวนการจองเยี่ยม, สถานะของการเยี่ยม
- **แดชบอร์ดจดหมายอิเล็กทรอนิกส์ (Domimail)** — จดหมายถึงเรือนจำ (รอพิมพ์/พิมพ์แล้ว), จดหมายกลับบ้าน (รอพิมพ์/พิมพ์แล้ว), รายการส่งออก (ยังไม่ส่ง/ส่งแล้ว)
- **แดชบอร์ดการฝากเงิน** — ยอดเงินฝากรวมทั้งหมดของเรือนจำ (pending/completed), ยอดฝากต่อแดน

Each panel = one aggregate endpoint returning pre-bucketed numbers. Never ship raw rows to the browser for charting. Cache aggregates in KV with a 60s TTL keyed by `prison + range`.

### 5.13 รายงาน (Reports) — all export XLSX

1. **รายงานการขาย** — ลำดับ, วันที่, หมายเลขคำสั่งซื้อ, จำนวนเงิน, สถานะการชำระเงิน, วันที่ชำระเงิน, สลิป
2. **สรุปการขาย** — ลำดับ, วันที่, สินค้า, รายละเอียด, จำนวน, ราคา, รวม, ผู้ส่ง, เบอร์โทร, ผู้รับ, เขตเรือนจำ, รหัส, หมายเหตุ
3. **รายงานสินค้าที่มีการขาย** — grouped by product, e.g. `ชิฟฟ่อนเค้ก (50072)` → rows of `นข. xx xx แดน 1 กองงาน xxx/68` with จำนวน, ราคา, รวม
4. **รายงานการเยี่ยม** — เข้าเยี่ยม, per เรือนจำ / per แดน, per เดือน, ปี
5. **รายงานจดหมายอิเล็กทรอนิกส์** — จดหมายเข้า-ออก, per เรือนจำ / per แดน, per เดือน, ปี
6. **รายงานการชำระเงิน** — สำเร็จ / ไม่สำเร็จ, per เรือนจำ, per เดือน, ปี
7. **รายงานสรุปยอดการฝากเงิน** — per เรือนจำ, per เดือน, ปี

Implementation notes: generate with SheetJS in the Worker. Thai headers, frozen header row, `#,##0.00` for baht columns, column widths set explicitly (Thai text is wide). Slip column is a hyperlink to the signed R2 URL, not an embedded image. Stream large exports; if a report can exceed ~50k rows, paginate the query and warn the user rather than OOM the Worker.

### 5.14 การตั้งค่า (Settings)

Three groups, all backed by the settings registry: **การตั้งค่าร้านค้า** (service hours), **การตั้งค่าการเยี่ยม** (the weekly matrix + capacity), **การตั้งค่าจดหมายอิเล็กทรอนิกส์** (coupon packages + prices).

### 5.15 LIFF flow (กระบวนการเข้าใช้งาน)

```
เปิดแอป LINE → LINE OA rich menu → LIFF opens → menu:
  ร้านค้า        → shop select (ร้านฝึกอาชีพ / ผลิตภัณฑ์จากเรือนจำ)
                 → catalog → เพิ่มสินค้าไปยังรถเข็น → cart → ชำระเงิน
                 → PromptPay QR (Save QR Code) → poll/confirm → เสร็จสิ้น | ยังไม่สำเร็จ
  จองเยี่ยม      → pick inmate → date (matrix-filtered) → รอบ/เวลา → confirm
  การฝากเงิน     → ลงทะเบียนทำบัตรฝากเงิน → ยืนยันการฝากเงิน → QR → slip upload
  จดหมาย         → เติมเงิน (buy coupon package) → ส่งจดหมาย → อ่านจดหมายจากผู้ต้องขัง
  ข่าวสาร / เกี่ยวกับเรา / ติดต่อเรา
  ประวัติการสั่งซื้อ → รายละเอียดคำสั่งซื้อ
```

Auth: LIFF `getIDToken()` → verify server-side against LINE's endpoint → issue a short-lived session JWT in an httpOnly cookie. **Never trust `getProfile()` client-side data as identity.**

---

## 6. Phases

### Phase 0 — Foundation

**Build:** pnpm+Turborepo monorepo (`apps/api`, `apps/admin`, `apps/liff`, `packages/shared`, `packages/ui`). Wrangler config with D1/KV/R2 bindings for `dev`/`staging`/`prod`. Hono app with `/health`. Vitest + Playwright configured. ESLint/Prettier. `CLAUDE.md` capturing §3 conventions. GitHub Actions: lint → typecheck → test → deploy on `main`.
**Done when:** `pnpm dev` runs all three apps locally; `/health` returns `{ok:true, db:"up"}`; CI green on an empty PR.

### Phase 1 — Schema, migrations, seed

**Build:** every table in §4 as numbered migrations, with indexes on all FK + all `(prison_id, created_at)` filter paths. Typed query helpers. Seed script: 2 prisons, 10 zones for Klong Prem, work units, 3 shops, 5 categories, ~30 products, 20 inmates, 10 relative users, the visit matrix from §5.8, 2 letter packages, and 60 days of synthetic orders/deposits/letters/bookings so dashboards and reports have something to render.
**Done when:** `pnpm db:reset && pnpm db:seed` produces a queryable local D1; a schema doc is generated into `docs/schema.md`.

### Phase 2 — Auth, roles, prison scoping

**Build:** LINE Login/LIFF token verification; admin login (email+password with Argon2, or LINE — see open decisions); session JWT in KV; RBAC middleware (`relative | staff | admin | superadmin`); `scopeToPrisons()` helper; audit log writer; rate limiting on auth routes.
**Done when:** the cross-prison leakage test passes: a Prison-A staff token gets 404 on every Prison-B entity across all list and detail endpoints.

### Phase 3 — Admin shell + master data

**Build:** admin SPA shell (Thai nav mirroring the diagram's top-level modules), `DataTable`/`FilterBar`/`FormField` in `packages/ui`, the settings registry + generic settings UI, and CRUD for เรือนจำ, แดน, ร้านค้า, หมวดหมู่สินค้า, สินค้า (with ImageKit upload).
**Done when:** an admin can create a prison → zone → shop → category → product end-to-end in the browser, and the shop's service hours are editable.

### Phase 4 — Users & inmates

**Build:** ผู้ใช้งาน list/detail, inmate records, the `user_inmates` relationship link with staff verification, and the three sub-panels on the user detail page (deposit history, coupon top-up history, inmate details).
**Done when:** a staff user can verify a relative↔inmate link, and unverified relatives cannot transact against that inmate.

### Phase 5 — LIFF storefront + cart

**Build:** LIFF bootstrap and session, shop picker, catalog with category filter, product detail, cart (client state, server-recomputed totals on submit), and order creation in `pending_payment`. Enforce shop service hours and product `is_active` **server-side** at order creation.
**Done when:** a seeded LINE user can place an unpaid order from the LIFF app; totals are recomputed server-side and a tampered client price is rejected.

### Phase 6 — Payments ledger, PromptPay, reconciliation

**Build:** `payments` ledger; dynamic PromptPay QR generation (correct rail per config); Save-QR-Code on LIFF; slip upload to R2 with a signed-view route; slip mini-QR `transRef` extraction with the UNIQUE constraint; verification path (API if available, else admin manual confirm); admin คำสั่งซื้อ list/detail with status transitions; การชำระเงิน ledger screen with its two summary tiles and filters; idempotency keys on checkout.
**Done when:** replaying the same slip against a second order fails on the unique constraint with a clear Thai error, and no code path marks an order paid from an unverified slip alone.

### Phase 7 — การฝากเงิน (Deposits)

**Build:** LIFF deposit-card registration + deposit submission (amount, inmate, slip); admin deposit list/detail with the `pending → checking → completed` workflow and rejection reasons; deposit history on the user detail page.
**Done when:** a deposit moves through all three states with full audit trail, and rejections notify the depositor.

### Phase 8 — การจองเยี่ยม (Visit booking)

**Build:** the visit-rule matrix editor in Settings (per prison), blackout dates, LIFF booking flow with a date picker that only offers valid dates for that inmate's แดน, transactional capacity enforcement, admin booking list with status management and check-in.
**Done when:** an over-capacity concurrent booking attempt is rejected (write a concurrency test), and booking for a เยี่ยม day that doesn't serve the inmate's แดน is impossible via API even with a crafted request.

### Phase 9 — Domimail (E-letters)

**Build:** coupon packages + purchase (reuses the Phase 6 payment ledger), separate credit balances per service, letter composition on LIFF (text + images, char/image limits from settings), inbound letter reading, admin letter list with date/status filters, letter detail, batch print-PDF generation with Anuphan embedded, batch mark-as-printed, dispatch tracking, and the แบบฟอร์มตอบกลับ scan-back form.
**Done when:** buying a 100-baht package credits exactly 10 letters to the correct service only; a print batch produces a correctly ordered PDF and marking it printed is idempotent.

### Phase 10 — ข่าวสาร (News)

**Build:** admin news CRUD with image upload and draft/publish; LIFF news list + detail.
**Done when:** an unpublished article is invisible to the LIFF API.

### Phase 11 — แดชบอร์ด (Dashboard)

**Build:** the four aggregate endpoints in §5.12, KV caching, the date-range picker, and the ECharts panels. Charts: orders/revenue over time, bookings by status, letter pipeline funnel, deposits by แดน.
**Done when:** every dashboard panel loads in under 500ms warm, and each number is reproducible by a documented SQL query in `docs/metrics.md`.

### Phase 12 — รายงาน (Reports)

**Build:** all seven XLSX reports from §5.13 with a shared report-builder module, a common filter UI (date range, prison, zone), and async generation for large exports (job row + poll + signed download link).
**Done when:** each report matches the column list in §5.13 exactly, renders Thai text correctly in Excel and LibreOffice, and month buckets are Bangkok-local.

### Phase 13 — Notifications, hardening, launch

**Build:** LINE Messaging API push notifications (order paid, deposit completed, booking confirmed/cancelled, letter printed, letter received) with per-event opt-out; input hardening; CSP; R2 signed-URL expiry; backup/export of D1; runbook; load check on the heaviest report; accessibility pass on the admin tables; Thai copy review pass.
**Done when:** the runbook in `docs/RUNBOOK.md` lets someone else deploy, roll back, and restore.

---

## 7. Open decisions — confirm these before Phase 0

1. **Admin authentication:** LINE Login for staff too, or email+password (or SSO with an existing DOC identity system)?
2. **Payment verification:** is there a bank/PromptPay slip-verification API available (which bank/aggregator), or is admin manual confirmation the launch path?
3. **Inmate master data:** is there an existing DOC system to sync inmates from, or are inmates entered manually in this admin?
4. **Deposit settlement:** does this system only _record_ deposits, with actual funds moved by prison finance staff out-of-band, or does it integrate with an inmate-account balance system?
5. **Multi-prison rollout:** is v1 Klong Prem only (with schema ready for more), or both prisons live at launch?
6. **Delivery model for orders:** are goods delivered to the inmate by ward staff (so "จัดส่งสำเร็จ" is a staff action), or picked up? This determines the order-status transitions in Phase 6.
7. **Data retention:** how long are letter contents and payment slips retained? This is sensitive personal data in a correctional context — it needs a stated policy before Phase 9.

---

## 8. First command to Claude Code

> Read `PLAN.md`. Do not write any code yet. Reply with: (a) your answers/assumptions for the seven open decisions in §7, flagging which ones actually block Phase 0, and (b) the exact file tree you intend to create in Phase 0. Wait for my approval.
