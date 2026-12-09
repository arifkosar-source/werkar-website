CREATE TRIGGER IF NOT EXISTS purchase_order_release_lock BEFORE INSERT ON purchase_orders BEGIN SELECT RAISE(ABORT,'Purchase order release locked'); END;
CREATE TRIGGER IF NOT EXISTS quotation_final_release_lock BEFORE UPDATE OF status ON quotations WHEN NEW.status='accepted' AND OLD.status<>'accepted' BEGIN SELECT RAISE(ABORT,'Final approval release locked'); END;
CREATE TRIGGER IF NOT EXISTS quotation_insert_accepted_lock BEFORE INSERT ON quotations WHEN NEW.status='accepted' BEGIN SELECT RAISE(ABORT,'Final approval release locked'); END;
