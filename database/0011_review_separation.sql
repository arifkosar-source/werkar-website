CREATE TRIGGER IF NOT EXISTS quotation_review_separation
BEFORE INSERT ON quotation_review_evidence
WHEN EXISTS (
 SELECT 1 FROM quotation_review_evidence
 WHERE quotation_id=NEW.quotation_id
 AND quotation_snapshot_hash=NEW.quotation_snapshot_hash
 AND reviewer_id=NEW.reviewer_id
 AND review_type<>NEW.review_type
)
BEGIN
 SELECT RAISE(ABORT,'Independent reviewer required');
END;
