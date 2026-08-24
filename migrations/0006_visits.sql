-- Migration 0006: การจองเยี่ยม. The weekly zone matrix lives in visit_rules and
-- is editable per prison — never hardcode it outside the seed.

CREATE TABLE visit_rules (
  id            TEXT PRIMARY KEY NOT NULL,
  prison_id     TEXT NOT NULL REFERENCES prisons(id),
  day_of_week   INTEGER NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),  -- Monday = 1
  session       TEXT NOT NULL CHECK (session IN ('am', 'pm')),
  zone_id       TEXT NOT NULL REFERENCES zones(id),
  capacity      INTEGER NOT NULL CHECK (capacity > 0),
  is_active     INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  UNIQUE (prison_id, day_of_week, session, zone_id)
);
CREATE INDEX ix_visit_rules_lookup ON visit_rules (prison_id, day_of_week, session, is_active);

-- Public holidays and lockdowns. A blackout overrides the matrix.
CREATE TABLE visit_blackouts (
  id          TEXT PRIMARY KEY NOT NULL,
  prison_id   TEXT NOT NULL REFERENCES prisons(id),
  date        TEXT NOT NULL,  -- Bangkok-local YYYY-MM-DD
  reason_th   TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  UNIQUE (prison_id, date)
);

CREATE TABLE visit_bookings (
  id               TEXT PRIMARY KEY NOT NULL,
  user_id          TEXT NOT NULL REFERENCES users(id),
  inmate_id        TEXT NOT NULL REFERENCES inmates(id),
  prison_id        TEXT NOT NULL REFERENCES prisons(id),
  zone_id          TEXT NOT NULL REFERENCES zones(id),
  visit_date       TEXT NOT NULL,  -- Bangkok-local YYYY-MM-DD
  session          TEXT NOT NULL CHECK (session IN ('am', 'pm')),
  round_no         INTEGER NOT NULL CHECK (round_no > 0),
  time_slot        TEXT NOT NULL,
  contact_phone    TEXT NOT NULL,
  contact_line_id  TEXT,
  status           TEXT NOT NULL CHECK (
                     status IN ('booked', 'confirmed', 'cancelled', 'checked_in', 'no_show')
                   ),
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL,
  checked_in_at    TEXT,
  cancelled_at     TEXT,
  cancel_reason    TEXT
);

-- One live booking per inmate per date per session. Cancelled rows are excluded
-- so a relative can rebook after cancelling.
CREATE UNIQUE INDEX ux_visit_bookings_slot
  ON visit_bookings (inmate_id, visit_date, session)
  WHERE status <> 'cancelled';

CREATE INDEX ix_visit_bookings_prison_date ON visit_bookings (prison_id, visit_date);
-- Capacity counting reads this one.
CREATE INDEX ix_visit_bookings_capacity ON visit_bookings (zone_id, visit_date, session, status);
CREATE INDEX ix_visit_bookings_user ON visit_bookings (user_id, created_at);
