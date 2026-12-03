CREATE TABLE IF NOT EXISTS quotations (
 id TEXT PRIMARY KEY NOT NULL,
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
 supplier_id TEXT NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
 reference TEXT NOT NULL CHECK(length(trim(reference))>0),
 quote_date TEXT NOT NULL,
 valid_until TEXT,
 currency TEXT NOT NULL CHECK(currency GLOB '[A-Z][A-Z][A-Z]'),
 incoterm TEXT NOT NULL CHECK(incoterm IN ('EXW','FCA','CPT','CIP','DAP','DPU','DDP','FAS','FOB','CFR','CIF')),
 named_place TEXT NOT NULL CHECK(length(trim(named_place))>0),
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','received','reviewed','accepted','rejected','expired')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(supplier_id,reference),
 CHECK(valid_until IS NULL OR valid_until>=quote_date)
);
CREATE TABLE IF NOT EXISTS quotation_lines (
 id TEXT PRIMARY KEY NOT NULL,
 quotation_id TEXT NOT NULL REFERENCES quotations(id) ON DELETE RESTRICT,
 product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
 quantity_decimal TEXT NOT NULL,
 unit TEXT NOT NULL CHECK(length(trim(unit))>0),
 unit_price_decimal TEXT NOT NULL,
 notes TEXT
);
CREATE TABLE IF NOT EXISTS quotation_costs (
 id TEXT PRIMARY KEY NOT NULL,
 quotation_id TEXT NOT NULL REFERENCES quotations(id) ON DELETE RESTRICT,
 cost_type TEXT NOT NULL CHECK(cost_type IN ('packing','insurance','freight','customs','tax','local_delivery','other')),
 amount_decimal TEXT NOT NULL,
 currency TEXT NOT NULL CHECK(currency GLOB '[A-Z][A-Z][A-Z]'),
 included_in_price INTEGER NOT NULL DEFAULT 0 CHECK(included_in_price IN (0,1)),
 notes TEXT
);
CREATE INDEX IF NOT EXISTS quotations_project_idx ON quotations(project_id);
CREATE INDEX IF NOT EXISTS quotation_lines_quote_idx ON quotation_lines(quotation_id);
CREATE INDEX IF NOT EXISTS quotation_costs_quote_idx ON quotation_costs(quotation_id);
