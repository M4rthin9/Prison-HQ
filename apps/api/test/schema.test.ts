import { env } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';
import { Db } from '../src/db/index.js';

/**
 * These tests exist because the schema carries business rules that are easy to
 * regress in a later phase: one live booking per slot, one slip per payment,
 * separate coupon counters, and no order paid without a delivery actor.
 */

const db = new Db(env.DB);
const NOW = '2026-08-24T03:00:00.000Z';

async function reset(): Promise<void> {
  for (const table of [
    'audit_log',
    'settings',
    'news',
    'letter_images',
    'letter_credit_tx',
    'letters',
    'letter_credits',
    'letter_packages',
    'visit_bookings',
    'visit_blackouts',
    'visit_rules',
    'deposits',
    'deposit_cards',
    'payments',
    'order_items',
    'orders',
    'products',
    'categories',
    'shops',
    'user_inmates',
    'inmates',
    'user_prisons',
    'users',
    'work_units',
    'zones',
    'prisons'
  ]) {
    await db.run(`DELETE FROM ${table}`);
  }
}

async function seedMinimal(): Promise<{
  prisonId: string;
  zoneId: string;
  userId: string;
  inmateId: string;
}> {
  await db.run(
    `INSERT INTO prisons (id, name_th, zone_count, is_active, created_at, updated_at)
     VALUES ('p1', 'เรือนจำทดสอบ', 1, 1, ?, ?)`,
    NOW,
    NOW
  );
  await db.run(
    `INSERT INTO zones (id, prison_id, number, name_th, is_active, created_at, updated_at)
     VALUES ('z1', 'p1', 1, 'แดน 1', 1, ?, ?)`,
    NOW,
    NOW
  );
  await db.run(
    `INSERT INTO users (id, line_user_id, role, is_active, created_at, updated_at)
     VALUES ('u1', 'Utest0001', 'relative', 1, ?, ?)`,
    NOW,
    NOW
  );
  await db.run(
    `INSERT INTO inmates (id, prison_id, zone_id, inmate_code, first_name, last_name, is_active, created_at, updated_at)
     VALUES ('i1', 'p1', 'z1', 'TEST-0001', 'สมชาย', 'ใจดี', 1, ?, ?)`,
    NOW,
    NOW
  );
  return { prisonId: 'p1', zoneId: 'z1', userId: 'u1', inmateId: 'i1' };
}

beforeEach(async () => {
  await reset();
});

describe('migrations', () => {
  it('creates every table in the data model', async () => {
    const rows = await db.allUnbounded<{ name: string }>(
      `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
         AND name NOT LIKE '_cf_%' AND name <> 'd1_migrations'`
    );
    const names = rows.map((row) => row.name).sort();
    expect(names).toEqual(
      [
        'audit_log',
        'categories',
        'deposit_cards',
        'deposits',
        'inmates',
        'letter_credit_tx',
        'letter_credits',
        'letter_images',
        'letter_packages',
        'letters',
        'news',
        'order_items',
        'orders',
        'payments',
        'prisons',
        'products',
        'settings',
        'shops',
        'user_inmates',
        'user_prisons',
        'users',
        'visit_blackouts',
        'visit_bookings',
        'visit_rules',
        'work_units',
        'zones'
      ].sort()
    );
  });
});

describe('users credentials', () => {
  it('refuses a relative carrying a password', async () => {
    await expect(
      db.run(
        `INSERT INTO users (id, line_user_id, username, password_hash, role, is_active, created_at, updated_at)
         VALUES ('bad', 'Ubad', 'someone', 'hash', 'relative', 1, ?, ?)`,
        NOW,
        NOW
      )
    ).rejects.toThrow();
  });

  it('refuses staff without a username', async () => {
    await expect(
      db.run(
        `INSERT INTO users (id, role, is_active, created_at, updated_at)
         VALUES ('bad', 'staff', 1, ?, ?)`,
        NOW,
        NOW
      )
    ).rejects.toThrow();
  });
});

describe('payments', () => {
  it('rejects the same slip transRef against a second payment', async () => {
    const { prisonId, userId } = await seedMinimal();
    const insert = (id: string) =>
      db.run(
        `INSERT INTO payments (id, kind, ref_id, user_id, prison_id, amount_satang, method, trans_ref, status, created_at, updated_at)
         VALUES (?, 'order', ?, ?, ?, 10000, 'promptpay', '0142000000001', 'succeeded', ?, ?)`,
        id,
        `order-${id}`,
        userId,
        prisonId,
        NOW,
        NOW
      );

    await insert('pay1');
    // A relative reusing one slip across two orders is the fraud this index stops.
    await expect(insert('pay2')).rejects.toThrow(/UNIQUE/i);
  });

  it('allows many payments still awaiting a slip', async () => {
    const { prisonId, userId } = await seedMinimal();
    for (const id of ['pay1', 'pay2', 'pay3']) {
      await db.run(
        `INSERT INTO payments (id, kind, ref_id, user_id, prison_id, amount_satang, method, status, created_at, updated_at)
         VALUES (?, 'order', ?, ?, ?, 10000, 'promptpay', 'pending', ?, ?)`,
        id,
        `order-${id}`,
        userId,
        prisonId,
        NOW,
        NOW
      );
    }
    expect(await db.value<number>('SELECT COUNT(*) AS value FROM payments')).toBe(3);
  });
});

describe('orders', () => {
  async function seedOrderContext() {
    const ids = await seedMinimal();
    await db.run(
      `INSERT INTO shops (id, prison_id, name_th, kind, is_active, created_at, updated_at)
       VALUES ('s1', 'p1', 'ร้านทดสอบ', 'vocational', 1, ?, ?)`,
      NOW,
      NOW
    );
    await db.run(
      `INSERT INTO users (id, username, password_hash, role, is_active, created_at, updated_at)
       VALUES ('staff1', 'kp.staff', 'hash', 'staff', 1, ?, ?)`,
      NOW,
      NOW
    );
    return ids;
  }

  const insertOrder = (overrides: Record<string, string | number | null> = {}) => {
    const row = {
      subtotal_satang: 10000,
      fee_satang: 0,
      total_satang: 10000,
      status: 'pending_payment',
      delivered_at: null,
      delivered_by: null,
      ...overrides
    };
    return db.run(
      `INSERT INTO orders (id, order_no, user_id, inmate_id, prison_id, zone_id, shop_id,
                           subtotal_satang, fee_satang, total_satang, status, created_at, updated_at,
                           delivered_at, delivered_by)
       VALUES ('o1', 'ORD-6908-AAAAA', 'u1', 'i1', 'p1', 'z1', 's1', ?, ?, ?, ?, ?, ?, ?, ?)`,
      row.subtotal_satang,
      row.fee_satang,
      row.total_satang,
      row.status,
      NOW,
      NOW,
      row.delivered_at,
      row.delivered_by
    );
  };

  it('refuses a total that does not equal subtotal + fee', async () => {
    await seedOrderContext();
    await expect(insertOrder({ fee_satang: 5000, total_satang: 10000 })).rejects.toThrow();
  });

  it('refuses a delivered order with no delivering staff member', async () => {
    await seedOrderContext();
    await expect(
      insertOrder({ status: 'delivered', delivered_at: NOW, delivered_by: null })
    ).rejects.toThrow();
  });

  it('accepts a delivered order stamped with its staff member', async () => {
    await seedOrderContext();
    await insertOrder({ status: 'delivered', delivered_at: NOW, delivered_by: 'staff1' });
    expect(await db.value<number>('SELECT COUNT(*) AS value FROM orders')).toBe(1);
  });

  it('refuses a line item whose total does not match qty × unit price', async () => {
    await seedOrderContext();
    await insertOrder();
    await db.run(
      `INSERT INTO categories (id, name_th, sort_order, is_active, created_at, updated_at)
       VALUES ('c1', 'ขนม', 1, 1, ?, ?)`,
      NOW,
      NOW
    );
    await db.run(
      `INSERT INTO products (id, shop_id, category_id, sku, name_th, price_satang, unit_th, kind, is_active, created_at, updated_at)
       VALUES ('pr1', 's1', 'c1', '001', 'ชิฟฟ่อนเค้ก', 4500, 'ชิ้น', 'food_beverage', 1, ?, ?)`,
      NOW,
      NOW
    );
    await expect(
      db.run(
        `INSERT INTO order_items (id, order_id, product_id, name_snapshot, unit_th, unit_price_satang, qty, line_total_satang, created_at)
         VALUES ('oi1', 'o1', 'pr1', 'ชิฟฟ่อนเค้ก', 'ชิ้น', 4500, 2, 4500, ?)`,
        NOW
      )
    ).rejects.toThrow();
  });
});

describe('visit bookings', () => {
  const insertBooking = (id: string, status: string) =>
    db.run(
      `INSERT INTO visit_bookings (id, user_id, inmate_id, prison_id, zone_id, visit_date, session,
                                   round_no, time_slot, contact_phone, status, created_at, updated_at)
       VALUES (?, 'u1', 'i1', 'p1', 'z1', '2026-09-01', 'am', 1, '09:00-09:30', '081-000-0000', ?, ?, ?)`,
      id,
      status,
      NOW,
      NOW
    );

  it('refuses a second live booking for the same inmate, date and session', async () => {
    await seedMinimal();
    await insertBooking('b1', 'booked');
    await expect(insertBooking('b2', 'booked')).rejects.toThrow(/UNIQUE/i);
  });

  it('lets a relative rebook after cancelling', async () => {
    await seedMinimal();
    await insertBooking('b1', 'cancelled');
    await insertBooking('b2', 'booked');
    expect(
      await db.value<number>(
        `SELECT COUNT(*) AS value FROM visit_bookings WHERE status <> 'cancelled'`
      )
    ).toBe(1);
  });

  it('allows the same inmate in both sessions of one day', async () => {
    await seedMinimal();
    await insertBooking('b1', 'booked');
    await db.run(
      `INSERT INTO visit_bookings (id, user_id, inmate_id, prison_id, zone_id, visit_date, session,
                                   round_no, time_slot, contact_phone, status, created_at, updated_at)
       VALUES ('b2', 'u1', 'i1', 'p1', 'z1', '2026-09-01', 'pm', 1, '13:00-13:30', '081-000-0000', 'booked', ?, ?)`,
      NOW,
      NOW
    );
    expect(await db.value<number>('SELECT COUNT(*) AS value FROM visit_bookings')).toBe(2);
  });
});

describe('letters and coupon credits', () => {
  it('keeps the two service balances as separate rows', async () => {
    await seedMinimal();
    for (const [id, service] of [
      ['lc1', 'to_prison'],
      ['lc2', 'to_home']
    ] as const) {
      await db.run(
        `INSERT INTO letter_credits (id, user_id, inmate_id, service, balance_letters, created_at, updated_at)
         VALUES (?, 'u1', 'i1', ?, 10, ?, ?)`,
        id,
        service,
        NOW,
        NOW
      );
    }
    // A third row for the same pair and service would mean a pooled balance.
    await expect(
      db.run(
        `INSERT INTO letter_credits (id, user_id, inmate_id, service, balance_letters, created_at, updated_at)
         VALUES ('lc3', 'u1', 'i1', 'to_prison', 5, ?, ?)`,
        NOW,
        NOW
      )
    ).rejects.toThrow(/UNIQUE/i);
  });

  it('refuses a negative coupon balance', async () => {
    await seedMinimal();
    await expect(
      db.run(
        `INSERT INTO letter_credits (id, user_id, inmate_id, service, balance_letters, created_at, updated_at)
         VALUES ('lc1', 'u1', 'i1', 'to_prison', -1, ?, ?)`,
        NOW,
        NOW
      )
    ).rejects.toThrow();
  });

  it('refuses a to_prison letter addressed to a relative', async () => {
    await seedMinimal();
    await expect(
      db.run(
        `INSERT INTO letters (id, direction, sender_user_id, recipient_user_id, prison_id, zone_id, status, created_at, updated_at)
         VALUES ('l1', 'to_prison', 'u1', 'u1', 'p1', 'z1', 'queued', ?, ?)`,
        NOW,
        NOW
      )
    ).rejects.toThrow();
  });

  it('accepts a well-formed letter in each direction', async () => {
    await seedMinimal();
    await db.run(
      `INSERT INTO letters (id, direction, sender_user_id, recipient_inmate_id, prison_id, zone_id, body_text, status, queued_at, created_at, updated_at)
       VALUES ('l1', 'to_prison', 'u1', 'i1', 'p1', 'z1', 'สบายดีไหม', 'queued', ?, ?, ?)`,
      NOW,
      NOW,
      NOW
    );
    await db.run(
      `INSERT INTO letters (id, direction, sender_inmate_id, recipient_user_id, prison_id, zone_id, body_text, status, queued_at, created_at, updated_at)
       VALUES ('l2', 'to_home', 'i1', 'u1', 'p1', 'z1', 'สบายดี', 'queued', ?, ?, ?)`,
      NOW,
      NOW,
      NOW
    );
    expect(await db.value<number>('SELECT COUNT(*) AS value FROM letters')).toBe(2);
  });
});

describe('settings scope', () => {
  it('allows one global row and one row per prison for a key', async () => {
    await seedMinimal();
    await db.run(
      `INSERT INTO settings (id, key, prison_id, value_json, updated_at)
       VALUES ('set1', 'shop.service_hours', NULL, '{}', ?)`,
      NOW
    );
    await db.run(
      `INSERT INTO settings (id, key, prison_id, value_json, updated_at)
       VALUES ('set2', 'shop.service_hours', 'p1', '{}', ?)`,
      NOW
    );
    await expect(
      db.run(
        `INSERT INTO settings (id, key, prison_id, value_json, updated_at)
         VALUES ('set3', 'shop.service_hours', NULL, '{}', ?)`,
        NOW
      )
    ).rejects.toThrow(/UNIQUE/i);
  });
});

describe('Db helper', () => {
  it('refuses an unbounded list query', async () => {
    await expect(db.all('SELECT * FROM prisons')).rejects.toThrow(/LIMIT/);
  });

  it('rolls a failed batch back as one transaction', async () => {
    await seedMinimal();
    await expect(
      db.batch([
        {
          sql: `INSERT INTO zones (id, prison_id, number, name_th, is_active, created_at, updated_at)
                VALUES ('z2', 'p1', 2, 'แดน 2', 1, ?, ?)`,
          binds: [NOW, NOW]
        },
        // Duplicate zone number: the whole batch must roll back.
        {
          sql: `INSERT INTO zones (id, prison_id, number, name_th, is_active, created_at, updated_at)
                VALUES ('z3', 'p1', 2, 'แดน 2 ซ้ำ', 1, ?, ?)`,
          binds: [NOW, NOW]
        }
      ])
    ).rejects.toThrow();
    expect(await db.value<number>('SELECT COUNT(*) AS value FROM zones')).toBe(1);
  });
});
