-- Migration 0001: prisons, zones, work units, users, inmates, relationships.
-- Money is satang. Timestamps are UTC ISO-8601 strings. Booleans are 0/1.

CREATE TABLE prisons (
  id          TEXT PRIMARY KEY NOT NULL,
  name_th     TEXT NOT NULL,
  name_en     TEXT,
  address     TEXT,
  zone_count  INTEGER NOT NULL DEFAULT 0 CHECK (zone_count >= 0),
  phone       TEXT,
  is_active   INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

-- แดน. A prison has N zones; almost every downstream row carries zone_id.
CREATE TABLE zones (
  id          TEXT PRIMARY KEY NOT NULL,
  prison_id   TEXT NOT NULL REFERENCES prisons(id),
  number      INTEGER NOT NULL CHECK (number > 0),
  name_th     TEXT NOT NULL,
  is_active   INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  UNIQUE (prison_id, number)
);
CREATE INDEX ix_zones_prison ON zones (prison_id, is_active);

-- กองงาน / หน่วยงาน
CREATE TABLE work_units (
  id          TEXT PRIMARY KEY NOT NULL,
  prison_id   TEXT NOT NULL REFERENCES prisons(id),
  name_th     TEXT NOT NULL,
  is_active   INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  UNIQUE (prison_id, name_th)
);
CREATE INDEX ix_work_units_prison ON work_units (prison_id, is_active);

-- Relatives authenticate with LINE; staff and admins with username + password
-- (Argon2id hash, Phase 2). The CHECK keeps the two credential shapes from
-- bleeding into each other.
CREATE TABLE users (
  id             TEXT PRIMARY KEY NOT NULL,
  line_user_id   TEXT UNIQUE,
  username       TEXT UNIQUE,
  password_hash  TEXT,
  display_name   TEXT,
  full_name      TEXT,
  phone          TEXT,
  role           TEXT NOT NULL CHECK (role IN ('relative', 'staff', 'admin', 'superadmin')),
  is_active      INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL,
  last_login_at  TEXT,
  CHECK (
    (role = 'relative' AND username IS NULL AND password_hash IS NULL)
    OR (role <> 'relative' AND username IS NOT NULL)
  )
);
CREATE INDEX ix_users_role ON users (role, is_active);

-- Admin scoping. A superadmin needs no row here; everyone else sees only the
-- prisons listed. Read it through scopeToPrisons() (Phase 2), never inline.
CREATE TABLE user_prisons (
  user_id     TEXT NOT NULL REFERENCES users(id),
  prison_id   TEXT NOT NULL REFERENCES prisons(id),
  created_at  TEXT NOT NULL,
  PRIMARY KEY (user_id, prison_id)
);
CREATE INDEX ix_user_prisons_prison ON user_prisons (prison_id);

CREATE TABLE inmates (
  id            TEXT PRIMARY KEY NOT NULL,
  prison_id     TEXT NOT NULL REFERENCES prisons(id),
  zone_id       TEXT NOT NULL REFERENCES zones(id),
  work_unit_id  TEXT REFERENCES work_units(id),
  inmate_code   TEXT NOT NULL UNIQUE,
  prefix        TEXT,
  first_name    TEXT NOT NULL,
  last_name     TEXT NOT NULL,
  is_active     INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);
CREATE INDEX ix_inmates_prison_zone ON inmates (prison_id, zone_id, is_active);
CREATE INDEX ix_inmates_work_unit ON inmates (work_unit_id);

-- A relative may transact for an inmate only once staff has verified the link.
CREATE TABLE user_inmates (
  user_id          TEXT NOT NULL REFERENCES users(id),
  inmate_id        TEXT NOT NULL REFERENCES inmates(id),
  relationship_th  TEXT NOT NULL,
  verified_at      TEXT,
  verified_by      TEXT REFERENCES users(id),
  created_at       TEXT NOT NULL,
  PRIMARY KEY (user_id, inmate_id),
  CHECK ((verified_at IS NULL) = (verified_by IS NULL))
);
CREATE INDEX ix_user_inmates_inmate ON user_inmates (inmate_id);
