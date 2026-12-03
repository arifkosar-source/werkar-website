CREATE TABLE IF NOT EXISTS fx_rates (
 id TEXT PRIMARY KEY NOT NULL,
 rate_date TEXT NOT NULL,
 source_currency TEXT NOT NULL CHECK(source_currency GLOB '[A-Z][A-Z][A-Z]'),
 target_currency TEXT NOT NULL CHECK(target_currency GLOB '[A-Z][A-Z][A-Z]'),
 rate_decimal TEXT NOT NULL CHECK(CAST(rate_decimal AS REAL)>0),
 source_name TEXT NOT NULL CHECK(length(trim(source_name))>0),
 source_reference TEXT NOT NULL CHECK(length(trim(source_reference))>0),
 recorded_by TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK(source_currency<>target_currency),
 UNIQUE(rate_date,source_currency,target_currency,source_name)
);
CREATE TRIGGER IF NOT EXISTS fx_rates_no_update BEFORE UPDATE ON fx_rates BEGIN SELECT RAISE(ABORT,'Historical rate is immutable'); END;
CREATE TRIGGER IF NOT EXISTS fx_rates_no_delete BEFORE DELETE ON fx_rates BEGIN SELECT RAISE(ABORT,'Historical rate is immutable'); END;
CREATE TABLE IF NOT EXISTS cost_entries (
 id TEXT PRIMARY KEY NOT NULL,
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
 transaction_date TEXT NOT NULL,
 cost_type TEXT NOT NULL CHECK(cost_type IN ('product','packing','insurance','freight','customs','tax','local_delivery','installation','other')),
 amount_decimal TEXT NOT NULL,
 currency TEXT NOT NULL CHECK(currency GLOB '[A-Z][A-Z][A-Z]'),
 cost_basis TEXT NOT NULL CHECK(cost_basis IN ('estimated','actual')),
 reference TEXT NOT NULL,
 recorded_by TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS cost_entries_project_idx ON cost_entries(project_id,transaction_date);
CREATE TABLE IF NOT EXISTS cost_conversions (
 cost_id TEXT NOT NULL REFERENCES cost_entries(id) ON DELETE RESTRICT,
 target_currency TEXT NOT NULL CHECK(target_currency GLOB '[A-Z][A-Z][A-Z]'),
 fx_rate_id TEXT NOT NULL REFERENCES fx_rates(id) ON DELETE RESTRICT,
 PRIMARY KEY(cost_id,target_currency)
);
