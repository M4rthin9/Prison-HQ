-- Migration 0002: shops, categories, products.

CREATE TABLE shops (
  id          TEXT PRIMARY KEY NOT NULL,
  prison_id   TEXT NOT NULL REFERENCES prisons(id),
  zone_id     TEXT REFERENCES zones(id),
  name_th     TEXT NOT NULL,
  kind        TEXT NOT NULL CHECK (kind IN ('vocational', 'prison_product', 'general')),
  is_active   INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);
CREATE INDEX ix_shops_prison ON shops (prison_id, is_active);
CREATE INDEX ix_shops_zone ON shops (zone_id);

-- Categories are global (ขนม, น้ำ, ...), not per prison.
CREATE TABLE categories (
  id          TEXT PRIMARY KEY NOT NULL,
  name_th     TEXT NOT NULL UNIQUE,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_active   INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);
CREATE INDEX ix_categories_sort ON categories (sort_order, id);

CREATE TABLE products (
  id             TEXT PRIMARY KEY NOT NULL,
  shop_id        TEXT NOT NULL REFERENCES shops(id),
  category_id    TEXT NOT NULL REFERENCES categories(id),
  sku            TEXT NOT NULL,
  name_th        TEXT NOT NULL,
  description    TEXT,
  price_satang   INTEGER NOT NULL CHECK (price_satang >= 0),
  unit_th        TEXT NOT NULL,
  image_url      TEXT,
  kind           TEXT NOT NULL CHECK (kind IN ('handicraft', 'food_beverage')),
  is_active      INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL,
  UNIQUE (shop_id, sku)
);
CREATE INDEX ix_products_shop ON products (shop_id, is_active);
CREATE INDEX ix_products_category ON products (category_id, is_active);
