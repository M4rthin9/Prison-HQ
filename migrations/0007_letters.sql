-- Migration 0007: จดหมายอิเล็กทรอนิกส์ / Domimail.
-- The two coupon balances (to_prison, to_home) are separate counters and are
-- never pooled: that is what the UNIQUE below enforces.

CREATE TABLE letter_packages (
  id             TEXT PRIMARY KEY NOT NULL,
  service        TEXT NOT NULL CHECK (service IN ('to_prison', 'to_home')),
  name_th        TEXT NOT NULL,
  price_satang   INTEGER NOT NULL CHECK (price_satang > 0),
  quota_letters  INTEGER NOT NULL CHECK (quota_letters > 0),
  is_active      INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

CREATE TABLE letter_credits (
  id              TEXT PRIMARY KEY NOT NULL,
  user_id         TEXT NOT NULL REFERENCES users(id),
  inmate_id       TEXT NOT NULL REFERENCES inmates(id),
  service         TEXT NOT NULL CHECK (service IN ('to_prison', 'to_home')),
  balance_letters INTEGER NOT NULL DEFAULT 0 CHECK (balance_letters >= 0),
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL,
  UNIQUE (user_id, inmate_id, service)
);
CREATE INDEX ix_letter_credits_inmate ON letter_credits (inmate_id, service);

-- Append-only ledger behind balance_letters: +quota on purchase, -1 on queue,
-- +1 on refund when a letter fails to print.
CREATE TABLE letter_credit_tx (
  id          TEXT PRIMARY KEY NOT NULL,
  credit_id   TEXT NOT NULL REFERENCES letter_credits(id),
  delta       INTEGER NOT NULL CHECK (delta <> 0),
  reason      TEXT NOT NULL,
  payment_id  TEXT REFERENCES payments(id),
  created_at  TEXT NOT NULL
);
CREATE INDEX ix_letter_credit_tx_credit ON letter_credit_tx (credit_id, created_at);

CREATE TABLE letters (
  id                   TEXT PRIMARY KEY NOT NULL,
  direction            TEXT NOT NULL CHECK (direction IN ('to_prison', 'to_home')),
  sender_user_id       TEXT REFERENCES users(id),
  sender_inmate_id     TEXT REFERENCES inmates(id),
  recipient_inmate_id  TEXT REFERENCES inmates(id),
  recipient_user_id    TEXT REFERENCES users(id),
  prison_id            TEXT NOT NULL REFERENCES prisons(id),
  zone_id              TEXT NOT NULL REFERENCES zones(id),
  body_text            TEXT,
  status               TEXT NOT NULL CHECK (
                         status IN ('queued', 'printed', 'dispatched', 'failed')
                       ),
  queued_at            TEXT,
  printed_at           TEXT,
  printed_by           TEXT REFERENCES users(id),
  dispatched_at        TEXT,
  tracking_note        TEXT,
  failure_reason       TEXT,
  created_at           TEXT NOT NULL,
  updated_at           TEXT NOT NULL,
  -- A letter always has one sender and one recipient, matching its direction.
  CHECK (
    (direction = 'to_prison'
      AND sender_user_id IS NOT NULL AND recipient_inmate_id IS NOT NULL
      AND sender_inmate_id IS NULL AND recipient_user_id IS NULL)
    OR
    (direction = 'to_home'
      AND sender_inmate_id IS NOT NULL AND recipient_user_id IS NOT NULL
      AND sender_user_id IS NULL AND recipient_inmate_id IS NULL)
  ),
  CHECK ((printed_at IS NULL) = (printed_by IS NULL))
);
CREATE INDEX ix_letters_prison_created ON letters (prison_id, created_at);
CREATE INDEX ix_letters_zone_created ON letters (zone_id, created_at);
-- The print queue reads this one: direction + status, ordered by zone for sorting.
CREATE INDEX ix_letters_print_queue ON letters (direction, status, zone_id, created_at);
CREATE INDEX ix_letters_recipient_inmate ON letters (recipient_inmate_id);
CREATE INDEX ix_letters_recipient_user ON letters (recipient_user_id, created_at);
CREATE INDEX ix_letters_sender_user ON letters (sender_user_id, created_at);

CREATE TABLE letter_images (
  id          TEXT PRIMARY KEY NOT NULL,
  letter_id   TEXT NOT NULL REFERENCES letters(id),
  r2_key      TEXT NOT NULL,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL
);
CREATE INDEX ix_letter_images_letter ON letter_images (letter_id, sort_order);
