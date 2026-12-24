-- P4F independent candidate after R40/0028; reserved 0031 avoids 0029/0030 price drafts.
-- Not applied to any real database. No automatic membership grant, bucket or credentials.
-- All inserts below are intended for guarded server transactions, not browser SQL.

CREATE TABLE pdf_authorization_epochs (
 epoch INTEGER PRIMARY KEY AUTOINCREMENT CHECK(epoch>0),
 user_id TEXT REFERENCES management_users(id) ON DELETE RESTRICT,
 project_id TEXT REFERENCES projects(id) ON DELETE RESTRICT,
 action TEXT NOT NULL CHECK(action IN ('membership','user','role','project')),
 CHECK(user_id IS NOT NULL OR project_id IS NOT NULL)
);
CREATE INDEX pdf_auth_epoch_user ON pdf_authorization_epochs(user_id,project_id,epoch);
CREATE INDEX pdf_auth_epoch_project ON pdf_authorization_epochs(project_id,user_id,epoch);
CREATE TRIGGER pdf_auth_epoch_insert BEFORE INSERT ON pdf_authorization_epochs
WHEN NEW.epoch<>-1 BEGIN SELECT RAISE(ABORT,'PDF epoch assigned by registry'); END;
CREATE TRIGGER pdf_auth_epoch_update BEFORE UPDATE ON pdf_authorization_epochs BEGIN SELECT RAISE(ABORT,'PDF epoch immutable'); END;
CREATE TRIGGER pdf_auth_epoch_delete BEFORE DELETE ON pdf_authorization_epochs BEGIN SELECT RAISE(ABORT,'PDF epoch immutable'); END;
CREATE TABLE pdf_project_membership_events (
 event_id INTEGER PRIMARY KEY AUTOINCREMENT CHECK(event_id>0),
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
 user_id TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 actor_id TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 action TEXT NOT NULL CHECK(action IN ('grant','revoke')),
 reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 500),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX pdf_membership_latest ON pdf_project_membership_events(project_id,user_id,event_id);
CREATE TRIGGER pdf_membership_guard BEFORE INSERT ON pdf_project_membership_events BEGIN
 SELECT CASE WHEN NEW.event_id<>-1
 OR NOT EXISTS(SELECT 1 FROM management_users u JOIN management_user_roles r ON r.user_id=u.id WHERE u.id=NEW.actor_id AND u.status='active' AND r.role='administrator')
 OR NEW.action=COALESCE((SELECT action FROM pdf_project_membership_events WHERE project_id=NEW.project_id AND user_id=NEW.user_id ORDER BY event_id DESC LIMIT 1),'revoke')
 OR (NEW.action='grant' AND NOT EXISTS(SELECT 1 FROM management_users u JOIN management_user_roles r ON r.user_id=u.id WHERE u.id=NEW.user_id AND u.status='active' AND r.role IN ('administrator','project_manager','procurement')))
 THEN RAISE(ABORT,'PDF membership authority or sequence conflict') END;
END;
CREATE TRIGGER pdf_membership_update BEFORE UPDATE ON pdf_project_membership_events BEGIN SELECT RAISE(ABORT,'PDF membership immutable'); END;
CREATE TRIGGER pdf_membership_delete BEFORE DELETE ON pdf_project_membership_events BEGIN SELECT RAISE(ABORT,'PDF membership immutable'); END;
CREATE TRIGGER pdf_membership_epoch AFTER INSERT ON pdf_project_membership_events BEGIN
 INSERT INTO pdf_authorization_epochs(user_id,project_id,action) VALUES(NEW.user_id,NEW.project_id,'membership');
END;
CREATE TRIGGER pdf_auth_user_update AFTER UPDATE ON management_users BEGIN
 INSERT INTO pdf_authorization_epochs(user_id,action) VALUES(NEW.id,'user');
END;
CREATE TRIGGER pdf_auth_user_insert AFTER INSERT ON management_users BEGIN
 INSERT INTO pdf_authorization_epochs(user_id,action) VALUES(NEW.id,'user');
END;
CREATE TRIGGER pdf_auth_role_insert AFTER INSERT ON management_user_roles BEGIN
 INSERT INTO pdf_authorization_epochs(user_id,action) VALUES(NEW.user_id,'role');
END;
CREATE TRIGGER pdf_auth_role_delete AFTER DELETE ON management_user_roles BEGIN
 INSERT INTO pdf_authorization_epochs(user_id,action) VALUES(OLD.user_id,'role');
END;
CREATE TRIGGER pdf_auth_role_update AFTER UPDATE ON management_user_roles BEGIN
 INSERT INTO pdf_authorization_epochs(user_id,action) VALUES(OLD.user_id,'role');
 INSERT INTO pdf_authorization_epochs(user_id,action) SELECT NEW.user_id,'role' WHERE OLD.user_id<>NEW.user_id;
END;
CREATE TRIGGER pdf_auth_project_update AFTER UPDATE ON projects BEGIN
 INSERT INTO pdf_authorization_epochs(project_id,action) VALUES(NEW.id,'project');
END;
CREATE TRIGGER pdf_auth_lifecycle_insert AFTER INSERT ON project_lifecycle_state BEGIN
 INSERT INTO pdf_authorization_epochs(project_id,action) VALUES(NEW.project_id,'project');
END;
CREATE TRIGGER pdf_auth_lifecycle_update AFTER UPDATE ON project_lifecycle_state BEGIN
 INSERT INTO pdf_authorization_epochs(project_id,action) VALUES(OLD.project_id,'project');
 INSERT INTO pdf_authorization_epochs(project_id,action) SELECT NEW.project_id,'project' WHERE OLD.project_id<>NEW.project_id;
END;
CREATE TRIGGER pdf_auth_lifecycle_delete AFTER DELETE ON project_lifecycle_state BEGIN
 INSERT INTO pdf_authorization_epochs(project_id,action) VALUES(OLD.project_id,'project');
END;

-- No implicit administrator access to private PDFs. Explicit membership AND role required.
CREATE VIEW pdf_current_project_access AS
 SELECT e.project_id,e.user_id,
 COALESCE(s.status,p.status) AS project_status,
 (SELECT MAX(a.epoch) FROM pdf_authorization_epochs a WHERE (a.user_id=e.user_id AND (a.project_id IS NULL OR a.project_id=e.project_id)) OR (a.user_id IS NULL AND a.project_id=e.project_id)) AS access_epoch
 FROM pdf_project_membership_events e JOIN management_users u ON u.id=e.user_id
 JOIN projects p ON p.id=e.project_id LEFT JOIN project_lifecycle_state s ON s.project_id=p.id
 WHERE e.event_id=(SELECT MAX(m.event_id) FROM pdf_project_membership_events m WHERE m.project_id=e.project_id AND m.user_id=e.user_id)
 AND e.action='grant' AND u.status='active'
 AND EXISTS(SELECT 1 FROM management_user_roles r WHERE r.user_id=e.user_id AND r.role IN ('administrator','project_manager','procurement'))
 AND COALESCE(s.status,p.status) IN ('draft','planning','active','on_hold','completed');

CREATE TABLE pdf_source_documents (
 document_id TEXT PRIMARY KEY NOT NULL CHECK(length(trim(document_id)) BETWEEN 1 AND 80 AND document_id=trim(document_id)),
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
 kind TEXT NOT NULL CHECK(kind IN ('rfq','supplier-quote')),
 supplier_id TEXT REFERENCES suppliers(id) ON DELETE RESTRICT,
 created_by TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 CHECK((kind='rfq' AND supplier_id IS NULL) OR (kind='supplier-quote' AND supplier_id IS NOT NULL))
);
CREATE INDEX pdf_document_project ON pdf_source_documents(project_id,kind,supplier_id);
CREATE TRIGGER pdf_document_insert BEFORE INSERT ON pdf_source_documents BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM pdf_source_documents WHERE document_id=NEW.document_id)
 OR NOT EXISTS(SELECT 1 FROM pdf_current_project_access a WHERE a.project_id=NEW.project_id AND a.user_id=NEW.created_by AND a.project_status IN ('draft','planning','active','on_hold'))
 THEN RAISE(ABORT,'PDF document identity or access conflict') END;
END;
CREATE TRIGGER pdf_document_update BEFORE UPDATE ON pdf_source_documents BEGIN SELECT RAISE(ABORT,'PDF identity immutable'); END;
CREATE TRIGGER pdf_document_delete BEFORE DELETE ON pdf_source_documents BEGIN SELECT RAISE(ABORT,'PDF identity immutable'); END;

CREATE TABLE pdf_source_revisions (
 document_id TEXT NOT NULL REFERENCES pdf_source_documents(document_id) ON DELETE RESTRICT,
 revision INTEGER NOT NULL CHECK(typeof(revision)='integer' AND revision BETWEEN 1 AND 2147483647),
 quotation_id TEXT REFERENCES quotations(id) ON DELETE RESTRICT,
 object_version TEXT NOT NULL UNIQUE CHECK(length(trim(object_version)) BETWEEN 1 AND 200 AND object_version=trim(object_version)),
 object_key TEXT NOT NULL UNIQUE CHECK(length(object_key) BETWEEN 12 AND 240 AND object_key GLOB 'quote-pdf/*' AND object_key NOT GLOB '*[^A-Za-z0-9_./-]*' AND instr(object_key,'..')=0 AND instr(object_key,'//')=0),
 storage_version TEXT NOT NULL CHECK(length(trim(storage_version)) BETWEEN 1 AND 200 AND storage_version=trim(storage_version)),
 sha256 TEXT NOT NULL CHECK(length(sha256)=64 AND sha256 NOT GLOB '*[^0-9a-f]*'),
 byte_length INTEGER NOT NULL CHECK(typeof(byte_length)='integer' AND byte_length BETWEEN 5 AND 12582912),
 mime TEXT NOT NULL CHECK(mime='application/pdf'),
 registered_by TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 registered_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 PRIMARY KEY(document_id,revision)
);
CREATE TABLE pdf_source_revocations (
 document_id TEXT NOT NULL, revision INTEGER NOT NULL,
 actor_id TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 500),
 revoked_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 PRIMARY KEY(document_id,revision),
 FOREIGN KEY(document_id,revision) REFERENCES pdf_source_revisions(document_id,revision) ON DELETE RESTRICT
);
CREATE TABLE pdf_registry_epochs (
 epoch INTEGER PRIMARY KEY AUTOINCREMENT CHECK(epoch>0),
 document_id TEXT NOT NULL REFERENCES pdf_source_documents(document_id) ON DELETE RESTRICT,
 action TEXT NOT NULL CHECK(action IN ('revision','revocation','quotation-change'))
);
CREATE INDEX pdf_registry_latest ON pdf_registry_epochs(document_id,epoch);
CREATE TRIGGER pdf_registry_epoch_insert BEFORE INSERT ON pdf_registry_epochs
WHEN NEW.epoch<>-1 BEGIN SELECT RAISE(ABORT,'PDF source epoch assigned by registry'); END;
CREATE TRIGGER pdf_registry_epoch_update BEFORE UPDATE ON pdf_registry_epochs BEGIN SELECT RAISE(ABORT,'PDF source epoch immutable'); END;
CREATE TRIGGER pdf_registry_epoch_delete BEFORE DELETE ON pdf_registry_epochs BEGIN SELECT RAISE(ABORT,'PDF source epoch immutable'); END;
CREATE TRIGGER pdf_revision_insert BEFORE INSERT ON pdf_source_revisions BEGIN
 SELECT CASE WHEN NEW.revision<>COALESCE((SELECT MAX(revision) FROM pdf_source_revisions WHERE document_id=NEW.document_id),0)+1
 OR EXISTS(SELECT 1 FROM pdf_source_revisions WHERE object_version=NEW.object_version OR object_key=NEW.object_key)
 OR NOT EXISTS(SELECT 1 FROM pdf_source_documents d JOIN pdf_current_project_access a ON a.project_id=d.project_id
   WHERE d.document_id=NEW.document_id AND a.user_id=NEW.registered_by AND a.project_status IN ('draft','planning','active','on_hold')
   AND (NEW.quotation_id IS NULL OR (d.kind='supplier-quote' AND EXISTS(SELECT 1 FROM quotations q WHERE q.id=NEW.quotation_id AND q.project_id=d.project_id AND q.supplier_id=d.supplier_id))))
 OR EXISTS(SELECT 1 FROM pdf_source_revisions r WHERE r.document_id=NEW.document_id AND r.quotation_id IS NOT NULL AND r.quotation_id IS NOT NEW.quotation_id)
 THEN RAISE(ABORT,'PDF revision identity, chronology, object or access conflict') END;
END;
CREATE TRIGGER pdf_revision_update BEFORE UPDATE ON pdf_source_revisions BEGIN SELECT RAISE(ABORT,'PDF revision immutable'); END;
CREATE TRIGGER pdf_revision_delete BEFORE DELETE ON pdf_source_revisions BEGIN SELECT RAISE(ABORT,'PDF revision immutable'); END;
CREATE TRIGGER pdf_revision_epoch AFTER INSERT ON pdf_source_revisions BEGIN
 INSERT INTO pdf_registry_epochs(document_id,action) VALUES(NEW.document_id,'revision');
END;
CREATE TRIGGER pdf_revocation_insert BEFORE INSERT ON pdf_source_revocations BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM pdf_source_revocations WHERE document_id=NEW.document_id AND revision=NEW.revision)
 OR NOT EXISTS(SELECT 1 FROM pdf_source_documents d JOIN pdf_current_project_access a ON a.project_id=d.project_id
   WHERE d.document_id=NEW.document_id AND a.user_id=NEW.actor_id)
 THEN RAISE(ABORT,'PDF revocation authority or replay conflict') END;
END;
CREATE TRIGGER pdf_revocation_update BEFORE UPDATE ON pdf_source_revocations BEGIN SELECT RAISE(ABORT,'PDF revocation immutable'); END;
CREATE TRIGGER pdf_revocation_delete BEFORE DELETE ON pdf_source_revocations BEGIN SELECT RAISE(ABORT,'PDF revocation immutable'); END;
CREATE TRIGGER pdf_revocation_epoch AFTER INSERT ON pdf_source_revocations BEGIN
 INSERT INTO pdf_registry_epochs(document_id,action) VALUES(NEW.document_id,'revocation');
END;
-- A changed-back quotation link must not resurrect a stale preview.
CREATE TRIGGER pdf_quotation_change AFTER UPDATE ON quotations BEGIN
 INSERT INTO pdf_registry_epochs(document_id,action)
 SELECT DISTINCT document_id,'quotation-change' FROM pdf_source_revisions WHERE quotation_id=OLD.id OR quotation_id=NEW.id;
END;

-- The head never falls back to an older revision when the head is revoked.
CREATE VIEW pdf_current_private_source AS
 SELECT d.document_id,d.project_id,d.kind,d.supplier_id,r.revision,r.quotation_id,r.object_version,r.object_key,r.storage_version,r.sha256,r.byte_length,r.mime,
 (SELECT MAX(e.epoch) FROM pdf_registry_epochs e WHERE e.document_id=d.document_id) AS registry_epoch
 FROM pdf_source_documents d JOIN pdf_source_revisions r ON r.document_id=d.document_id
 WHERE r.revision=(SELECT MAX(v.revision) FROM pdf_source_revisions v WHERE v.document_id=d.document_id)
 AND NOT EXISTS(SELECT 1 FROM pdf_source_revocations v WHERE v.document_id=r.document_id AND v.revision=r.revision)
 AND (r.quotation_id IS NULL OR EXISTS(SELECT 1 FROM quotations q WHERE q.id=r.quotation_id AND q.project_id=d.project_id AND q.supplier_id=d.supplier_id));
