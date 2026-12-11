-- Add reversible project lifecycle state and auditable changes without deleting linked records.
CREATE TABLE IF NOT EXISTS project_lifecycle_state (
 project_id TEXT PRIMARY KEY NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
 status TEXT NOT NULL CHECK(status IN ('draft','planning','active','inactive','on_hold','completed','cancelled','archived')),
 previous_status TEXT NOT NULL CHECK(previous_status IN ('draft','planning','active','inactive','on_hold','completed','cancelled','archived')),
 changed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS project_change_events (
 id TEXT PRIMARY KEY NOT NULL,
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
 actor_id TEXT NOT NULL,
 action TEXT NOT NULL CHECK(action IN ('updated','activated','deactivated','cancelled','archived','restored')),
 reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 2000),
 old_values_json TEXT NOT NULL CHECK(json_valid(old_values_json)),
 new_values_json TEXT NOT NULL CHECK(json_valid(new_values_json)),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS project_change_events_project_idx ON project_change_events(project_id,created_at,id);
CREATE TRIGGER IF NOT EXISTS purchase_order_active_project
BEFORE INSERT ON purchase_orders
WHEN (SELECT COALESCE(s.status,p.status) FROM quotations q JOIN projects p ON p.id=q.project_id
 LEFT JOIN project_lifecycle_state s ON s.project_id=p.id WHERE q.id=NEW.quotation_id)
 NOT IN ('active','planning','draft','on_hold','completed')
BEGIN SELECT RAISE(ABORT,'Project is inactive, cancelled, or archived'); END;
