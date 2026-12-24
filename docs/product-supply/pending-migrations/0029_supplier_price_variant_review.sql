-- REVIEW CANDIDATE ONLY. Not in database/; do not apply to staging or production.
-- Product/variant binding, not price approval. All reviewed evidence and transitions are append-only.
CREATE TABLE supplier_price_variant_identities (
 id TEXT PRIMARY KEY NOT NULL CHECK(length(trim(id)) BETWEEN 1 AND 80),
 supplier_id TEXT NOT NULL,
 product_id TEXT NOT NULL,
 supplier_reference TEXT NOT NULL COLLATE BINARY CHECK(length(trim(supplier_reference)) BETWEEN 1 AND 200 AND supplier_reference=trim(supplier_reference)),
 variant_label TEXT NOT NULL COLLATE BINARY CHECK(length(trim(variant_label)) BETWEEN 1 AND 500 AND variant_label=trim(variant_label)),
 proposed_by TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(supplier_id,product_id) REFERENCES supplier_products(supplier_id,product_id) ON DELETE RESTRICT,
 UNIQUE(supplier_id,supplier_reference COLLATE NOCASE,variant_label COLLATE NOCASE)
);

CREATE TABLE supplier_price_variant_reviews (
 binding_id TEXT NOT NULL REFERENCES supplier_price_variant_identities(id) ON DELETE RESTRICT,
 revision INTEGER NOT NULL CHECK(typeof(revision)='integer' AND revision BETWEEN 1 AND 2147483647),
 state TEXT NOT NULL CHECK(state IN ('proposed','verified','rejected','revoked')),
 catalogue_sku TEXT NOT NULL COLLATE BINARY CHECK(length(trim(catalogue_sku)) BETWEEN 1 AND 80 AND catalogue_sku=trim(catalogue_sku)),
 link_reference TEXT COLLATE BINARY CHECK(link_reference IS NULL OR length(link_reference)<=200),
 supplier_lifecycle_count INTEGER NOT NULL CHECK(typeof(supplier_lifecycle_count)='integer' AND supplier_lifecycle_count>=0),
 scope_json TEXT NOT NULL CHECK(json_valid(scope_json) AND length(scope_json)<=20000 AND json_type(scope_json)='object'
   AND COALESCE(json_extract(scope_json,'$.schema'),'')='werkar-supplier-variant-v1'
   AND COALESCE(json_extract(scope_json,'$.kind'),'') IN ('configured','fixed_model')),
 scope_sha256 TEXT NOT NULL CHECK(length(scope_sha256)=64 AND scope_sha256 NOT GLOB '*[^0-9a-f]*'),
 evidence_ref TEXT NOT NULL CHECK(length(trim(evidence_ref)) BETWEEN 1 AND 500),
 evidence_sha256 TEXT NOT NULL CHECK(length(evidence_sha256)=64 AND evidence_sha256 NOT GLOB '*[^0-9a-f]*'),
 actor_id TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 500),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(binding_id,revision)
);

CREATE TRIGGER supplier_price_identity_create_guard BEFORE INSERT ON supplier_price_variant_identities
BEGIN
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
   AND p.scope_json=NEW.scope_json AND p.scope_sha256=NEW.scope_sha256
   AND p.evidence_ref=NEW.evidence_ref AND p.evidence_sha256=NEW.evidence_sha256
 ) THEN RAISE(ABORT,'Review must reference the unchanged prior proposal') END;
 SELECT CASE WHEN NEW.state IN ('proposed','verified') AND NOT EXISTS(
  SELECT 1 FROM supplier_price_variant_identities i
  JOIN supplier_products sp ON sp.supplier_id=i.supplier_id AND sp.product_id=i.product_id
  JOIN products p ON p.id=i.product_id
  JOIN suppliers s ON s.id=i.supplier_id
  WHERE i.id=NEW.binding_id AND p.sku=NEW.catalogue_sku COLLATE BINARY AND sp.supplier_reference IS NEW.link_reference
   AND NEW.supplier_lifecycle_count=(SELECT COUNT(*) FROM supplier_change_history h WHERE h.supplier_id=s.id AND h.action IN ('activate','deactivate','archive','restore'))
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
 r.revision,r.catalogue_sku,r.scope_json,r.scope_sha256,r.evidence_ref,r.evidence_sha256,
 r.actor_id AS reviewed_by,r.created_at AS reviewed_at
FROM supplier_price_variant_identities i
JOIN supplier_price_variant_reviews r ON r.binding_id=i.id
JOIN supplier_products sp ON sp.supplier_id=i.supplier_id AND sp.product_id=i.product_id
JOIN products p ON p.id=i.product_id
JOIN suppliers s ON s.id=i.supplier_id
WHERE r.revision=(SELECT MAX(v.revision) FROM supplier_price_variant_reviews v WHERE v.binding_id=i.id)
 AND r.state='verified' AND p.sku=r.catalogue_sku COLLATE BINARY AND sp.supplier_reference IS r.link_reference
 AND r.supplier_lifecycle_count=(SELECT COUNT(*) FROM supplier_change_history h WHERE h.supplier_id=s.id AND h.action IN ('activate','deactivate','archive','restore'))
 AND s.status='approved' AND NOT EXISTS(SELECT 1 FROM supplier_archives a WHERE a.supplier_id=s.id);
