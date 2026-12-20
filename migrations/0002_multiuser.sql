-- Existing rows belong exclusively to the original owner configured in OWNER_EMAIL.
-- The defaults also keep the old single-user Worker compatible during migration.
ALTER TABLE templates ADD COLUMN owner_key TEXT NOT NULL DEFAULT 'legacy-owner';
ALTER TABLE sessions ADD COLUMN owner_key TEXT NOT NULL DEFAULT 'legacy-owner';
ALTER TABLE photos ADD COLUMN owner_key TEXT NOT NULL DEFAULT 'legacy-owner';

-- Each user can have an independent active workout.
CREATE UNIQUE INDEX IF NOT EXISTS one_active_session_per_owner ON sessions(owner_key) WHERE status = 'active';
DROP INDEX IF EXISTS one_active_session;
CREATE INDEX IF NOT EXISTS templates_owner ON templates(owner_key, archived_at, created_at);
CREATE INDEX IF NOT EXISTS sessions_owner_day ON sessions(owner_key, day DESC, started_at DESC);
CREATE INDEX IF NOT EXISTS photos_owner ON photos(owner_key, id);
