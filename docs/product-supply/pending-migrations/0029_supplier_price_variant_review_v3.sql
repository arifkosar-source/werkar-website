-- ALTERNATIVE P2D5 CANDIDATE ONLY, replaces (not follows) v1/v2 0029 drafts.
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

-- Private source registry: no bytes, URLs, credentials or actual objects in this draft.
CREATE TABLE supplier_variant_catalogue_snapshots (
 product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
 revision INTEGER NOT NULL CHECK(typeof(revision)='integer' AND revision>0),
 sku TEXT NOT NULL COLLATE BINARY, brand TEXT NOT NULL, code TEXT NOT NULL, series TEXT NOT NULL, category TEXT NOT NULL,
 catalogue_sha256 TEXT NOT NULL CHECK(length(catalogue_sha256)=64 AND catalogue_sha256 NOT GLOB '*[^0-9a-f]*'),
 source_sha256 TEXT NOT NULL CHECK(length(source_sha256)=64 AND source_sha256 NOT GLOB '*[^0-9a-f]*'),
 PRIMARY KEY(product_id,revision)
);
CREATE TRIGGER variant_catalogue_append_guard BEFORE INSERT ON supplier_variant_catalogue_snapshots
BEGIN
 SELECT CASE WHEN NEW.revision<>COALESCE((SELECT MAX(revision) FROM supplier_variant_catalogue_snapshots WHERE product_id=NEW.product_id),0)+1
 OR NOT EXISTS(SELECT 1 FROM products WHERE id=NEW.product_id AND sku=NEW.sku COLLATE BINARY)
 THEN RAISE(ABORT,'Catalogue snapshot revision or SKU conflict') END;
END;
CREATE TRIGGER variant_catalogue_no_update BEFORE UPDATE ON supplier_variant_catalogue_snapshots
BEGIN SELECT RAISE(ABORT,'Catalogue snapshot immutable'); END;
CREATE TRIGGER variant_catalogue_no_delete BEFORE DELETE ON supplier_variant_catalogue_snapshots
BEGIN SELECT RAISE(ABORT,'Catalogue snapshot immutable'); END;

CREATE TABLE supplier_variant_evidence (
 ref TEXT NOT NULL CHECK(length(ref) BETWEEN 1 AND 80),
 revision INTEGER NOT NULL CHECK(typeof(revision)='integer' AND revision>0),
 supplier_id TEXT NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
 product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
 object_version TEXT NOT NULL CHECK(length(object_version) BETWEEN 1 AND 200),
 sha256 TEXT NOT NULL CHECK(length(sha256)=64 AND sha256 NOT GLOB '*[^0-9a-f]*'),
 byte_count INTEGER NOT NULL CHECK(typeof(byte_count)='integer' AND byte_count BETWEEN 1 AND 20971520),
 registered_by TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 PRIMARY KEY(ref,revision)
);
CREATE TRIGGER variant_evidence_append_guard BEFORE INSERT ON supplier_variant_evidence
BEGIN
 SELECT CASE WHEN NEW.revision<>COALESCE((SELECT MAX(revision) FROM supplier_variant_evidence WHERE ref=NEW.ref),0)+1
 OR EXISTS(SELECT 1 FROM supplier_variant_evidence WHERE ref=NEW.ref AND (supplier_id<>NEW.supplier_id OR product_id<>NEW.product_id OR object_version=NEW.object_version))
 OR NOT EXISTS(SELECT 1 FROM management_users u JOIN management_user_roles r ON r.user_id=u.id WHERE u.id=NEW.registered_by AND u.status='active' AND r.role IN ('administrator','procurement'))
 THEN RAISE(ABORT,'Evidence revision or authority conflict') END;
END;
CREATE TRIGGER variant_evidence_no_update BEFORE UPDATE ON supplier_variant_evidence
BEGIN SELECT RAISE(ABORT,'Evidence immutable'); END;
CREATE TRIGGER variant_evidence_no_delete BEFORE DELETE ON supplier_variant_evidence
BEGIN SELECT RAISE(ABORT,'Evidence immutable'); END;
CREATE TABLE supplier_variant_evidence_revocations (
 ref TEXT NOT NULL, revision INTEGER NOT NULL,
 actor_id TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 500),
 PRIMARY KEY(ref,revision),
 FOREIGN KEY(ref,revision) REFERENCES supplier_variant_evidence(ref,revision) ON DELETE RESTRICT
);
CREATE TRIGGER variant_evidence_revoke_guard BEFORE INSERT ON supplier_variant_evidence_revocations
BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM supplier_variant_evidence_revocations WHERE ref=NEW.ref AND revision=NEW.revision)
 OR NOT EXISTS(SELECT 1 FROM management_users u JOIN management_user_roles r ON r.user_id=u.id WHERE u.id=NEW.actor_id AND u.status='active' AND r.role='administrator')
 THEN RAISE(ABORT,'Evidence revocation conflict or authority') END;
END;
CREATE TRIGGER variant_evidence_revoke_no_update BEFORE UPDATE ON supplier_variant_evidence_revocations
BEGIN SELECT RAISE(ABORT,'Evidence revocation immutable'); END;
CREATE TRIGGER variant_evidence_revoke_no_delete BEFORE DELETE ON supplier_variant_evidence_revocations
BEGIN SELECT RAISE(ABORT,'Evidence revocation immutable'); END;
CREATE VIEW supplier_variant_current_catalogue AS
 SELECT c.* FROM supplier_variant_catalogue_snapshots c JOIN products p ON p.id=c.product_id
 WHERE c.revision=(SELECT MAX(revision) FROM supplier_variant_catalogue_snapshots WHERE product_id=c.product_id) AND c.sku=p.sku COLLATE BINARY;
CREATE VIEW supplier_variant_current_evidence AS
 SELECT e.* FROM supplier_variant_evidence e
 WHERE e.revision=(SELECT MAX(revision) FROM supplier_variant_evidence WHERE ref=e.ref)
 AND NOT EXISTS(SELECT 1 FROM supplier_variant_evidence_revocations r WHERE r.ref=e.ref AND r.revision=e.revision);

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
 catalogue_revision INTEGER NOT NULL CHECK(typeof(catalogue_revision)='integer' AND catalogue_revision>0),
 catalogue_sha256 TEXT NOT NULL CHECK(length(catalogue_sha256)=64 AND catalogue_sha256 NOT GLOB '*[^0-9a-f]*'),
 link_reference TEXT COLLATE BINARY CHECK(link_reference IS NULL OR length(link_reference)<=200),
 supplier_lifecycle_count INTEGER NOT NULL CHECK(typeof(supplier_lifecycle_count)='integer' AND supplier_lifecycle_count>=0),
 relationship_epoch INTEGER NOT NULL CHECK(typeof(relationship_epoch)='integer' AND relationship_epoch>0),
 scope_json TEXT NOT NULL CHECK(json_valid(scope_json) AND length(scope_json)<=20000 AND json_type(scope_json)='object'
   AND COALESCE(json_extract(scope_json,'$.schema'),'')='werkar-supplier-variant-v1'
   AND COALESCE(json_extract(scope_json,'$.kind'),'') IN ('configured','fixed_model')),
 scope_sha256 TEXT NOT NULL CHECK(length(scope_sha256)=64 AND scope_sha256 NOT GLOB '*[^0-9a-f]*'),
 canonical_json TEXT NOT NULL CHECK(json_valid(canonical_json) AND length(canonical_json)<=24000),
 snapshot_sha256 TEXT NOT NULL CHECK(length(snapshot_sha256)=64 AND snapshot_sha256 NOT GLOB '*[^0-9a-f]*'),
 evidence_ref TEXT NOT NULL CHECK(length(trim(evidence_ref)) BETWEEN 1 AND 500),
 evidence_revision INTEGER NOT NULL CHECK(typeof(evidence_revision)='integer' AND evidence_revision>0),
 evidence_sha256 TEXT NOT NULL CHECK(length(evidence_sha256)=64 AND evidence_sha256 NOT GLOB '*[^0-9a-f]*'),
 actor_id TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 500),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(binding_id,revision),
 FOREIGN KEY(evidence_ref,evidence_revision) REFERENCES supplier_variant_evidence(ref,revision) ON DELETE RESTRICT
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
 JOIN supplier_variant_current_catalogue c ON c.product_id=n.product_id AND c.revision=p.catalogue_revision AND c.catalogue_sha256=p.catalogue_sha256
 JOIN supplier_variant_current_evidence e ON e.ref=p.evidence_ref AND e.revision=p.evidence_revision AND e.sha256=p.evidence_sha256 AND e.product_id=n.product_id AND e.supplier_id=n.supplier_id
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
   AND p.catalogue_sku=NEW.catalogue_sku COLLATE BINARY AND p.catalogue_revision=NEW.catalogue_revision AND p.catalogue_sha256=NEW.catalogue_sha256 AND p.link_reference IS NEW.link_reference AND p.supplier_lifecycle_count=NEW.supplier_lifecycle_count
   AND p.relationship_epoch=NEW.relationship_epoch AND p.scope_json=NEW.scope_json AND p.scope_sha256=NEW.scope_sha256 AND p.canonical_json=NEW.canonical_json AND p.snapshot_sha256=NEW.snapshot_sha256
   AND p.evidence_ref=NEW.evidence_ref AND p.evidence_revision=NEW.evidence_revision AND p.evidence_sha256=NEW.evidence_sha256
 ) THEN RAISE(ABORT,'Review must reference the unchanged prior proposal') END;
 SELECT CASE WHEN NEW.state IN ('proposed','verified') AND NOT EXISTS(
  SELECT 1 FROM supplier_price_variant_identities i
  JOIN supplier_products sp ON sp.supplier_id=i.supplier_id AND sp.product_id=i.product_id
  JOIN products p ON p.id=i.product_id
  JOIN supplier_variant_current_catalogue c ON c.product_id=i.product_id AND c.revision=NEW.catalogue_revision AND c.catalogue_sha256=NEW.catalogue_sha256
  JOIN supplier_variant_current_evidence e ON e.ref=NEW.evidence_ref AND e.revision=NEW.evidence_revision AND e.sha256=NEW.evidence_sha256 AND e.product_id=i.product_id AND e.supplier_id=i.supplier_id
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
 r.revision,r.catalogue_sku,r.catalogue_revision,r.catalogue_sha256,r.relationship_epoch,r.scope_json,r.scope_sha256,r.canonical_json,r.snapshot_sha256,r.evidence_ref,r.evidence_revision,r.evidence_sha256,
 r.actor_id AS reviewed_by,r.created_at AS reviewed_at
FROM supplier_variant_current_slot i
JOIN supplier_price_variant_reviews r ON r.binding_id=i.id
JOIN supplier_products sp ON sp.supplier_id=i.supplier_id AND sp.product_id=i.product_id
JOIN products p ON p.id=i.product_id
JOIN supplier_variant_current_catalogue c ON c.product_id=i.product_id AND c.revision=r.catalogue_revision AND c.catalogue_sha256=r.catalogue_sha256
JOIN supplier_variant_current_evidence e ON e.ref=r.evidence_ref AND e.revision=r.evidence_revision AND e.sha256=r.evidence_sha256 AND e.product_id=i.product_id AND e.supplier_id=i.supplier_id
JOIN suppliers s ON s.id=i.supplier_id
WHERE r.revision=(SELECT MAX(v.revision) FROM supplier_price_variant_reviews v WHERE v.binding_id=i.id)
 AND r.relationship_epoch=(SELECT MAX(epoch) FROM supplier_variant_link_epochs WHERE supplier_id=i.supplier_id AND product_id=i.product_id)
 AND r.state='verified' AND p.sku=r.catalogue_sku COLLATE BINARY AND sp.supplier_reference IS r.link_reference
 AND r.supplier_lifecycle_count=(SELECT COUNT(*) FROM supplier_change_history h WHERE h.supplier_id=s.id AND h.action IN ('activate','deactivate','archive','restore'))
 AND s.status='approved' AND NOT EXISTS(SELECT 1 FROM supplier_archives a WHERE a.supplier_id=s.id);

-- Conditional operation plan, issued only by the trusted authorized adapter
-- after P2D3 preview. No raw session/challenge secret, document bytes, or URL.
-- Digest and canonical fields are checked cryptographically by that adapter;
-- SQLite is a persistence/transaction guard, not a cryptographic verifier.
-- Any role or status change invalidates all prior challenges even if reverted.
CREATE TABLE supplier_variant_actor_epochs (
 epoch INTEGER PRIMARY KEY AUTOINCREMENT, actor_id TEXT NOT NULL
);
INSERT INTO supplier_variant_actor_epochs(actor_id) SELECT id FROM management_users;
CREATE INDEX supplier_variant_actor_epoch_lookup ON supplier_variant_actor_epochs(actor_id,epoch);
CREATE TRIGGER variant_actor_epoch_no_explicit_id BEFORE INSERT ON supplier_variant_actor_epochs WHEN NEW.epoch<>-1
BEGIN SELECT RAISE(ABORT,'Actor epoch allocated by SQL'); END;
CREATE TRIGGER variant_actor_epoch_no_update BEFORE UPDATE ON supplier_variant_actor_epochs
BEGIN SELECT RAISE(ABORT,'Actor epoch append-only'); END;
CREATE TRIGGER variant_actor_epoch_no_delete BEFORE DELETE ON supplier_variant_actor_epochs
BEGIN SELECT RAISE(ABORT,'Actor epoch append-only'); END;
CREATE TRIGGER variant_actor_created AFTER INSERT ON management_users
BEGIN INSERT INTO supplier_variant_actor_epochs(actor_id) VALUES(NEW.id); END;
CREATE TRIGGER variant_actor_changed AFTER UPDATE OF status,identity_subject ON management_users
WHEN OLD.status IS NOT NEW.status OR OLD.identity_subject IS NOT NEW.identity_subject
BEGIN INSERT INTO supplier_variant_actor_epochs(actor_id) VALUES(NEW.id); END;
CREATE TRIGGER variant_role_added AFTER INSERT ON management_user_roles
BEGIN INSERT INTO supplier_variant_actor_epochs(actor_id) VALUES(NEW.user_id); END;
CREATE TRIGGER variant_role_deleted AFTER DELETE ON management_user_roles
BEGIN INSERT INTO supplier_variant_actor_epochs(actor_id) VALUES(OLD.user_id); END;
CREATE TRIGGER variant_role_updated AFTER UPDATE ON management_user_roles
BEGIN
 INSERT INTO supplier_variant_actor_epochs(actor_id) VALUES(OLD.user_id);
 INSERT INTO supplier_variant_actor_epochs(actor_id) SELECT NEW.user_id WHERE OLD.user_id IS NOT NEW.user_id;
END;
CREATE TABLE supplier_variant_review_challenges (
 challenge_hash TEXT PRIMARY KEY CHECK(length(challenge_hash)=64 AND challenge_hash NOT GLOB '*[^0-9a-f]*'),
 session_hash TEXT NOT NULL CHECK(length(session_hash)=64 AND session_hash NOT GLOB '*[^0-9a-f]*'),
 plan_sha256 TEXT NOT NULL CHECK(length(plan_sha256)=64 AND plan_sha256 NOT GLOB '*[^0-9a-f]*'),
 actor_id TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 actor_epoch INTEGER NOT NULL CHECK(typeof(actor_epoch)='integer' AND actor_epoch>0),
 action TEXT NOT NULL CHECK(action IN ('proposed','verified','rejected','revoked','supersede')),
 binding_id TEXT NOT NULL, successor_id TEXT,
 expected_revision INTEGER NOT NULL CHECK(typeof(expected_revision)='integer' AND expected_revision>=0),
 expected_state TEXT CHECK(expected_state IS NULL OR expected_state IN ('proposed','verified','rejected','revoked')),
 expected_previous_snapshot_sha256 TEXT,
 expected_slot TEXT,
 supplier_id TEXT NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
 product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
 supplier_reference TEXT NOT NULL, variant_label TEXT NOT NULL,
 collision_key TEXT NOT NULL CHECK(length(collision_key)=64 AND collision_key NOT GLOB '*[^0-9a-f]*'),
 catalogue_sku TEXT NOT NULL,
 catalogue_revision INTEGER NOT NULL,
 catalogue_sha256 TEXT NOT NULL,
 link_reference TEXT,
 supplier_lifecycle_count INTEGER NOT NULL,
 relationship_epoch INTEGER NOT NULL,
 scope_json TEXT NOT NULL, scope_sha256 TEXT NOT NULL, canonical_json TEXT NOT NULL, snapshot_sha256 TEXT NOT NULL,
 evidence_ref TEXT NOT NULL, evidence_revision INTEGER NOT NULL, evidence_sha256 TEXT NOT NULL,
 reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 500),
 issued_at INTEGER NOT NULL CHECK(typeof(issued_at)='integer'),
 expires_at INTEGER NOT NULL CHECK(typeof(expires_at)='integer' AND expires_at>issued_at AND expires_at<=issued_at+300),
 CHECK((action='supersede' AND successor_id IS NOT NULL AND successor_id<>binding_id) OR (action<>'supersede' AND successor_id IS NULL)),
 CHECK((expected_revision=0 AND action='proposed' AND expected_slot IS NULL AND expected_state IS NULL AND expected_previous_snapshot_sha256 IS NULL) OR
       (expected_revision>0 AND expected_slot=binding_id AND expected_state IS NOT NULL AND expected_previous_snapshot_sha256 IS NOT NULL))
);
CREATE TRIGGER variant_challenge_issue_guard BEFORE INSERT ON supplier_variant_review_challenges
BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM supplier_variant_review_challenges WHERE challenge_hash=NEW.challenge_hash)
 OR NEW.issued_at>unixepoch() OR NEW.expires_at<=unixepoch()
 OR NEW.actor_epoch IS NOT (SELECT MAX(epoch) FROM supplier_variant_actor_epochs WHERE actor_id=NEW.actor_id)
 OR NOT EXISTS(SELECT 1 FROM management_users u JOIN management_user_roles r ON r.user_id=u.id WHERE u.id=NEW.actor_id AND u.status='active'
 AND (r.role='administrator' OR (r.role='procurement' AND NEW.action='proposed')))
 THEN RAISE(ABORT,'Challenge issue authority, clock or conflict') END;
END;
CREATE TRIGGER variant_challenge_no_update BEFORE UPDATE ON supplier_variant_review_challenges
BEGIN SELECT RAISE(ABORT,'Challenge immutable'); END;
CREATE TRIGGER variant_challenge_no_delete BEFORE DELETE ON supplier_variant_review_challenges
BEGIN SELECT RAISE(ABORT,'Challenge immutable pending retention policy'); END;

-- Commit row is the one-use receipt. Insert it once in a single statement.
-- AFTER trigger creates the full domain change; any ABORT rolls all rows back.
CREATE TABLE supplier_variant_review_commits (
 challenge_hash TEXT PRIMARY KEY REFERENCES supplier_variant_review_challenges(challenge_hash) ON DELETE RESTRICT,
 session_hash TEXT NOT NULL,
 plan_sha256 TEXT NOT NULL,
 actor_id TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 committed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER variant_commit_no_update BEFORE UPDATE ON supplier_variant_review_commits
BEGIN SELECT RAISE(ABORT,'Commit receipt immutable'); END;
CREATE TRIGGER variant_commit_no_delete BEFORE DELETE ON supplier_variant_review_commits
BEGIN SELECT RAISE(ABORT,'Commit receipt immutable'); END;
CREATE TRIGGER variant_commit_validate BEFORE INSERT ON supplier_variant_review_commits
BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM supplier_variant_review_commits WHERE challenge_hash=NEW.challenge_hash)
 THEN RAISE(ABORT,'Challenge already consumed') END;
 SELECT CASE WHEN NOT EXISTS(
 SELECT 1 FROM supplier_variant_review_challenges c JOIN management_users u ON u.id=c.actor_id JOIN management_user_roles r ON r.user_id=u.id
 WHERE c.challenge_hash=NEW.challenge_hash AND c.session_hash=NEW.session_hash AND c.plan_sha256=NEW.plan_sha256 AND c.actor_id=NEW.actor_id
 AND c.issued_at<=unixepoch() AND c.expires_at>unixepoch() AND u.status='active'
 AND c.actor_epoch=(SELECT MAX(epoch) FROM supplier_variant_actor_epochs WHERE actor_id=c.actor_id)
 AND (r.role='administrator' OR (c.action='proposed' AND r.role='procurement'))
 AND c.expected_revision=COALESCE((SELECT MAX(revision) FROM supplier_price_variant_reviews WHERE binding_id=c.binding_id),0)
 AND c.expected_slot IS (SELECT id FROM supplier_variant_current_slot WHERE supplier_id=c.supplier_id AND collision_key=c.collision_key)
 AND (c.expected_revision=0 AND NOT EXISTS(SELECT 1 FROM supplier_price_variant_identities WHERE id=c.binding_id)
   OR c.expected_revision>0 AND EXISTS(SELECT 1 FROM supplier_price_variant_reviews p WHERE p.binding_id=c.binding_id AND p.revision=c.expected_revision
   AND p.state=c.expected_state AND p.snapshot_sha256=c.expected_previous_snapshot_sha256))
 AND (c.expected_revision=0 OR EXISTS(
 SELECT 1 FROM supplier_price_variant_identities i WHERE i.id=c.binding_id AND i.supplier_id=c.supplier_id
 AND i.supplier_reference=c.supplier_reference COLLATE BINARY AND i.variant_label=c.variant_label COLLATE BINARY AND i.collision_key=c.collision_key
 AND (c.action='supersede' AND i.product_id<>c.product_id OR c.action<>'supersede' AND i.product_id=c.product_id)))
 AND (c.successor_id IS NULL OR NOT EXISTS(SELECT 1 FROM supplier_price_variant_identities WHERE id=c.successor_id))
 ) THEN RAISE(ABORT,'Challenge expired, unauthorized or stale plan') END;
END;
CREATE VIEW supplier_variant_committed_challenges AS
 SELECT c.* FROM supplier_variant_review_challenges c JOIN supplier_variant_review_commits t ON t.challenge_hash=c.challenge_hash;

-- Block direct mutations without an exact matching receipt. Existing immutable
-- identity/revision keys and monotonic revision guards prevent replay of old
-- receipts. These checks assume a restricted trusted DB adapter (not raw SQL access).
CREATE TRIGGER variant_identity_requires_commit BEFORE INSERT ON supplier_price_variant_identities
BEGIN
 SELECT CASE WHEN NOT EXISTS(
 SELECT 1 FROM supplier_variant_committed_challenges c WHERE
 ((c.action='proposed' AND c.expected_revision=0 AND NEW.id=c.binding_id AND NEW.predecessor_id IS NULL) OR
  (c.action='supersede' AND NEW.id=c.successor_id AND NEW.predecessor_id=c.binding_id))
 AND NEW.supplier_id=c.supplier_id AND NEW.product_id=c.product_id AND NEW.supplier_reference=c.supplier_reference COLLATE BINARY
 AND NEW.variant_label=c.variant_label COLLATE BINARY AND NEW.collision_key=c.collision_key AND NEW.proposed_by=c.actor_id
 ) THEN RAISE(ABORT,'Identity requires exact committed plan') END;
END;
CREATE TRIGGER variant_review_requires_commit BEFORE INSERT ON supplier_price_variant_reviews
BEGIN
 SELECT CASE WHEN NOT EXISTS(
 SELECT 1 FROM supplier_variant_committed_challenges c WHERE
 ((c.action='supersede' AND NEW.binding_id=c.successor_id AND NEW.revision=1 AND NEW.state='proposed') OR
  (c.action<>'supersede' AND NEW.binding_id=c.binding_id AND NEW.revision=c.expected_revision+1 AND NEW.state=c.action))
 AND NEW.actor_id=c.actor_id AND NEW.reason=c.reason AND NEW.catalogue_sku=c.catalogue_sku COLLATE BINARY
 AND NEW.catalogue_revision=c.catalogue_revision AND NEW.catalogue_sha256=c.catalogue_sha256
 AND NEW.link_reference IS c.link_reference AND NEW.relationship_epoch=c.relationship_epoch
 AND NEW.supplier_lifecycle_count=c.supplier_lifecycle_count AND NEW.scope_json=c.scope_json AND NEW.scope_sha256=c.scope_sha256 AND NEW.canonical_json=c.canonical_json AND NEW.snapshot_sha256=c.snapshot_sha256
 AND NEW.evidence_ref=c.evidence_ref AND NEW.evidence_revision=c.evidence_revision AND NEW.evidence_sha256=c.evidence_sha256
 ) THEN RAISE(ABORT,'Review requires exact committed plan') END;
END;
CREATE TRIGGER variant_supersession_requires_commit BEFORE INSERT ON supplier_variant_supersessions
BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM supplier_variant_committed_challenges c WHERE c.action='supersede'
 AND NEW.old_binding_id=c.binding_id AND NEW.new_binding_id=c.successor_id AND NEW.old_revision=c.expected_revision AND NEW.actor_id=c.actor_id AND NEW.reason=c.reason)
 THEN RAISE(ABORT,'Supersession requires exact committed plan') END;
END;
CREATE TRIGGER variant_commit_execute AFTER INSERT ON supplier_variant_review_commits
BEGIN
 -- All three operations run in this one SQLite statement, fail as a unit.
 INSERT INTO supplier_price_variant_identities(id,supplier_id,product_id,supplier_reference,variant_label,collision_key,predecessor_id,proposed_by)
 SELECT CASE action WHEN 'supersede' THEN successor_id ELSE binding_id END,supplier_id,product_id,supplier_reference,variant_label,collision_key,
 CASE action WHEN 'supersede' THEN binding_id END,actor_id
 FROM supplier_variant_review_challenges WHERE challenge_hash=NEW.challenge_hash AND (action='supersede' OR (action='proposed' AND expected_revision=0));
 INSERT INTO supplier_price_variant_reviews(binding_id,revision,state,catalogue_sku,catalogue_revision,catalogue_sha256,link_reference,supplier_lifecycle_count,relationship_epoch,scope_json,scope_sha256,canonical_json,snapshot_sha256,evidence_ref,evidence_revision,evidence_sha256,actor_id,reason)
 SELECT CASE action WHEN 'supersede' THEN successor_id ELSE binding_id END,CASE action WHEN 'supersede' THEN 1 ELSE expected_revision+1 END,
 CASE action WHEN 'supersede' THEN 'proposed' ELSE action END,catalogue_sku,catalogue_revision,catalogue_sha256,link_reference,supplier_lifecycle_count,relationship_epoch,scope_json,scope_sha256,canonical_json,snapshot_sha256,evidence_ref,evidence_revision,evidence_sha256,actor_id,reason
 FROM supplier_variant_review_challenges WHERE challenge_hash=NEW.challenge_hash;
 INSERT INTO supplier_variant_supersessions(old_binding_id,new_binding_id,old_revision,actor_id,reason)
 SELECT binding_id,successor_id,expected_revision,actor_id,reason FROM supplier_variant_review_challenges WHERE challenge_hash=NEW.challenge_hash AND action='supersede';
 -- Defend against partial/no-op writes even if the outer caller used an
 -- inappropriate conflict policy. The actual adapter must use plain INSERT.
 SELECT CASE WHEN NOT EXISTS(
 SELECT 1 FROM supplier_variant_review_challenges c JOIN supplier_price_variant_reviews r
 ON r.binding_id=CASE c.action WHEN 'supersede' THEN c.successor_id ELSE c.binding_id END
 AND r.revision=CASE c.action WHEN 'supersede' THEN 1 ELSE c.expected_revision+1 END
 WHERE c.challenge_hash=NEW.challenge_hash AND r.actor_id=c.actor_id AND r.scope_sha256=c.scope_sha256 AND r.snapshot_sha256=c.snapshot_sha256
 AND (c.action<>'supersede' OR EXISTS(SELECT 1 FROM supplier_variant_supersessions e WHERE e.old_binding_id=c.binding_id AND e.new_binding_id=c.successor_id))
 ) THEN RAISE(ABORT,'Incomplete committed operation') END;
END;
