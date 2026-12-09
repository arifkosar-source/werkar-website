CREATE TABLE IF NOT EXISTS management_google_sessions (
  token_hash TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES management_users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS management_google_sessions_expiry
  ON management_google_sessions(expires_at);
CREATE INDEX IF NOT EXISTS management_google_sessions_user
  ON management_google_sessions(user_id);
CREATE TRIGGER IF NOT EXISTS management_google_sessions_revoke_disabled
  AFTER UPDATE OF status ON management_users WHEN NEW.status = 'disabled'
BEGIN
  DELETE FROM management_google_sessions WHERE user_id = NEW.id;
END;
