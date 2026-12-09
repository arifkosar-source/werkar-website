CREATE TABLE IF NOT EXISTS quotation_events (
 id TEXT PRIMARY KEY NOT NULL,
 quotation_id TEXT NOT NULL REFERENCES quotations(id) ON DELETE RESTRICT,
 previous_status TEXT NOT NULL,
 new_status TEXT NOT NULL,
 actor_id TEXT NOT NULL,
 reason TEXT NOT NULL CHECK(length(trim(reason))>0),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS purchase_orders (
 id TEXT PRIMARY KEY NOT NULL,
 quotation_id TEXT NOT NULL UNIQUE REFERENCES quotations(id) ON DELETE RESTRICT,
 order_number TEXT NOT NULL COLLATE NOCASE UNIQUE,
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','issued','acknowledged','cancelled','closed')),
 created_by TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER IF NOT EXISTS purchase_order_accepted_quote
BEFORE INSERT ON purchase_orders
WHEN NOT EXISTS (SELECT 1 FROM quotations WHERE id=NEW.quotation_id AND status='accepted')
BEGIN SELECT RAISE(ABORT,'Accepted quotation required'); END;
CREATE INDEX IF NOT EXISTS quotation_events_quote_idx ON quotation_events(quotation_id);
