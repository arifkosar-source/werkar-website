CREATE TABLE IF NOT EXISTS quotation_final_approvals (
 id TEXT PRIMARY KEY NOT NULL,
 quotation_id TEXT NOT NULL UNIQUE REFERENCES quotations(id) ON DELETE RESTRICT,
 approver_id TEXT NOT NULL REFERENCES management_users(id) ON DELETE RESTRICT,
 technical_review_id TEXT NOT NULL REFERENCES quotation_review_evidence(id) ON DELETE RESTRICT,
 financial_review_id TEXT NOT NULL REFERENCES quotation_review_evidence(id) ON DELETE RESTRICT,
 snapshot_hash TEXT NOT NULL CHECK(length(snapshot_hash)=64 AND snapshot_hash NOT GLOB '*[^0-9a-f]*'),
 reason TEXT NOT NULL CHECK(length(trim(reason))>0),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK(technical_review_id<>financial_review_id)
);
CREATE TRIGGER IF NOT EXISTS final_approval_no_update BEFORE UPDATE ON quotation_final_approvals BEGIN SELECT RAISE(ABORT,'Final approval is immutable'); END;
CREATE TRIGGER IF NOT EXISTS final_approval_no_delete BEFORE DELETE ON quotation_final_approvals BEGIN SELECT RAISE(ABORT,'Final approval is immutable'); END;
CREATE TRIGGER IF NOT EXISTS final_approval_release_lock BEFORE INSERT ON quotation_final_approvals BEGIN SELECT RAISE(ABORT,'Final approval release locked'); END;
