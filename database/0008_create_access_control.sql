CREATE TABLE IF NOT EXISTS management_users (
 id TEXT PRIMARY KEY NOT NULL,
 identity_subject TEXT NOT NULL UNIQUE,
 display_name TEXT NOT NULL CHECK(length(trim(display_name))>0),
 status TEXT NOT NULL DEFAULT 'disabled' CHECK(status IN ('active','disabled')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS management_user_roles (
 user_id TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 role TEXT NOT NULL CHECK(role IN ('administrator','project_manager','procurement','logistics','finance','auditor')),
 PRIMARY KEY(user_id,role)
);
CREATE TABLE IF NOT EXISTS management_access_events (
 id TEXT PRIMARY KEY NOT NULL,
 user_id TEXT REFERENCES management_users(id) ON DELETE RESTRICT,
 action TEXT NOT NULL,
 resource TEXT NOT NULL,
 outcome TEXT NOT NULL CHECK(outcome IN ('allowed','denied')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS management_access_events_user_idx ON management_access_events(user_id,created_at);
