-- Reviewed locally only; apply after ledger/backup and 0025/0026 approval.
CREATE TABLE field_rfq_snapshots (
 id TEXT PRIMARY KEY,
 project_id TEXT NOT NULL,
 survey_revision INTEGER NOT NULL,
 actor_id TEXT NOT NULL,
 created_at TEXT NOT NULL,
 payload_json TEXT NOT NULL CHECK(json_valid(payload_json) AND length(payload_json)<=300000),
 sha256 TEXT NOT NULL CHECK(length(sha256)=64),
 FOREIGN KEY(project_id,survey_revision) REFERENCES field_survey_revisions(project_id,revision) ON DELETE RESTRICT
);
CREATE INDEX field_rfq_project ON field_rfq_snapshots(project_id,created_at DESC,id);
CREATE TRIGGER field_rfq_immutable_update BEFORE UPDATE ON field_rfq_snapshots BEGIN SELECT RAISE(ABORT,'RFQ snapshots are immutable'); END;
CREATE TRIGGER field_rfq_immutable_delete BEFORE DELETE ON field_rfq_snapshots BEGIN SELECT RAISE(ABORT,'RFQ snapshots are immutable'); END;
