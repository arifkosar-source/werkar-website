-- Final approval remains disabled in the API until completeness checks are implemented.
CREATE TRIGGER IF NOT EXISTS quotation_acceptance_guard
BEFORE UPDATE OF status ON quotations
WHEN NEW.status='accepted' AND OLD.status<>'accepted'
BEGIN
 SELECT CASE WHEN OLD.status<>'reviewed' OR NOT EXISTS (
 SELECT 1 FROM quotation_events a
 JOIN management_users u ON u.id=a.actor_id AND u.status='active'
 JOIN management_user_roles r ON r.user_id=u.id AND r.role='administrator'
 WHERE a.quotation_id=OLD.id AND a.previous_status='reviewed' AND a.new_status='accepted'
 AND NOT EXISTS (SELECT 1 FROM quotation_events v WHERE v.quotation_id=OLD.id AND v.new_status='reviewed' AND v.actor_id=a.actor_id)
 ) THEN RAISE(ABORT,'Independent administrator approval required') END;
END;
