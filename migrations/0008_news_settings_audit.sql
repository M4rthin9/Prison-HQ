-- Migration 0008: news, settings and the audit log.

CREATE TABLE news (
  id                TEXT PRIMARY KEY NOT NULL,
  title_th          TEXT NOT NULL,
  body_html         TEXT NOT NULL,
  cover_image_url   TEXT,
  published_at      TEXT,
  is_published      INTEGER NOT NULL DEFAULT 0 CHECK (is_published IN (0, 1)),
  created_by        TEXT NOT NULL REFERENCES users(id),
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL,
  CHECK (is_published = 0 OR published_at IS NOT NULL)
);
CREATE INDEX ix_news_published ON news (is_published, published_at);

-- One row per setting. prison_id NULL is the global default; a row with a
-- prison_id overrides it for that prison. Keys are declared in the typed
-- registry in packages/shared (Phase 3), not invented per call site.
CREATE TABLE settings (
  id          TEXT PRIMARY KEY NOT NULL,
  key         TEXT NOT NULL,
  prison_id   TEXT REFERENCES prisons(id),
  value_json  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  updated_by  TEXT REFERENCES users(id)
);
CREATE UNIQUE INDEX ux_settings_global ON settings (key) WHERE prison_id IS NULL;
CREATE UNIQUE INDEX ux_settings_prison ON settings (key, prison_id) WHERE prison_id IS NOT NULL;

CREATE TABLE audit_log (
  id             TEXT PRIMARY KEY NOT NULL,
  actor_user_id  TEXT REFERENCES users(id),
  action         TEXT NOT NULL,
  entity         TEXT NOT NULL,
  entity_id      TEXT NOT NULL,
  before_json    TEXT,
  after_json     TEXT,
  ip             TEXT,
  created_at     TEXT NOT NULL
);
CREATE INDEX ix_audit_log_entity ON audit_log (entity, entity_id, created_at);
CREATE INDEX ix_audit_log_actor ON audit_log (actor_user_id, created_at);
CREATE INDEX ix_audit_log_created ON audit_log (created_at);
