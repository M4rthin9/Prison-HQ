import { z } from 'zod';

/**
 * Status vocabularies live here and nowhere else. No free-text status columns,
 * no string literals scattered through routes. Thai labels ship with the enum so
 * a new status cannot reach the UI untranslated.
 */

function enumOf<const T extends readonly [string, ...string[]]>(values: T) {
  return z.enum(values);
}

export const ORDER_STATUSES = [
  'pending_payment',
  'paid',
  'preparing',
  'delivered',
  'cancelled'
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const orderStatusSchema = enumOf(ORDER_STATUSES);
export const ORDER_STATUS_LABEL_TH: Record<OrderStatus, string> = {
  pending_payment: 'รอชำระเงิน',
  paid: 'ชำระเงินแล้ว',
  preparing: 'กำลังจัดเตรียม',
  delivered: 'จัดส่งสำเร็จ',
  cancelled: 'ยกเลิก'
};

export const PAYMENT_STATUSES = [
  'pending',
  'verifying',
  'succeeded',
  'failed',
  'refunded'
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export const paymentStatusSchema = enumOf(PAYMENT_STATUSES);
export const PAYMENT_STATUS_LABEL_TH: Record<PaymentStatus, string> = {
  pending: 'รอชำระเงิน',
  verifying: 'กำลังตรวจสอบ',
  succeeded: 'สำเร็จ',
  failed: 'ไม่สำเร็จ',
  refunded: 'คืนเงินแล้ว'
};

export const DEPOSIT_STATUSES = ['pending', 'checking', 'completed', 'rejected'] as const;
export type DepositStatus = (typeof DEPOSIT_STATUSES)[number];
export const depositStatusSchema = enumOf(DEPOSIT_STATUSES);
export const DEPOSIT_STATUS_LABEL_TH: Record<DepositStatus, string> = {
  pending: 'รอดำเนินการ',
  checking: 'กำลังตรวจสอบ',
  completed: 'เสร็จสิ้น',
  rejected: 'ปฏิเสธ'
};

export const LETTER_STATUSES = ['queued', 'printed', 'dispatched', 'failed'] as const;
export type LetterStatus = (typeof LETTER_STATUSES)[number];
export const letterStatusSchema = enumOf(LETTER_STATUSES);
export const LETTER_STATUS_LABEL_TH: Record<LetterStatus, string> = {
  queued: 'รอพิมพ์',
  printed: 'พิมพ์แล้ว',
  dispatched: 'ส่งแล้ว',
  failed: 'ไม่สำเร็จ'
};

export const BOOKING_STATUSES = [
  'booked',
  'confirmed',
  'cancelled',
  'checked_in',
  'no_show'
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export const bookingStatusSchema = enumOf(BOOKING_STATUSES);
export const BOOKING_STATUS_LABEL_TH: Record<BookingStatus, string> = {
  booked: 'จองแล้ว',
  confirmed: 'ยืนยันแล้ว',
  cancelled: 'ยกเลิก',
  checked_in: 'เข้าเยี่ยมแล้ว',
  no_show: 'ไม่มาตามนัด'
};

export const USER_ROLES = ['relative', 'staff', 'admin', 'superadmin'] as const;
export type UserRole = (typeof USER_ROLES)[number];
export const userRoleSchema = enumOf(USER_ROLES);
export const USER_ROLE_LABEL_TH: Record<UserRole, string> = {
  relative: 'ญาติผู้ต้องขัง',
  staff: 'เจ้าหน้าที่',
  admin: 'ผู้ดูแลเรือนจำ',
  superadmin: 'ผู้ดูแลส่วนกลาง'
};

export const PAYMENT_KINDS = ['order', 'deposit', 'letter_package'] as const;
export type PaymentKind = (typeof PAYMENT_KINDS)[number];
export const paymentKindSchema = enumOf(PAYMENT_KINDS);
export const PAYMENT_KIND_LABEL_TH: Record<PaymentKind, string> = {
  order: 'คำสั่งซื้อ',
  deposit: 'การฝากเงิน',
  letter_package: 'จดหมายอิเล็กทรอนิกส์'
};

export const PAYMENT_METHODS = ['promptpay', 'bank_transfer'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const paymentMethodSchema = enumOf(PAYMENT_METHODS);

/** PromptPay rails are not interchangeable: tag-30 bill payment vs tag-29 credit transfer. */
export const PAYMENT_RAILS = ['tag29', 'tag30'] as const;
export type PaymentRail = (typeof PAYMENT_RAILS)[number];
export const paymentRailSchema = enumOf(PAYMENT_RAILS);

export const PRODUCT_KINDS = ['handicraft', 'food_beverage'] as const;
export type ProductKind = (typeof PRODUCT_KINDS)[number];
export const productKindSchema = enumOf(PRODUCT_KINDS);
export const PRODUCT_KIND_LABEL_TH: Record<ProductKind, string> = {
  handicraft: 'สินค้าหัตถกรรม',
  food_beverage: 'อาหารและเครื่องดื่ม'
};

export const LETTER_SERVICES = ['to_prison', 'to_home'] as const;
export type LetterService = (typeof LETTER_SERVICES)[number];
export const letterServiceSchema = enumOf(LETTER_SERVICES);
export const LETTER_SERVICE_LABEL_TH: Record<LetterService, string> = {
  to_prison: 'บริการจดหมายถึงเรือนจำ',
  to_home: 'บริการจดหมายกลับบ้าน'
};

export const VISIT_SESSIONS = ['am', 'pm'] as const;
export type VisitSession = (typeof VISIT_SESSIONS)[number];
export const visitSessionSchema = enumOf(VISIT_SESSIONS);
export const VISIT_SESSION_LABEL_TH: Record<VisitSession, string> = {
  am: 'เช้า',
  pm: 'บ่าย'
};

export const SHOP_KINDS = ['vocational', 'prison_product', 'general'] as const;
export type ShopKind = (typeof SHOP_KINDS)[number];
export const shopKindSchema = enumOf(SHOP_KINDS);
export const SHOP_KIND_LABEL_TH: Record<ShopKind, string> = {
  vocational: 'ร้านฝึกอาชีพ',
  prison_product: 'ผลิตภัณฑ์จากเรือนจำ',
  general: 'ร้านค้าทั่วไป'
};

export const DEPOSIT_CARD_STATUSES = ['requested', 'active', 'revoked'] as const;
export type DepositCardStatus = (typeof DEPOSIT_CARD_STATUSES)[number];
export const depositCardStatusSchema = enumOf(DEPOSIT_CARD_STATUSES);
export const DEPOSIT_CARD_STATUS_LABEL_TH: Record<DepositCardStatus, string> = {
  requested: 'รอทำบัตร',
  active: 'ใช้งานได้',
  revoked: 'ยกเลิกแล้ว'
};
