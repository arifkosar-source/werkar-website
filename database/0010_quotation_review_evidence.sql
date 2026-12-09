CREATE TABLE IF NOT EXISTS quotation_review_evidence (
 id TEXT PRIMARY KEY NOT NULL,
 quotation_id TEXT NOT NULL REFERENCES quotations(id) ON DELETE RESTRICT,
 review_type TEXT NOT NULL CHECK(review_type IN ('technical','financial')),
 reviewer_id TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 outcome TEXT NOT NULL CHECK(outcome IN ('passed','failed')),
 evidence_reference TEXT NOT NULL CHECK(length(trim(evidence_reference))>0),
 notes TEXT NOT NULL CHECK(length(trim(notes))>0),
 quotation_snapshot_hash TEXT NOT NULL CHECK(length(quotation_snapshot_hash)=64 AND quotation_snapshot_hash NOT GLOB '*[^0-9a-f]*'),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS quotation_review_evidence_idx ON quotation_review_evidence(quotation_id,review_type,created_at);
CREATE TRIGGER IF NOT EXISTS quotation_review_evidence_no_update BEFORE UPDATE ON quotation_review_evidence BEGIN SELECT RAISE(ABORT,'Review evidence is immutable'); END;
CREATE TRIGGER IF NOT EXISTS quotation_review_evidence_no_delete BEFORE DELETE ON quotation_review_evidence BEGIN SELECT RAISE(ABORT,'Review evidence is immutable'); END;
