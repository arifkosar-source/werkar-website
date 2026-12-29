-- Additive candidate, NOT applied to live databases.
CREATE TABLE IF NOT EXISTS public_supplier_visibility (
 brand_id TEXT PRIMARY KEY CHECK(brand_id IN ('peksan','variodor','kent','tali','kleidco','enderpen','saray','kompen','dortek')),
 rule_json TEXT NOT NULL CHECK(json_valid(rule_json) AND json_type(rule_json,'$.defaultVisible') IN ('true','false') AND json_type(rule_json,'$.exceptions')='object'),
 revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0),
 actor TEXT NOT NULL CHECK(length(actor) BETWEEN 1 AND 255),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS public_supplier_visibility_audit (
 id INTEGER PRIMARY KEY,
 brand_id TEXT NOT NULL,
 old_rule TEXT NOT NULL,
 new_rule TEXT NOT NULL,
 revision INTEGER NOT NULL,
 actor TEXT NOT NULL,
 changed_at TEXT NOT NULL,
 UNIQUE(brand_id,revision)
);
CREATE TRIGGER IF NOT EXISTS public_supplier_visibility_revision
BEFORE UPDATE ON public_supplier_visibility
WHEN NEW.brand_id<>OLD.brand_id OR NEW.revision<>OLD.revision+1
BEGIN
 SELECT RAISE(ABORT,'Invalid publication revision');
END;
CREATE TRIGGER IF NOT EXISTS public_supplier_visibility_audit_update
AFTER UPDATE ON public_supplier_visibility
BEGIN
 INSERT INTO public_supplier_visibility_audit(brand_id,old_rule,new_rule,revision,actor,changed_at)
 VALUES(NEW.brand_id,OLD.rule_json,NEW.rule_json,NEW.revision,NEW.actor,NEW.updated_at);
END;
INSERT OR IGNORE INTO public_supplier_visibility(brand_id,rule_json,actor)
VALUES('peksan','{"defaultVisible":true,"exceptions":{}}','initial-baseline'),
('variodor','{"defaultVisible":true,"exceptions":{}}','initial-baseline'),
('kent','{"defaultVisible":true,"exceptions":{}}','initial-baseline'),
('tali','{"defaultVisible":true,"exceptions":{}}','initial-baseline'),
('kleidco','{"defaultVisible":true,"exceptions":{}}','initial-baseline'),
('enderpen','{"defaultVisible":true,"exceptions":{}}','initial-baseline'),
('saray','{"defaultVisible":true,"exceptions":{}}','initial-baseline'),
('kompen','{"defaultVisible":true,"exceptions":{}}','initial-baseline'),
('dortek','{"defaultVisible":false,"exceptions":{}}','initial-baseline');
CREATE TABLE IF NOT EXISTS public_supplier_publication_release (
 id INTEGER PRIMARY KEY CHECK(id=1),
 ready INTEGER NOT NULL CHECK(ready IN (0,1))
);
INSERT OR IGNORE INTO public_supplier_publication_release(id,ready) VALUES(1,0);
