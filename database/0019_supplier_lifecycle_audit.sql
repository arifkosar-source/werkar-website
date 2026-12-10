CREATE TABLE IF NOT EXISTS supplier_change_history (
 id TEXT PRIMARY KEY NOT NULL,
 supplier_id TEXT NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
 actor_id TEXT NOT NULL,
 action TEXT NOT NULL CHECK(action IN ('create','update','activate','deactivate','archive','restore')),
 reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 500),
 old_values TEXT CHECK(old_values IS NULL OR json_valid(old_values)),
 new_values TEXT NOT NULL CHECK(json_valid(new_values)),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS supplier_history_lookup ON supplier_change_history(supplier_id,created_at,id);
CREATE TRIGGER IF NOT EXISTS supplier_history_no_update BEFORE UPDATE ON supplier_change_history
BEGIN SELECT RAISE(ABORT,'Supplier history is append-only'); END;
CREATE TRIGGER IF NOT EXISTS supplier_history_no_delete BEFORE DELETE ON supplier_change_history
BEGIN SELECT RAISE(ABORT,'Supplier history is append-only'); END;
CREATE TABLE IF NOT EXISTS supplier_archives (
 supplier_id TEXT PRIMARY KEY NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
 actor_id TEXT NOT NULL,
 reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 500),
 archived_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
