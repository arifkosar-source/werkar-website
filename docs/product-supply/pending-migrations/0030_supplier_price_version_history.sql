-- P3B REVIEW CANDIDATE ONLY, depends on alternative 0029 v3, not v1/v2.
-- Never apply to staging/production without separate approval. No actual data.
-- Private original XLSX metadata only (server adapter verifies exact bytes,
-- upload/supplier authorization, immutable version and hash; no URL or bytes).
CREATE TABLE supplier_price_source_files (
 supplier_id TEXT NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
 source_sha256 TEXT NOT NULL CHECK(length(source_sha256)=64 AND source_sha256 NOT GLOB '*[^0-9a-f]*'),
 object_version TEXT NOT NULL CHECK(length(object_version) BETWEEN 1 AND 200),
 byte_count INTEGER NOT NULL CHECK(typeof(byte_count)='integer' AND byte_count BETWEEN 1 AND 5242880),
 registered_by TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 registered_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(supplier_id,source_sha256),
 UNIQUE(supplier_id,object_version)
);
CREATE TRIGGER price_source_register_guard BEFORE INSERT ON supplier_price_source_files
BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM supplier_price_source_files f WHERE f.supplier_id=NEW.supplier_id AND (f.source_sha256=NEW.source_sha256 OR f.object_version=NEW.object_version))
 OR NOT EXISTS(SELECT 1 FROM management_users u JOIN management_user_roles r ON r.user_id=u.id WHERE u.id=NEW.registered_by AND u.status='active' AND r.role IN ('administrator','procurement'))
 OR NOT EXISTS(SELECT 1 FROM suppliers s WHERE s.id=NEW.supplier_id AND s.status='approved' AND NOT EXISTS(SELECT 1 FROM supplier_archives a WHERE a.supplier_id=s.id))
 THEN RAISE(ABORT,'Source registration conflict or unavailable supplier') END;
END;
CREATE TRIGGER price_source_no_update BEFORE UPDATE ON supplier_price_source_files
BEGIN SELECT RAISE(ABORT,'Source metadata immutable'); END;
CREATE TRIGGER price_source_no_delete BEFORE DELETE ON supplier_price_source_files
BEGIN SELECT RAISE(ABORT,'Source history immutable'); END;
CREATE TABLE supplier_price_source_revocations (
 supplier_id TEXT NOT NULL, source_sha256 TEXT NOT NULL,
 actor_id TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 500),
 revoked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(supplier_id,source_sha256),
 FOREIGN KEY(supplier_id,source_sha256) REFERENCES supplier_price_source_files(supplier_id,source_sha256) ON DELETE RESTRICT
);
CREATE TRIGGER price_source_revoke_guard BEFORE INSERT ON supplier_price_source_revocations
BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM supplier_price_source_revocations r WHERE r.supplier_id=NEW.supplier_id AND r.source_sha256=NEW.source_sha256)
 OR NOT EXISTS(SELECT 1 FROM management_users u JOIN management_user_roles r ON r.user_id=u.id WHERE u.id=NEW.actor_id AND u.status='active' AND r.role='administrator')
 THEN RAISE(ABORT,'Source revoke conflict or role') END;
END;
CREATE TRIGGER price_source_revocation_no_update BEFORE UPDATE ON supplier_price_source_revocations
BEGIN SELECT RAISE(ABORT,'Source revocation immutable'); END;
CREATE TRIGGER price_source_revocation_no_delete BEFORE DELETE ON supplier_price_source_revocations
BEGIN SELECT RAISE(ABORT,'Source revocation immutable'); END;
CREATE VIEW supplier_price_current_sources AS
 SELECT f.* FROM supplier_price_source_files f
 WHERE NOT EXISTS(SELECT 1 FROM supplier_price_source_revocations r WHERE r.supplier_id=f.supplier_id AND r.source_sha256=f.source_sha256);

-- Only an authenticated server adapter may issue a challenge after re-parsing
-- the original file, validating every snapshot and computing canonical plan SHA.
-- Actual durable one-use claim must precede commit attempt, even on SQL rollback.
-- Bounded candidate: at most 100 selected lines and <= 1 MiB serialized plan.
CREATE TABLE supplier_price_approval_challenges (
 challenge_hash TEXT PRIMARY KEY CHECK(length(challenge_hash)=64 AND challenge_hash NOT GLOB '*[^0-9a-f]*'),
 session_hash TEXT NOT NULL CHECK(length(session_hash)=64 AND session_hash NOT GLOB '*[^0-9a-f]*'),
 plan_sha256 TEXT NOT NULL CHECK(length(plan_sha256)=64 AND plan_sha256 NOT GLOB '*[^0-9a-f]*'),
 actor_id TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 actor_epoch INTEGER NOT NULL CHECK(typeof(actor_epoch)='integer' AND actor_epoch>0),
 supplier_id TEXT NOT NULL,
 source_sha256 TEXT NOT NULL,
 preview_sha256 TEXT NOT NULL CHECK(length(preview_sha256)=64 AND preview_sha256 NOT GLOB '*[^0-9a-f]*'),
 as_of TEXT NOT NULL CHECK(length(as_of)=10 AND date(as_of,'+0 days') IS as_of),
 plan_json TEXT NOT NULL CHECK(json_valid(plan_json) AND length(CAST(plan_json AS BLOB))<=1048576),
 issued_at INTEGER NOT NULL CHECK(typeof(issued_at)='integer'),
 expires_at INTEGER NOT NULL CHECK(typeof(expires_at)='integer' AND expires_at>issued_at AND expires_at<=issued_at+300),
 FOREIGN KEY(supplier_id,source_sha256) REFERENCES supplier_price_source_files(supplier_id,source_sha256) ON DELETE RESTRICT
);
CREATE TRIGGER price_challenge_guard BEFORE INSERT ON supplier_price_approval_challenges
BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM supplier_price_approval_challenges WHERE challenge_hash=NEW.challenge_hash)
 OR NEW.issued_at>unixepoch() OR NEW.expires_at<=unixepoch()
 OR NEW.as_of<>date(unixepoch(),'unixepoch')
 OR NEW.actor_epoch IS NOT (SELECT MAX(epoch) FROM supplier_variant_actor_epochs WHERE actor_id=NEW.actor_id)
 OR NOT EXISTS(SELECT 1 FROM management_users u JOIN management_user_roles r ON r.user_id=u.id WHERE u.id=NEW.actor_id AND u.status='active' AND r.role='administrator')
 OR NOT EXISTS(SELECT 1 FROM supplier_price_current_sources f WHERE f.supplier_id=NEW.supplier_id AND f.source_sha256=NEW.source_sha256)
 THEN RAISE(ABORT,'Price challenge authority, source or clock conflict') END;
 SELECT CASE WHEN json_extract(NEW.plan_json,'$.schema') IS NOT 'werkar-price-version-approval-plan-v1'
 OR json_extract(NEW.plan_json,'$.supplier_id') IS NOT NEW.supplier_id
 OR json_extract(NEW.plan_json,'$.source_sha256') IS NOT NEW.source_sha256
 OR json_extract(NEW.plan_json,'$.preview_sha256') IS NOT NEW.preview_sha256
 OR json_extract(NEW.plan_json,'$.as_of') IS NOT NEW.as_of
 OR json_extract(NEW.plan_json,'$.actor_id') IS NOT NEW.actor_id
 OR json_extract(NEW.plan_json,'$.actor_epoch') IS NOT NEW.actor_epoch
 OR json_type(NEW.plan_json,'$.writes_performed') IS NOT 'false' OR json_type(NEW.plan_json,'$.eligible_for_order') IS NOT 'false'
 OR json_type(NEW.plan_json,'$.reason') IS NOT 'text' OR length(trim(json_extract(NEW.plan_json,'$.reason'))) NOT BETWEEN 1 AND 500
 OR json_type(NEW.plan_json,'$.versions') IS NOT 'array' OR json_array_length(NEW.plan_json,'$.versions') NOT BETWEEN 1 AND 100
 OR json_type(NEW.plan_json,'$.selected_rows') IS NOT 'array' OR json_array_length(NEW.plan_json,'$.selected_rows')<>json_array_length(NEW.plan_json,'$.versions')
 OR EXISTS(SELECT 1 FROM json_each(NEW.plan_json,'$.selected_rows') r WHERE r.type<>'integer' OR r.value NOT BETWEEN 8 AND 2007)
 OR (SELECT count(DISTINCT value) FROM json_each(NEW.plan_json,'$.selected_rows'))<>json_array_length(NEW.plan_json,'$.selected_rows')
 OR (SELECT count(DISTINCT json_extract(value,'$.binding_id')) FROM json_each(NEW.plan_json,'$.versions'))<>json_array_length(NEW.plan_json,'$.versions')
 OR (SELECT count(DISTINCT json_extract(value,'$.source.row')) FROM json_each(NEW.plan_json,'$.versions'))<>json_array_length(NEW.plan_json,'$.versions')
 OR EXISTS(SELECT 1 FROM json_each(NEW.plan_json,'$.versions') v WHERE
  json_extract(v.value,'$.schema') IS NOT 'werkar-price-version-v1'
  OR json_extract(v.value,'$.supplier_id') IS NOT NEW.supplier_id OR json_extract(v.value,'$.source.sha256') IS NOT NEW.source_sha256
  OR json_extract(v.value,'$.recorded_as_of') IS NOT NEW.as_of OR NOT EXISTS(SELECT 1 FROM json_each(NEW.plan_json,'$.selected_rows') r WHERE r.value=json_extract(v.value,'$.source.row')))
 THEN RAISE(ABORT,'Invalid bounded price approval plan') END;
END;
CREATE TRIGGER price_challenge_no_update BEFORE UPDATE ON supplier_price_approval_challenges
BEGIN SELECT RAISE(ABORT,'Price challenge immutable'); END;
CREATE TRIGGER price_challenge_no_delete BEFORE DELETE ON supplier_price_approval_challenges
BEGIN SELECT RAISE(ABORT,'Price challenge immutable pending retention policy'); END;
CREATE TABLE supplier_price_approval_receipts (
 challenge_hash TEXT PRIMARY KEY REFERENCES supplier_price_approval_challenges(challenge_hash) ON DELETE RESTRICT,
 session_hash TEXT NOT NULL, plan_sha256 TEXT NOT NULL,
 actor_id TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 approved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER price_receipt_no_update BEFORE UPDATE ON supplier_price_approval_receipts
BEGIN SELECT RAISE(ABORT,'Price receipt immutable'); END;
CREATE TRIGGER price_receipt_no_delete BEFORE DELETE ON supplier_price_approval_receipts
BEGIN SELECT RAISE(ABORT,'Price receipt immutable'); END;

-- Store exact candidate JSON for audit; generated typed lookup fields are derived
-- from it, never independent browser-supplied values. SHA correctness verified
-- by trusted server, not SQLite. Decimal columns remain TEXT, never REAL.
CREATE TABLE supplier_price_versions (
 version_id TEXT PRIMARY KEY CHECK(length(version_id)=64 AND version_id NOT GLOB '*[^0-9a-f]*'),
 challenge_hash TEXT NOT NULL REFERENCES supplier_price_approval_receipts(challenge_hash) ON DELETE RESTRICT,
 candidate_json TEXT NOT NULL CHECK(json_valid(candidate_json) AND length(CAST(candidate_json AS BLOB))<=65536),
 supplier_id TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.supplier_id')) STORED NOT NULL,
 binding_id TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.binding_id')) STORED NOT NULL,
 product_id TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.product_id')) STORED NOT NULL,
 revision INTEGER GENERATED ALWAYS AS (json_extract(candidate_json,'$.revision')) STORED NOT NULL,
 previous_version_id TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.previous_version_id')) STORED,
 payload_sha256 TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.payload_sha256')) STORED NOT NULL,
 source_sha256 TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.source.sha256')) STORED NOT NULL,
 source_row INTEGER GENERATED ALWAYS AS (json_extract(candidate_json,'$.source.row')) STORED NOT NULL,
 variant_revision INTEGER GENERATED ALWAYS AS (json_extract(candidate_json,'$.variant.revision')) STORED NOT NULL,
 relationship_epoch INTEGER GENERATED ALWAYS AS (json_extract(candidate_json,'$.variant.relationship_epoch')) STORED NOT NULL,
 snapshot_sha256 TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.variant.snapshot_sha256')) STORED NOT NULL,
 catalogue_sha256 TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.variant.catalogue_sha256')) STORED NOT NULL,
 evidence_ref TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.variant.evidence_ref')) STORED NOT NULL,
 evidence_revision INTEGER GENERATED ALWAYS AS (json_extract(candidate_json,'$.variant.evidence_revision')) STORED NOT NULL,
 evidence_sha256 TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.variant.evidence_sha256')) STORED NOT NULL,
 scope_sha256 TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.variant.scope_sha256')) STORED NOT NULL,
 recorded_as_of TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.recorded_as_of')) STORED NOT NULL,
 effective_from TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.effective_from')) STORED NOT NULL,
 valid_from TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.commercial.valid_from')) STORED NOT NULL,
 valid_until TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.commercial.valid_until')) STORED NOT NULL,
 price TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.commercial.net_unit_price')) STORED NOT NULL,
 currency TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.commercial.currency')) STORED NOT NULL,
 unit TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.commercial.unit')) STORED NOT NULL,
 minimum_quantity TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.commercial.minimum_quantity')) STORED NOT NULL,
 lead_time_days TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.commercial.lead_time_days')) STORED NOT NULL,
 incoterm TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.commercial.incoterm')) STORED NOT NULL,
 named_place TEXT GENERATED ALWAYS AS (json_extract(candidate_json,'$.commercial.named_place')) STORED NOT NULL,
 CHECK(json_extract(candidate_json,'$.version_id') IS version_id),
 CHECK(json_type(candidate_json,'$.supplier_id') IS 'text' AND json_type(candidate_json,'$.binding_id') IS 'text' AND json_type(candidate_json,'$.product_id') IS 'text' AND json_type(candidate_json,'$.source.sha256') IS 'text'),
 CHECK(json_type(candidate_json,'$.revision') IS 'integer' AND revision>0),
 CHECK(json_type(candidate_json,'$.source.row') IS 'integer' AND source_row BETWEEN 8 AND 2007 AND json_extract(candidate_json,'$.source.sheet') IS 'PriceList'),
 CHECK(length(payload_sha256)=64 AND payload_sha256 NOT GLOB '*[^0-9a-f]*'),
 CHECK(json_type(candidate_json,'$.variant.revision') IS 'integer' AND variant_revision>0 AND json_type(candidate_json,'$.variant.relationship_epoch') IS 'integer' AND relationship_epoch>0 AND json_type(candidate_json,'$.variant.evidence_revision') IS 'integer' AND evidence_revision>0),
 CHECK((revision=1 AND previous_version_id IS NULL) OR (revision>1 AND previous_version_id IS NOT NULL)),
 CHECK(length(recorded_as_of)=10 AND date(recorded_as_of,'+0 days') IS recorded_as_of AND length(effective_from)=10 AND date(effective_from,'+0 days') IS effective_from AND length(valid_from)=10 AND date(valid_from,'+0 days') IS valid_from AND length(valid_until)=10 AND date(valid_until,'+0 days') IS valid_until),
 CHECK(effective_from=max(recorded_as_of,valid_from) AND effective_from<=valid_until),
 CHECK(json_type(candidate_json,'$.commercial.net_unit_price') IS 'text' AND price NOT GLOB '*[^0-9.]*' AND price NOT LIKE '.%' AND price NOT LIKE '%.' AND price NOT LIKE '%.%.%' AND price GLOB '*[1-9]*' AND length(CASE WHEN instr(price,'.')=0 THEN price ELSE substr(price,1,instr(price,'.')-1) END) BETWEEN 1 AND 12 AND (instr(price,'.')=0 OR length(substr(price,instr(price,'.')+1)) BETWEEN 1 AND 6) AND (price NOT LIKE '0%' OR price LIKE '0.%')),
 CHECK(json_type(candidate_json,'$.commercial.minimum_quantity') IS 'text' AND minimum_quantity NOT GLOB '*[^0-9.]*' AND minimum_quantity NOT LIKE '.%' AND minimum_quantity NOT LIKE '%.' AND minimum_quantity NOT LIKE '%.%.%' AND minimum_quantity GLOB '*[1-9]*' AND length(CASE WHEN instr(minimum_quantity,'.')=0 THEN minimum_quantity ELSE substr(minimum_quantity,1,instr(minimum_quantity,'.')-1) END) BETWEEN 1 AND 12 AND (instr(minimum_quantity,'.')=0 OR length(substr(minimum_quantity,instr(minimum_quantity,'.')+1)) BETWEEN 1 AND 6) AND (minimum_quantity NOT LIKE '0%' OR minimum_quantity LIKE '0.%')),
 CHECK(json_type(candidate_json,'$.commercial.lead_time_days') IS 'text' AND length(lead_time_days) BETWEEN 1 AND 6 AND lead_time_days NOT GLOB '*[^0-9]*' AND (lead_time_days='0' OR lead_time_days NOT LIKE '0%')),
 CHECK(json_type(candidate_json,'$.commercial.currency') IS 'text' AND currency GLOB '[A-Z][A-Z][A-Z]' AND unit IN ('pcs','m','m2','kg','set')),
 CHECK(incoterm IN ('EXW','FCA','FAS','FOB','CFR','CIF','CPT','CIP','DAP','DPU','DDP') AND length(trim(named_place)) BETWEEN 1 AND 1000),
 CHECK(COALESCE(json_extract(candidate_json,'$.commercial.glass_included'),'') IN ('yes','no','not_applicable') AND COALESCE(json_extract(candidate_json,'$.commercial.installation_included'),'') IN ('yes','no','not_applicable') AND COALESCE(json_extract(candidate_json,'$.commercial.freight_included'),'') IN ('yes','no','not_applicable') AND COALESCE(json_extract(candidate_json,'$.commercial.tax_included'),'') IN ('yes','no','not_applicable')),
 CHECK(length(trim(COALESCE(json_extract(candidate_json,'$.commercial.price_list_reference'),''))) BETWEEN 1 AND 1000),
 UNIQUE(supplier_id,source_sha256,source_row),
 UNIQUE(supplier_id,binding_id,revision),
 FOREIGN KEY(supplier_id,source_sha256) REFERENCES supplier_price_source_files(supplier_id,source_sha256) ON DELETE RESTRICT,
 FOREIGN KEY(binding_id,variant_revision) REFERENCES supplier_price_variant_reviews(binding_id,revision) ON DELETE RESTRICT,
 FOREIGN KEY(previous_version_id) REFERENCES supplier_price_versions(version_id) ON DELETE RESTRICT
);
CREATE INDEX price_version_effective_lookup ON supplier_price_versions(supplier_id,binding_id,effective_from,revision);
CREATE VIEW supplier_price_version_heads AS
 SELECT v.* FROM supplier_price_versions v
 WHERE v.revision=(SELECT MAX(revision) FROM supplier_price_versions WHERE supplier_id=v.supplier_id AND binding_id=v.binding_id);
CREATE TRIGGER price_version_no_update BEFORE UPDATE ON supplier_price_versions
BEGIN SELECT RAISE(ABORT,'Price version immutable'); END;
CREATE TRIGGER price_version_no_delete BEFORE DELETE ON supplier_price_versions
BEGIN SELECT RAISE(ABORT,'Price version immutable'); END;
CREATE TRIGGER price_version_guard BEFORE INSERT ON supplier_price_versions
BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM supplier_price_versions v WHERE v.version_id=NEW.version_id OR
 (v.supplier_id=NEW.supplier_id AND v.source_sha256=NEW.source_sha256 AND v.source_row=NEW.source_row) OR
 (v.supplier_id=NEW.supplier_id AND v.binding_id=NEW.binding_id AND v.revision=NEW.revision))
 THEN RAISE(ABORT,'Price version or source row collision') END;
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM supplier_price_approval_receipts r JOIN supplier_price_approval_challenges c ON c.challenge_hash=r.challenge_hash
 JOIN json_each(c.plan_json,'$.versions') j WHERE r.challenge_hash=NEW.challenge_hash AND j.value=NEW.candidate_json
 AND c.supplier_id=NEW.supplier_id AND c.source_sha256=NEW.source_sha256 AND c.as_of=NEW.recorded_as_of)
 THEN RAISE(ABORT,'Price version requires exact approved selection') END;
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM supplier_price_current_verified_variants v JOIN supplier_variant_current_catalogue c ON c.product_id=v.product_id
 WHERE v.binding_id=NEW.binding_id AND v.supplier_id=NEW.supplier_id AND v.product_id=NEW.product_id AND v.revision=NEW.variant_revision
 AND v.relationship_epoch=NEW.relationship_epoch AND v.snapshot_sha256=NEW.snapshot_sha256 AND v.catalogue_sha256=NEW.catalogue_sha256
 AND v.evidence_ref=NEW.evidence_ref AND v.evidence_revision=NEW.evidence_revision AND v.evidence_sha256=NEW.evidence_sha256 AND v.scope_sha256=NEW.scope_sha256
 AND json_extract(NEW.candidate_json,'$.source.original.werkar_sku')=v.catalogue_sku COLLATE BINARY
 AND json_extract(NEW.candidate_json,'$.source.original.supplier_reference')=v.supplier_reference COLLATE BINARY
 AND json_extract(NEW.candidate_json,'$.source.original.variant_size')=v.variant_label COLLATE BINARY
 AND json_extract(NEW.candidate_json,'$.source.original.manufacturer')=c.brand COLLATE BINARY
 AND json_extract(NEW.candidate_json,'$.source.original.manufacturer_code')=c.code COLLATE BINARY
 AND json_extract(NEW.candidate_json,'$.source.original.series_finish')=c.series COLLATE BINARY)
 THEN RAISE(ABORT,'Variant and catalogue must be current and exact') END;
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM supplier_price_current_sources WHERE supplier_id=NEW.supplier_id AND source_sha256=NEW.source_sha256)
 THEN RAISE(ABORT,'Price source unavailable') END;
 -- Every commercial value must be the exact source cell, not a client override.
 SELECT CASE WHEN (SELECT count(*) FROM json_each(NEW.candidate_json,'$.commercial'))<>15
 OR (SELECT count(DISTINCT key) FROM json_each(NEW.candidate_json,'$.commercial'))<>15
 OR (SELECT count(*) FROM json_each(NEW.candidate_json,'$.source.original'))<>21
 OR (SELECT count(DISTINCT key) FROM json_each(NEW.candidate_json,'$.source.original'))<>21
 OR EXISTS(SELECT 1 FROM json_each(NEW.candidate_json,'$.source.original') c WHERE c.type<>'text' OR length(c.value)>1000 OR c.key NOT IN ('werkar_sku','manufacturer','manufacturer_code','series_finish','supplier_reference','variant_size','unit','currency','net_unit_price','minimum_quantity','lead_time_days','valid_from','valid_until','incoterm','named_place','glass_included','installation_included','freight_included','tax_included','price_list_reference','remarks'))
 OR EXISTS(SELECT 1 FROM json_each(NEW.candidate_json,'$.commercial') c WHERE c.type<>'text'
 OR c.key NOT IN ('unit','currency','net_unit_price','minimum_quantity','lead_time_days','valid_from','valid_until','incoterm','named_place','glass_included','installation_included','freight_included','tax_included','price_list_reference','remarks')
 OR json_type(NEW.candidate_json,'$.source.original.'||c.key) IS NOT 'text' OR c.value IS NOT json_extract(NEW.candidate_json,'$.source.original.'||c.key))
 THEN RAISE(ABORT,'Price commercial source mismatch') END;
 SELECT CASE WHEN NOT (
 (NEW.revision=1 AND NEW.previous_version_id IS NULL AND json_type(NEW.candidate_json,'$.expected_head') IS 'null'
 AND NOT EXISTS(SELECT 1 FROM supplier_price_version_heads h WHERE h.supplier_id=NEW.supplier_id AND h.binding_id=NEW.binding_id))
 OR EXISTS(SELECT 1 FROM supplier_price_version_heads h WHERE h.supplier_id=NEW.supplier_id AND h.binding_id=NEW.binding_id
 AND NEW.revision=h.revision+1 AND NEW.previous_version_id=h.version_id AND NEW.effective_from>=h.effective_from AND NEW.recorded_as_of>=h.recorded_as_of
 AND json_extract(NEW.candidate_json,'$.expected_head.version_id')=h.version_id AND json_extract(NEW.candidate_json,'$.expected_head.revision')=h.revision
 AND json_extract(NEW.candidate_json,'$.expected_head.payload_sha256')=h.payload_sha256 AND json_extract(NEW.candidate_json,'$.expected_head.effective_from')=h.effective_from))
 THEN RAISE(ABORT,'Price head changed or schedule conflict') END;
END;
CREATE TRIGGER price_receipt_guard BEFORE INSERT ON supplier_price_approval_receipts
BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM supplier_price_approval_receipts WHERE challenge_hash=NEW.challenge_hash)
 OR NOT EXISTS(SELECT 1 FROM supplier_price_approval_challenges c JOIN management_users u ON u.id=c.actor_id JOIN management_user_roles r ON r.user_id=u.id
 JOIN supplier_price_current_sources f ON f.supplier_id=c.supplier_id AND f.source_sha256=c.source_sha256
 WHERE c.challenge_hash=NEW.challenge_hash AND c.session_hash=NEW.session_hash AND c.plan_sha256=NEW.plan_sha256 AND c.actor_id=NEW.actor_id
 AND c.issued_at<=unixepoch() AND c.expires_at>unixepoch() AND c.as_of=date(unixepoch(),'unixepoch') AND u.status='active' AND r.role='administrator'
 AND c.actor_epoch=(SELECT MAX(epoch) FROM supplier_variant_actor_epochs WHERE actor_id=c.actor_id))
 THEN RAISE(ABORT,'Price approval receipt expired, consumed or unauthorized') END;
END;
CREATE TRIGGER price_receipt_execute AFTER INSERT ON supplier_price_approval_receipts
BEGIN
 INSERT INTO supplier_price_versions(version_id,challenge_hash,candidate_json)
 SELECT json_extract(j.value,'$.version_id'),NEW.challenge_hash,j.value
 FROM supplier_price_approval_challenges c JOIN json_each(c.plan_json,'$.versions') j WHERE c.challenge_hash=NEW.challenge_hash;
 SELECT CASE WHEN (SELECT count(*) FROM supplier_price_versions WHERE challenge_hash=NEW.challenge_hash) IS NOT
 (SELECT json_array_length(plan_json,'$.versions') FROM supplier_price_approval_challenges WHERE challenge_hash=NEW.challenge_hash)
 THEN RAISE(ABORT,'Incomplete price approval batch') END;
END;

-- First choose most recent VERSION effective today (including expired/stale
-- ones), THEN test eligibility. Never fall back to an earlier cheaper price.
CREATE VIEW supplier_price_effective_today AS
 SELECT p.* FROM supplier_price_versions p
 JOIN supplier_price_current_verified_variants v ON v.binding_id=p.binding_id AND v.supplier_id=p.supplier_id AND v.product_id=p.product_id
 AND v.revision=p.variant_revision AND v.relationship_epoch=p.relationship_epoch AND v.snapshot_sha256=p.snapshot_sha256 AND v.catalogue_sha256=p.catalogue_sha256
 AND v.scope_sha256=p.scope_sha256 AND v.evidence_ref=p.evidence_ref AND v.evidence_revision=p.evidence_revision AND v.evidence_sha256=p.evidence_sha256
 JOIN supplier_price_current_sources f ON f.supplier_id=p.supplier_id AND f.source_sha256=p.source_sha256
 WHERE p.revision=(SELECT MAX(x.revision) FROM supplier_price_versions x WHERE x.supplier_id=p.supplier_id AND x.binding_id=p.binding_id AND x.effective_from<=date(unixepoch(),'unixepoch'))
 AND p.effective_from<=date(unixepoch(),'unixepoch') AND p.valid_until>=date(unixepoch(),'unixepoch');
