-- Migration 0003: orders and their line items.
-- Line items snapshot name, unit and price so a later catalogue edit never
-- rewrites the history of an order.

CREATE TABLE orders (
  id               TEXT PRIMARY KEY NOT NULL,
  order_no         TEXT NOT NULL UNIQUE,
  user_id          TEXT NOT NULL REFERENCES users(id),
  inmate_id        TEXT NOT NULL REFERENCES inmates(id),
  prison_id        TEXT NOT NULL REFERENCES prisons(id),
  zone_id          TEXT NOT NULL REFERENCES zones(id),
  shop_id          TEXT NOT NULL REFERENCES shops(id),
  subtotal_satang  INTEGER NOT NULL CHECK (subtotal_satang >= 0),
  fee_satang       INTEGER NOT NULL DEFAULT 0 CHECK (fee_satang >= 0),
  total_satang     INTEGER NOT NULL CHECK (total_satang >= 0),
  status           TEXT NOT NULL CHECK (
                     status IN ('pending_payment', 'paid', 'preparing', 'delivered', 'cancelled')
                   ),
  note             TEXT,
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL,
  paid_at          TEXT,
  delivered_at     TEXT,
  delivered_by     TEXT REFERENCES users(id),
  cancelled_at     TEXT,
  cancel_reason    TEXT,
  CHECK (total_satang = subtotal_satang + fee_satang),
  -- Goods are handed to the inmate by ward staff, so a delivered order always
  -- names the staff member who delivered it.
  CHECK ((delivered_at IS NULL) = (delivered_by IS NULL))
);
CREATE INDEX ix_orders_prison_created ON orders (prison_id, created_at);
CREATE INDEX ix_orders_zone_created ON orders (zone_id, created_at);
CREATE INDEX ix_orders_user_created ON orders (user_id, created_at);
CREATE INDEX ix_orders_shop_created ON orders (shop_id, created_at);
CREATE INDEX ix_orders_status_created ON orders (status, created_at);
CREATE INDEX ix_orders_inmate ON orders (inmate_id);

CREATE TABLE order_items (
  id                 TEXT PRIMARY KEY NOT NULL,
  order_id           TEXT NOT NULL REFERENCES orders(id),
  product_id         TEXT NOT NULL REFERENCES products(id),
  name_snapshot      TEXT NOT NULL,
  unit_th            TEXT NOT NULL,
  unit_price_satang  INTEGER NOT NULL CHECK (unit_price_satang >= 0),
  qty                INTEGER NOT NULL CHECK (qty > 0),
  line_total_satang  INTEGER NOT NULL CHECK (line_total_satang >= 0),
  created_at         TEXT NOT NULL,
  CHECK (line_total_satang = unit_price_satang * qty)
);
CREATE INDEX ix_order_items_order ON order_items (order_id);
CREATE INDEX ix_order_items_product ON order_items (product_id);
