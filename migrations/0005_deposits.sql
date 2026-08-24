-- Migration 0005: การฝากเงิน. This system records deposits and their evidence;
-- prison finance moves the actual funds out of band. There is deliberately no
-- inmate account balance here.

CREATE TABLE deposit_cards (
  id          TEXT PRIMARY KEY NOT NULL,
  user_id     TEXT NOT NULL REFERENCES users(id),
  inmate_id   TEXT NOT NULL REFERENCES inmates(id),
  card_no     TEXT NOT NULL UNIQUE,
  status      TEXT NOT NULL CHECK (status IN ('requested', 'active', 'revoked')),
  issued_at   TEXT,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  UNIQUE (user_id, inmate_id)
);
CREATE INDEX ix_deposit_cards_inmate ON deposit_cards (inmate_id);

CREATE TABLE deposits (
  id                TEXT PRIMARY KEY NOT NULL,
  user_id           TEXT NOT NULL REFERENCES users(id),
  inmate_id         TEXT NOT NULL REFERENCES inmates(id),
  prison_id         TEXT NOT NULL REFERENCES prisons(id),
  zone_id           TEXT NOT NULL REFERENCES zones(id),
  amount_satang     INTEGER NOT NULL CHECK (amount_satang > 0),
  depositor_name    TEXT NOT NULL,
  deposit_card_no   TEXT,
  status            TEXT NOT NULL CHECK (
                      status IN ('pending', 'checking', 'completed', 'rejected')
                    ),
  note              TEXT,
  rejection_reason  TEXT,
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL,
  checked_at        TEXT,
  completed_at      TEXT,
  handled_by        TEXT REFERENCES users(id),
  CHECK (status <> 'rejected' OR rejection_reason IS NOT NULL)
);
CREATE INDEX ix_deposits_prison_created ON deposits (prison_id, created_at);
CREATE INDEX ix_deposits_zone_created ON deposits (zone_id, created_at);
CREATE INDEX ix_deposits_user_created ON deposits (user_id, created_at);
CREATE INDEX ix_deposits_status_created ON deposits (status, created_at);
CREATE INDEX ix_deposits_inmate ON deposits (inmate_id);
