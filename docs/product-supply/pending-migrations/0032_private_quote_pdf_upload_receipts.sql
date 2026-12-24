-- P4G candidate only; depends on pending 0031, not deployed/applied.
-- Authenticated server reserves exact project/source/head and opaque private object
-- identity before any put. Only trusted readback verifier may insert receipts.
CREATE TABLE pdf_upload_reservations (
 upload_id TEXT PRIMARY KEY NOT NULL CHECK(length(upload_id) BETWEEN 1 AND 80),
 actor_id TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
 access_epoch INTEGER NOT NULL CHECK(typeof(access_epoch)='integer' AND access_epoch>0),
 document_id TEXT NOT NULL CHECK(length(trim(document_id)) BETWEEN 1 AND 80 AND trim(document_id)=document_id),
 kind TEXT NOT NULL CHECK(kind IN ('rfq','supplier-quote')),
 supplier_id TEXT REFERENCES suppliers(id) ON DELETE RESTRICT,
 quotation_id TEXT REFERENCES quotations(id) ON DELETE RESTRICT,
 expected_revision INTEGER NOT NULL CHECK(typeof(expected_revision)='integer' AND expected_revision BETWEEN 0 AND 2147483646),
 expected_registry_epoch INTEGER NOT NULL CHECK(typeof(expected_registry_epoch)='integer' AND expected_registry_epoch>=0),
 object_key TEXT NOT NULL UNIQUE CHECK(length(object_key) BETWEEN 12 AND 240 AND object_key GLOB 'quote-pdf/*' AND object_key NOT GLOB '*[^A-Za-z0-9_./-]*' AND instr(object_key,'..')=0 AND instr(object_key,'//')=0),
 object_version TEXT NOT NULL UNIQUE CHECK(length(object_version) BETWEEN 1 AND 200),
 sha256 TEXT NOT NULL CHECK(length(sha256)=64 AND sha256 NOT GLOB '*[^0-9a-f]*'),
 byte_length INTEGER NOT NULL CHECK(typeof(byte_length)='integer' AND byte_length BETWEEN 5 AND 12582912),
 expires_at INTEGER NOT NULL CHECK(typeof(expires_at)='integer'),
 CHECK((kind='rfq' AND supplier_id IS NULL AND quotation_id IS NULL) OR (kind='supplier-quote' AND supplier_id IS NOT NULL)),
 CHECK((expected_revision=0 AND expected_registry_epoch=0) OR (expected_revision>0 AND expected_registry_epoch>0))
);
CREATE TABLE pdf_upload_receipts (
 upload_id TEXT PRIMARY KEY NOT NULL REFERENCES pdf_upload_reservations(upload_id) ON DELETE RESTRICT,
 outcome TEXT NOT NULL CHECK(outcome IN ('committed','abandoned')),
 storage_version TEXT CHECK(length(trim(storage_version)) BETWEEN 1 AND 200 AND storage_version=trim(storage_version)),
 verified_sha256 TEXT CHECK(length(verified_sha256)=64 AND verified_sha256 NOT GLOB '*[^0-9a-f]*'),
 verified_byte_length INTEGER CHECK(verified_byte_length IS NULL OR (typeof(verified_byte_length)='integer' AND verified_byte_length BETWEEN 5 AND 12582912)),
 committed_revision INTEGER CHECK(committed_revision IS NULL OR (typeof(committed_revision)='integer' AND committed_revision>0)),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 CHECK((outcome='committed' AND storage_version IS NOT NULL AND verified_sha256 IS NOT NULL AND verified_byte_length IS NOT NULL AND committed_revision IS NOT NULL)
 OR (outcome='abandoned' AND storage_version IS NULL AND verified_sha256 IS NULL AND verified_byte_length IS NULL AND committed_revision IS NULL))
);
-- View used by both reservation and receipt guards. Expected head includes revoked
-- revisions; no automatic old revision fallback. New document must be nonexistent.
CREATE VIEW pdf_upload_current_guard AS
 SELECT u.upload_id FROM pdf_upload_reservations u
 JOIN pdf_current_project_access a ON a.project_id=u.project_id AND a.user_id=u.actor_id AND a.access_epoch=u.access_epoch
 WHERE a.project_status IN ('draft','planning','active','on_hold')
 AND u.expires_at>=CAST(strftime('%s','now') AS INTEGER)
 AND (u.quotation_id IS NULL OR EXISTS(SELECT 1 FROM quotations q WHERE q.id=u.quotation_id AND q.project_id=u.project_id AND q.supplier_id=u.supplier_id))
 AND ((u.expected_revision=0 AND NOT EXISTS(SELECT 1 FROM pdf_source_documents d WHERE d.document_id=u.document_id))
 OR (u.expected_revision>0
 AND EXISTS(SELECT 1 FROM pdf_source_documents d WHERE d.document_id=u.document_id AND d.project_id=u.project_id AND d.kind=u.kind AND d.supplier_id IS u.supplier_id)
 AND u.expected_revision=(SELECT MAX(v.revision) FROM pdf_source_revisions v WHERE v.document_id=u.document_id)
 AND u.expected_registry_epoch=(SELECT MAX(e.epoch) FROM pdf_registry_epochs e WHERE e.document_id=u.document_id)
 AND NOT EXISTS(SELECT 1 FROM pdf_source_revisions v WHERE v.document_id=u.document_id AND v.quotation_id IS NOT NULL AND v.quotation_id IS NOT u.quotation_id)))
 AND NOT EXISTS(SELECT 1 FROM pdf_source_revisions v WHERE v.object_key=u.object_key OR v.object_version=u.object_version);
CREATE TRIGGER pdf_upload_reservation_pre BEFORE INSERT ON pdf_upload_reservations BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM pdf_upload_reservations WHERE upload_id=NEW.upload_id OR object_key=NEW.object_key OR object_version=NEW.object_version)
 OR NEW.expires_at<CAST(strftime('%s','now') AS INTEGER)
 OR NEW.expires_at>CAST(strftime('%s','now') AS INTEGER)+900
 THEN RAISE(ABORT,'PDF upload reservation identity or expiry conflict') END;
END;
CREATE TRIGGER pdf_upload_reservation_post AFTER INSERT ON pdf_upload_reservations BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM pdf_upload_current_guard WHERE upload_id=NEW.upload_id)
 THEN RAISE(ABORT,'PDF upload source or authorization changed') END;
END;
CREATE TRIGGER pdf_upload_reservation_update BEFORE UPDATE ON pdf_upload_reservations BEGIN SELECT RAISE(ABORT,'PDF upload reservation immutable'); END;
CREATE TRIGGER pdf_upload_reservation_delete BEFORE DELETE ON pdf_upload_reservations BEGIN SELECT RAISE(ABORT,'PDF upload reservation immutable'); END;
CREATE TRIGGER pdf_upload_receipt_pre BEFORE INSERT ON pdf_upload_receipts BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM pdf_upload_receipts WHERE upload_id=NEW.upload_id)
 OR (NEW.outcome='committed' AND NOT EXISTS(SELECT 1 FROM pdf_upload_reservations u JOIN pdf_upload_current_guard g ON g.upload_id=u.upload_id
 WHERE u.upload_id=NEW.upload_id AND u.sha256=NEW.verified_sha256 AND u.byte_length=NEW.verified_byte_length AND NEW.committed_revision=u.expected_revision+1))
 THEN RAISE(ABORT,'PDF upload receipt stale, replayed or mismatched') END;
END;
-- Atomic receipt + new identity if necessary + exact revision row. Any trigger
-- rejection aborts the entire insert (including receipt and new document).
CREATE TRIGGER pdf_upload_receipt_commit AFTER INSERT ON pdf_upload_receipts WHEN NEW.outcome='committed' BEGIN
 INSERT INTO pdf_source_documents(document_id,project_id,kind,supplier_id,created_by)
 SELECT document_id,project_id,kind,supplier_id,actor_id FROM pdf_upload_reservations
 WHERE upload_id=NEW.upload_id AND expected_revision=0;
 INSERT INTO pdf_source_revisions(document_id,revision,quotation_id,object_version,object_key,storage_version,sha256,byte_length,mime,registered_by)
 SELECT document_id,NEW.committed_revision,quotation_id,object_version,object_key,NEW.storage_version,sha256,byte_length,'application/pdf',actor_id
 FROM pdf_upload_reservations WHERE upload_id=NEW.upload_id;
END;
CREATE TRIGGER pdf_upload_receipt_update BEFORE UPDATE ON pdf_upload_receipts BEGIN SELECT RAISE(ABORT,'PDF upload receipt immutable'); END;
CREATE TRIGGER pdf_upload_receipt_delete BEFORE DELETE ON pdf_upload_receipts BEGIN SELECT RAISE(ABORT,'PDF upload receipt immutable'); END;
