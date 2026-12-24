-- ALTERNATIVE P2D2 CANDIDATE ONLY, replaces (not follows) the original 0029 draft.
-- Do not apply to staging or production. Synthetic SQLite tests only.
-- Epoch events are append-only and track changes even if values later revert.
CREATE TABLE supplier_variant_link_epochs (
 epoch INTEGER PRIMARY KEY AUTOINCREMENT,
 supplier_id TEXT NOT NULL, product_id TEXT NOT NULL,
 action TEXT NOT NULL CHECK(action IN ('baseline','insert','update','delete','product_change','supplier_change','archive_change'))
);
CREATE INDEX supplier_variant_link_epoch_lookup ON supplier_variant_link_epochs(supplier_id,product_id,epoch);
INSERT INTO supplier_variant_link_epochs(supplier_id,product_id,action)
 SELECT supplier_id,product_id,'baseline' FROM supplier_products;
-- Prevent INSERT OR REPLACE from removing an existing epoch even when recursive
-- triggers are off, and refuse explicit positive epoch numbers. SQLite allocates
-- the next ID for the trigger-generated event (NEW.epoch is -1 when omitted).
CREATE TRIGGER supplier_variant_epoch_no_explicit_id BEFORE INSERT ON supplier_variant_link_epochs WHEN NEW.epoch<>-1
BEGIN SELECT RAISE(ABORT,'Relationship epoch must be allocated'); END;
CREATE TRIGGER supplier_variant_epoch_no_update BEFORE UPDATE ON supplier_variant_link_epochs
BEGIN SELECT RAISE(ABORT,'Relationship epoch is append-only'); END;
CREATE TRIGGER supplier_variant_epoch_no_delete BEFORE DELETE ON supplier_variant_link_epochs
BEGIN SELECT RAISE(ABORT,'Relationship epoch is append-only'); END;
CREATE TRIGGER supplier_variant_epoch_link_insert AFTER INSERT ON supplier_products
BEGIN INSERT INTO supplier_variant_link_epochs(supplier_id,product_id,action) VALUES(NEW.supplier_id,NEW.product_id,'insert'); END;
CREATE TRIGGER supplier_variant_epoch_link_delete AFTER DELETE ON supplier_products
BEGIN INSERT INTO supplier_variant_link_epochs(supplier_id,product_id,action) VALUES(OLD.supplier_id,OLD.product_id,'delete'); END;
CREATE TRIGGER supplier_variant_epoch_link_update AFTER UPDATE ON supplier_products
WHEN OLD.supplier_id IS NOT NEW.supplier_id OR OLD.product_id IS NOT NEW.product_id OR OLD.supplier_reference IS NOT NEW.supplier_reference
BEGIN
 INSERT INTO supplier_variant_link_epochs(supplier_id,product_id,action) VALUES(OLD.supplier_id,OLD.product_id,'update');
 INSERT INTO supplier_variant_link_epochs(supplier_id,product_id,action)
 SELECT NEW.supplier_id,NEW.product_id,'update' WHERE OLD.supplier_id IS NOT NEW.supplier_id OR OLD.product_id IS NOT NEW.product_id;
END;
-- Conservative invalidation on any product update (including catalogue fields).
CREATE TRIGGER supplier_variant_epoch_product_update AFTER UPDATE ON products
BEGIN INSERT INTO supplier_variant_link_epochs(supplier_id,product_id,action)
 SELECT supplier_id,product_id,'product_change' FROM supplier_products WHERE product_id=NEW.id; END;
CREATE TRIGGER supplier_variant_epoch_supplier_change AFTER UPDATE OF status ON suppliers WHEN OLD.status IS NOT NEW.status
BEGIN INSERT INTO supplier_variant_link_epochs(supplier_id,product_id,action)
 SELECT supplier_id,product_id,'supplier_change' FROM supplier_products WHERE supplier_id=NEW.id; END;
CREATE TRIGGER supplier_variant_epoch_archive_insert AFTER INSERT ON supplier_archives
BEGIN INSERT INTO supplier_variant_link_epochs(supplier_id,product_id,action)
 SELECT supplier_id,product_id,'archive_change' FROM supplier_products WHERE supplier_id=NEW.supplier_id; END;
CREATE TRIGGER supplier_variant_epoch_archive_delete AFTER DELETE ON supplier_archives
BEGIN INSERT INTO supplier_variant_link_epochs(supplier_id,product_id,action)
 SELECT supplier_id,product_id,'archive_change' FROM supplier_products WHERE supplier_id=OLD.supplier_id; END;
CREATE TRIGGER supplier_variant_epoch_archive_update AFTER UPDATE ON supplier_archives
BEGIN INSERT INTO supplier_variant_link_epochs(supplier_id,product_id,action)
 SELECT supplier_id,product_id,'archive_change' FROM supplier_products WHERE supplier_id IN (OLD.supplier_id,NEW.supplier_id); END;

-- Product/variant binding, not price approval. All reviewed evidence and transitions are append-only.
CREATE TABLE supplier_price_variant_identities (
 id TEXT PRIMARY KEY NOT NULL CHECK(length(trim(id)) BETWEEN 1 AND 80),
 supplier_id TEXT NOT NULL,
 product_id TEXT NOT NULL,
 supplier_reference TEXT NOT NULL COLLATE BINARY CHECK(length(trim(supplier_reference)) BETWEEN 1 AND 200 AND supplier_reference=trim(supplier_reference)),
 variant_label TEXT NOT NULL COLLATE BINARY CHECK(length(trim(variant_label)) BETWEEN 1 AND 500 AND variant_label=trim(variant_label)),
 collision_key TEXT NOT NULL CHECK(length(collision_key)=64 AND collision_key NOT GLOB '*[^0-9a-f]*'),
 predecessor_id TEXT UNIQUE REFERENCES supplier_price_variant_identities(id) ON DELETE RESTRICT,
 proposed_by TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(supplier_id) REFERENCES suppliers(id) ON DELETE RESTRICT,
 FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE RESTRICT
);

-- Initial slot root is unique; successor must preserve exact original tuple.
CREATE UNIQUE INDEX supplier_variant_root_collision ON supplier_price_variant_identities(supplier_id,collision_key) WHERE predecessor_id IS NULL;
CREATE UNIQUE INDEX supplier_variant_root_ascii_collision ON supplier_price_variant_identities(supplier_id,supplier_reference COLLATE NOCASE,variant_label COLLATE NOCASE) WHERE predecessor_id IS NULL;

CREATE TABLE supplier_price_variant_reviews (
 binding_id TEXT NOT NULL REFERENCES supplier_price_variant_identities(id) ON DELETE RESTRICT,
 revision INTEGER NOT NULL CHECK(typeof(revision)='integer' AND revision BETWEEN 1 AND 2147483647),
 state TEXT NOT NULL CHECK(state IN ('proposed','verified','rejected','revoked')),
 catalogue_sku TEXT NOT NULL COLLATE BINARY CHECK(length(trim(catalogue_sku)) BETWEEN 1 AND 80 AND catalogue_sku=trim(catalogue_sku)),
 link_reference TEXT COLLATE BINARY CHECK(link_reference IS NULL OR length(link_reference)<=200),
 supplier_lifecycle_count INTEGER NOT NULL CHECK(typeof(supplier_lifecycle_count)='integer' AND supplier_lifecycle_count>=0),
 relationship_epoch INTEGER NOT NULL CHECK(typeof(relationship_epoch)='integer' AND relationship_epoch>0),
 scope_json TEXT NOT NULL CHECK(json_valid(scope_json) AND length(scope_json)<=20000 AND json_type(scope_json)='object'
   AND COALESCE(json_extract(scope_json,'$.schema'),'')='werkar-supplier-variant-v1'
   AND COALESCE(json_extract(scope_json,'$.kind'),'') IN ('configured','fixed_model')),
 scope_sha256 TEXT NOT NULL CHECK(length(scope_sha256)=64 AND scope_sha256 NOT GLOB '*[^0-9a-f]*'),
 evidence_ref TEXT NOT NULL CHECK(length(trim(evidence_ref)) BETWEEN 1 AND 500),
 evidence_revision INTEGER NOT NULL CHECK(typeof(evidence_revision)='integer' AND evidence_revision>0),
 evidence_sha256 TEXT NOT NULL CHECK(length(evidence_sha256)=64 AND evidence_sha256 NOT GLOB '*[^0-9a-f]*'),
 actor_id TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 500),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(binding_id,revision)
);

CREATE TABLE supplier_variant_supersessions (
 old_binding_id TEXT PRIMARY KEY REFERENCES supplier_price_variant_identities(id) ON DELETE RESTRICT,
 new_binding_id TEXT NOT NULL UNIQUE REFERENCES supplier_price_variant_identities(id) ON DELETE RESTRICT,
 old_revision INTEGER NOT NULL,
 actor_id TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 500),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(old_binding_id,old_revision) REFERENCES supplier_price_variant_reviews(binding_id,revision) ON DELETE RESTRICT
);
-- A root or an activated successor that has not been superseded is the only current slot.
CREATE VIEW supplier_variant_current_slot AS
 SELECT i.* FROM supplier_price_variant_identities i
 WHERE (i.predecessor_id IS NULL OR EXISTS(SELECT 1 FROM supplier_variant_supersessions e WHERE e.new_binding_id=i.id))
 AND NOT EXISTS(SELECT 1 FROM supplier_variant_supersessions e WHERE e.old_binding_id=i.id);

CREATE TRIGGER supplier_variant_supersession_guard BEFORE INSERT ON supplier_variant_supersessions
BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM supplier_variant_supersessions e WHERE e.old_binding_id=NEW.old_binding_id OR e.new_binding_id=NEW.new_binding_id)
 THEN RAISE(ABORT,'Supersession conflict') END;
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM management_users u JOIN management_user_roles r ON r.user_id=u.id
 WHERE u.id=NEW.actor_id AND u.status='active' AND r.role='administrator') THEN RAISE(ABORT,'Supersession administrator required') END;
 SELECT CASE WHEN NOT EXISTS(
 SELECT 1 FROM supplier_variant_current_slot o JOIN supplier_price_variant_identities n ON n.predecessor_id=o.id
 JOIN supplier_price_variant_reviews r ON r.binding_id=o.id AND r.revision=NEW.old_revision
 JOIN supplier_price_variant_reviews p ON p.binding_id=n.id AND p.revision=1
 JOIN supplier_products sp ON sp.supplier_id=n.supplier_id AND sp.product_id=n.product_id
 JOIN suppliers s ON s.id=n.supplier_id
 JOIN products product ON product.id=n.product_id
 WHERE o.id=NEW.old_binding_id AND n.id=NEW.new_binding_id AND n.proposed_by=NEW.actor_id
 AND r.state IN ('rejected','revoked') AND r.revision=(SELECT MAX(revision) FROM supplier_price_variant_reviews WHERE binding_id=o.id)
 AND p.state='proposed' AND p.revision=(SELECT MAX(revision) FROM supplier_price_variant_reviews WHERE binding_id=n.id)
 AND p.relationship_epoch=(SELECT MAX(epoch) FROM supplier_variant_link_epochs WHERE supplier_id=n.supplier_id AND product_id=n.product_id)
 AND p.catalogue_sku=product.sku COLLATE BINARY AND p.link_reference IS sp.supplier_reference
 AND p.supplier_lifecycle_count=(SELECT COUNT(*) FROM supplier_change_history h WHERE h.supplier_id=s.id AND h.action IN ('activate','deactivate','archive','restore'))
 AND s.status IN ('approved','pending') AND NOT EXISTS(SELECT 1 FROM supplier_archives a WHERE a.supplier_id=s.id)
 AND (p.evidence_ref<>r.evidence_ref OR p.evidence_revision<>r.evidence_revision)
 ) THEN RAISE(ABORT,'Supersession requires closed current binding and new current proposal/evidence') END;
END;
CREATE TRIGGER supplier_variant_supersession_no_update BEFORE UPDATE ON supplier_variant_supersessions
BEGIN SELECT RAISE(ABORT,'Supersession event is append-only'); END;
CREATE TRIGGER supplier_variant_supersession_no_delete BEFORE DELETE ON supplier_variant_supersessions
BEGIN SELECT RAISE(ABORT,'Supersession event is append-only'); END;

CREATE TRIGGER supplier_price_identity_create_guard BEFORE INSERT ON supplier_price_variant_identities
BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM supplier_price_variant_identities i WHERE i.id=NEW.id OR (NEW.predecessor_id IS NOT NULL AND i.predecessor_id=NEW.predecessor_id))
 THEN RAISE(ABORT,'Identity creation conflict') END;
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM supplier_products sp WHERE sp.supplier_id=NEW.supplier_id AND sp.product_id=NEW.product_id)
 THEN RAISE(ABORT,'Supplier product link required') END;
 SELECT CASE WHEN NEW.predecessor_id IS NULL AND EXISTS(
 SELECT 1 FROM supplier_price_variant_identities i WHERE i.supplier_id=NEW.supplier_id AND
 (i.collision_key=NEW.collision_key OR (i.supplier_reference=NEW.supplier_reference COLLATE NOCASE AND i.variant_label=NEW.variant_label COLLATE NOCASE)))
 THEN RAISE(ABORT,'Variant collision') END;
 SELECT CASE WHEN NEW.predecessor_id IS NOT NULL AND NOT EXISTS(
 SELECT 1 FROM supplier_variant_current_slot o JOIN supplier_price_variant_reviews r ON r.binding_id=o.id
 JOIN management_users u ON u.id=NEW.proposed_by JOIN management_user_roles ur ON ur.user_id=u.id
 WHERE o.id=NEW.predecessor_id AND o.supplier_id=NEW.supplier_id AND o.product_id<>NEW.product_id
 AND o.supplier_reference=NEW.supplier_reference COLLATE BINARY AND o.variant_label=NEW.variant_label COLLATE BINARY AND o.collision_key=NEW.collision_key
 AND r.revision=(SELECT MAX(revision) FROM supplier_price_variant_reviews WHERE binding_id=o.id) AND r.state IN ('rejected','revoked')
 AND u.status='active' AND ur.role='administrator')
 THEN RAISE(ABORT,'Successor requires administrator and closed current identity') END;
 SELECT CASE WHEN NOT EXISTS(
  SELECT 1 FROM management_users u JOIN management_user_roles r ON r.user_id=u.id
  WHERE u.id=NEW.proposed_by AND u.status='active' AND r.role IN ('administrator','procurement')
 ) THEN RAISE(ABORT,'Variant proposal role required') END;
 SELECT CASE WHEN NOT EXISTS(
  SELECT 1 FROM suppliers s WHERE s.id=NEW.supplier_id AND s.status IN ('pending','approved')
  AND NOT EXISTS(SELECT 1 FROM supplier_archives a WHERE a.supplier_id=s.id)
 ) THEN RAISE(ABORT,'Supplier unavailable') END;
END;

CREATE TRIGGER supplier_price_identity_no_update BEFORE UPDATE ON supplier_price_variant_identities
BEGIN SELECT RAISE(ABORT,'Variant identity is immutable'); END;
CREATE TRIGGER supplier_price_identity_no_delete BEFORE DELETE ON supplier_price_variant_identities
BEGIN SELECT RAISE(ABORT,'Variant identity is immutable'); END;
CREATE TRIGGER supplier_price_review_no_update BEFORE UPDATE ON supplier_price_variant_reviews
BEGIN SELECT RAISE(ABORT,'Variant review is append-only'); END;
CREATE TRIGGER supplier_price_review_no_delete BEFORE DELETE ON supplier_price_variant_reviews
BEGIN SELECT RAISE(ABORT,'Variant review is append-only'); END;

CREATE TRIGGER supplier_price_review_guard BEFORE INSERT ON supplier_price_variant_reviews
BEGIN
 -- The one exception permits a new successor's initial proposal within the
 -- atomic supersession transaction; it cannot be verified before activation.
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM supplier_variant_current_slot WHERE id=NEW.binding_id)
 AND NOT (NEW.revision=1 AND NEW.state='proposed' AND EXISTS(
 SELECT 1 FROM supplier_price_variant_identities n JOIN supplier_variant_current_slot o ON o.id=n.predecessor_id
 WHERE n.id=NEW.binding_id AND NEW.actor_id=n.proposed_by))
 THEN RAISE(ABORT,'Binding is not current') END;
 SELECT CASE WHEN EXISTS(SELECT 1 FROM supplier_price_variant_identities i WHERE i.predecessor_id=NEW.binding_id)
 THEN RAISE(ABORT,'Predecessor closed for supersession') END;

 SELECT CASE WHEN NOT EXISTS(
  SELECT 1 FROM management_users u JOIN management_user_roles r ON r.user_id=u.id
  WHERE u.id=NEW.actor_id AND u.status='active'
  AND (r.role='administrator' OR (NEW.state='proposed' AND r.role='procurement'))
 ) THEN RAISE(ABORT,'Variant review role required') END;
 SELECT CASE WHEN NEW.revision<>COALESCE(
   (SELECT MAX(v.revision) FROM supplier_price_variant_reviews v WHERE v.binding_id=NEW.binding_id),0)+1
 THEN RAISE(ABORT,'Variant review revision conflict') END;
 SELECT CASE WHEN NEW.state<>'proposed' AND NOT EXISTS(
  SELECT 1 FROM supplier_price_variant_reviews p WHERE p.binding_id=NEW.binding_id AND p.revision=NEW.revision-1
   AND ((NEW.state IN ('verified','rejected') AND p.state='proposed') OR (NEW.state='revoked' AND p.state='verified'))
   AND p.catalogue_sku=NEW.catalogue_sku COLLATE BINARY AND p.link_reference IS NEW.link_reference AND p.supplier_lifecycle_count=NEW.supplier_lifecycle_count
   AND p.relationship_epoch=NEW.relationship_epoch AND p.scope_json=NEW.scope_json AND p.scope_sha256=NEW.scope_sha256
   AND p.evidence_ref=NEW.evidence_ref AND p.evidence_revision=NEW.evidence_revision AND p.evidence_sha256=NEW.evidence_sha256
 ) THEN RAISE(ABORT,'Review must reference the unchanged prior proposal') END;
 SELECT CASE WHEN NEW.state IN ('proposed','verified') AND NOT EXISTS(
  SELECT 1 FROM supplier_price_variant_identities i
  JOIN supplier_products sp ON sp.supplier_id=i.supplier_id AND sp.product_id=i.product_id
  JOIN products p ON p.id=i.product_id
  JOIN suppliers s ON s.id=i.supplier_id
  WHERE i.id=NEW.binding_id AND p.sku=NEW.catalogue_sku COLLATE BINARY AND sp.supplier_reference IS NEW.link_reference
   AND NEW.supplier_lifecycle_count=(SELECT COUNT(*) FROM supplier_change_history h WHERE h.supplier_id=s.id AND h.action IN ('activate','deactivate','archive','restore'))
   AND NEW.relationship_epoch=(SELECT MAX(epoch) FROM supplier_variant_link_epochs WHERE supplier_id=i.supplier_id AND product_id=i.product_id)
   AND (s.status='approved' OR (NEW.state='proposed' AND s.status='pending'))
   AND NOT EXISTS(SELECT 1 FROM supplier_archives a WHERE a.supplier_id=s.id)
 ) THEN RAISE(ABORT,'Current supplier/product relationship requires review') END;
END;

-- The latest verified review is eligible for read-only matching only while the
-- approved supplier, product SKU and model-level supplier link remain unchanged.
-- A new proposal, rejection, revocation, archived/inactive supplier or changed
-- relationship makes the current view disappear without rewriting history.
CREATE VIEW supplier_price_current_verified_variants AS
SELECT i.id AS binding_id,i.supplier_id,i.product_id,i.supplier_reference,i.variant_label,
 r.revision,r.catalogue_sku,r.relationship_epoch,r.scope_json,r.scope_sha256,r.evidence_ref,r.evidence_revision,r.evidence_sha256,
 r.actor_id AS reviewed_by,r.created_at AS reviewed_at
FROM supplier_variant_current_slot i
JOIN supplier_price_variant_reviews r ON r.binding_id=i.id
JOIN supplier_products sp ON sp.supplier_id=i.supplier_id AND sp.product_id=i.product_id
JOIN products p ON p.id=i.product_id
JOIN suppliers s ON s.id=i.supplier_id
WHERE r.revision=(SELECT MAX(v.revision) FROM supplier_price_variant_reviews v WHERE v.binding_id=i.id)
 AND r.relationship_epoch=(SELECT MAX(epoch) FROM supplier_variant_link_epochs WHERE supplier_id=i.supplier_id AND product_id=i.product_id)
 AND r.state='verified' AND p.sku=r.catalogue_sku COLLATE BINARY AND sp.supplier_reference IS r.link_reference
 AND r.supplier_lifecycle_count=(SELECT COUNT(*) FROM supplier_change_history h WHERE h.supplier_id=s.id AND h.action IN ('activate','deactivate','archive','restore'))
 AND s.status='approved' AND NOT EXISTS(SELECT 1 FROM supplier_archives a WHERE a.supplier_id=s.id);
