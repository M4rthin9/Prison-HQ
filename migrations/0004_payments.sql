-- Migration 0004: one payment ledger for all three sources (order, deposit,
-- letter package). Do not add a second payments table in a later phase.

CREATE TABLE payments (
  id              TEXT PRIMARY KEY NOT NULL,
  kind            TEXT NOT NULL CHECK (kind IN ('order', 'deposit', 'letter_package')),
  ref_id          TEXT NOT NULL,
  user_id         TEXT NOT NULL REFERENCES users(id),
  prison_id       TEXT NOT NULL REFERENCES prisons(id),
  amount_satang   INTEGER NOT NULL CHECK (amount_satang > 0),
  method          TEXT NOT NULL CHECK (method IN ('promptpay', 'bank_transfer')),
  rail            TEXT CHECK (rail IN ('tag29', 'tag30')),
  qr_payload      TEXT,
  -- transRef extracted from the slip's mini-QR. The UNIQUE index below is what
  -- stops one slip being replayed across several orders. The payload itself is
  -- unsigned plaintext and is never proof of payment on its own.
  trans_ref       TEXT,
  slip_r2_key     TEXT,
  status          TEXT NOT NULL CHECK (
                    status IN ('pending', 'verifying', 'succeeded', 'failed', 'refunded')
                  ),
  submitted_at    TEXT,
  verified_at     TEXT,
  verified_by     TEXT REFERENCES users(id),
  failure_reason  TEXT,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);
CREATE UNIQUE INDEX ux_payments_trans_ref ON payments (trans_ref) WHERE trans_ref IS NOT NULL;
CREATE INDEX ix_payments_prison_created ON payments (prison_id, created_at);
CREATE INDEX ix_payments_kind_ref ON payments (kind, ref_id);
CREATE INDEX ix_payments_status_created ON payments (status, created_at);
CREATE INDEX ix_payments_user_created ON payments (user_id, created_at);
