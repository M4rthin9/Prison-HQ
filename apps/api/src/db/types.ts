import type {
  BookingStatus,
  DepositCardStatus,
  DepositStatus,
  LetterService,
  LetterStatus,
  OrderStatus,
  PaymentKind,
  PaymentMethod,
  PaymentRail,
  PaymentStatus,
  ProductKind,
  ShopKind,
  UserRole,
  VisitSession
} from '@prison-hq/shared/enums';

/**
 * Row types mirror the migrations one-to-one. SQLite has no boolean, so flags
 * are `0 | 1`; convert at the API boundary, not in queries.
 */

export type Bool = 0 | 1;
/** UTC ISO-8601. */
export type Timestamp = string;
/** Bangkok-local YYYY-MM-DD. */
export type LocalDate = string;

export interface PrisonRow {
  id: string;
  name_th: string;
  name_en: string | null;
  address: string | null;
  zone_count: number;
  phone: string | null;
  is_active: Bool;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface ZoneRow {
  id: string;
  prison_id: string;
  number: number;
  name_th: string;
  is_active: Bool;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface WorkUnitRow {
  id: string;
  prison_id: string;
  name_th: string;
  is_active: Bool;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface UserRow {
  id: string;
  line_user_id: string | null;
  username: string | null;
  password_hash: string | null;
  display_name: string | null;
  full_name: string | null;
  phone: string | null;
  role: UserRole;
  is_active: Bool;
  created_at: Timestamp;
  updated_at: Timestamp;
  last_login_at: Timestamp | null;
}

export interface UserPrisonRow {
  user_id: string;
  prison_id: string;
  created_at: Timestamp;
}

export interface InmateRow {
  id: string;
  prison_id: string;
  zone_id: string;
  work_unit_id: string | null;
  inmate_code: string;
  prefix: string | null;
  first_name: string;
  last_name: string;
  is_active: Bool;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface UserInmateRow {
  user_id: string;
  inmate_id: string;
  relationship_th: string;
  verified_at: Timestamp | null;
  verified_by: string | null;
  created_at: Timestamp;
}

export interface ShopRow {
  id: string;
  prison_id: string;
  zone_id: string | null;
  name_th: string;
  kind: ShopKind;
  is_active: Bool;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface CategoryRow {
  id: string;
  name_th: string;
  sort_order: number;
  is_active: Bool;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface ProductRow {
  id: string;
  shop_id: string;
  category_id: string;
  sku: string;
  name_th: string;
  description: string | null;
  price_satang: number;
  unit_th: string;
  image_url: string | null;
  kind: ProductKind;
  is_active: Bool;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface OrderRow {
  id: string;
  order_no: string;
  user_id: string;
  inmate_id: string;
  prison_id: string;
  zone_id: string;
  shop_id: string;
  subtotal_satang: number;
  fee_satang: number;
  total_satang: number;
  status: OrderStatus;
  note: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
  paid_at: Timestamp | null;
  delivered_at: Timestamp | null;
  delivered_by: string | null;
  cancelled_at: Timestamp | null;
  cancel_reason: string | null;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  name_snapshot: string;
  unit_th: string;
  unit_price_satang: number;
  qty: number;
  line_total_satang: number;
  created_at: Timestamp;
}

export interface PaymentRow {
  id: string;
  kind: PaymentKind;
  ref_id: string;
  user_id: string;
  prison_id: string;
  amount_satang: number;
  method: PaymentMethod;
  rail: PaymentRail | null;
  qr_payload: string | null;
  trans_ref: string | null;
  slip_r2_key: string | null;
  status: PaymentStatus;
  submitted_at: Timestamp | null;
  verified_at: Timestamp | null;
  verified_by: string | null;
  failure_reason: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface DepositCardRow {
  id: string;
  user_id: string;
  inmate_id: string;
  card_no: string;
  status: DepositCardStatus;
  issued_at: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface DepositRow {
  id: string;
  user_id: string;
  inmate_id: string;
  prison_id: string;
  zone_id: string;
  amount_satang: number;
  depositor_name: string;
  deposit_card_no: string | null;
  status: DepositStatus;
  note: string | null;
  rejection_reason: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
  checked_at: Timestamp | null;
  completed_at: Timestamp | null;
  handled_by: string | null;
}

export interface VisitRuleRow {
  id: string;
  prison_id: string;
  day_of_week: number;
  session: VisitSession;
  zone_id: string;
  capacity: number;
  is_active: Bool;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface VisitBlackoutRow {
  id: string;
  prison_id: string;
  date: LocalDate;
  reason_th: string;
  created_at: Timestamp;
}

export interface VisitBookingRow {
  id: string;
  user_id: string;
  inmate_id: string;
  prison_id: string;
  zone_id: string;
  visit_date: LocalDate;
  session: VisitSession;
  round_no: number;
  time_slot: string;
  contact_phone: string;
  contact_line_id: string | null;
  status: BookingStatus;
  created_at: Timestamp;
  updated_at: Timestamp;
  checked_in_at: Timestamp | null;
  cancelled_at: Timestamp | null;
  cancel_reason: string | null;
}

export interface LetterPackageRow {
  id: string;
  service: LetterService;
  name_th: string;
  price_satang: number;
  quota_letters: number;
  is_active: Bool;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface LetterCreditRow {
  id: string;
  user_id: string;
  inmate_id: string;
  service: LetterService;
  balance_letters: number;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface LetterCreditTxRow {
  id: string;
  credit_id: string;
  delta: number;
  reason: string;
  payment_id: string | null;
  created_at: Timestamp;
}

export interface LetterRow {
  id: string;
  direction: LetterService;
  sender_user_id: string | null;
  sender_inmate_id: string | null;
  recipient_inmate_id: string | null;
  recipient_user_id: string | null;
  prison_id: string;
  zone_id: string;
  body_text: string | null;
  status: LetterStatus;
  queued_at: Timestamp | null;
  printed_at: Timestamp | null;
  printed_by: string | null;
  dispatched_at: Timestamp | null;
  tracking_note: string | null;
  failure_reason: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface LetterImageRow {
  id: string;
  letter_id: string;
  r2_key: string;
  sort_order: number;
  created_at: Timestamp;
}

export interface NewsRow {
  id: string;
  title_th: string;
  body_html: string;
  cover_image_url: string | null;
  published_at: Timestamp | null;
  is_published: Bool;
  created_by: string;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface SettingRow {
  id: string;
  key: string;
  prison_id: string | null;
  value_json: string;
  updated_at: Timestamp;
  updated_by: string | null;
}

export interface AuditLogRow {
  id: string;
  actor_user_id: string | null;
  action: string;
  entity: string;
  entity_id: string;
  before_json: string | null;
  after_json: string | null;
  ip: string | null;
  created_at: Timestamp;
}
