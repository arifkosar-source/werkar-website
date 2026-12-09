-- Stage 4: project registry. No production data or credentials.
CREATE TABLE IF NOT EXISTS projects (
 id TEXT PRIMARY KEY NOT NULL,
 code TEXT NOT NULL COLLATE NOCASE UNIQUE CHECK(length(trim(code)) BETWEEN 1 AND 40),
 name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 200),
 country_code TEXT NOT NULL CHECK(length(country_code)=2 AND country_code GLOB '[A-Z][A-Z]'),
 city TEXT NOT NULL CHECK(length(trim(city))>0),
 project_type TEXT NOT NULL CHECK(project_type IN ('residential','commercial','industrial','other')),
 base_currency TEXT NOT NULL CHECK(base_currency GLOB '[A-Z][A-Z][A-Z]'),
 responsible TEXT NOT NULL CHECK(length(trim(responsible))>0),
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','planning','active','on_hold','completed','archived')),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>0)
);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE TABLE IF NOT EXISTS project_events (
 id TEXT PRIMARY KEY NOT NULL,
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
 actor_id TEXT NOT NULL,
 action TEXT NOT NULL CHECK(action IN ('created','updated','status_changed')),
 details_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(details_json)),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_project_events_project ON project_events(project_id,created_at);
