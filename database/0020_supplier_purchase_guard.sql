-- Preserve existing purchase orders; enforce eligibility only for new orders.
CREATE TRIGGER IF NOT EXISTS purchase_order_supplier_active
BEFORE INSERT ON purchase_orders
WHEN NOT EXISTS (
 SELECT 1 FROM quotations q JOIN suppliers s ON s.id=q.supplier_id
 WHERE q.id=NEW.quotation_id AND s.status='approved'
 AND NOT EXISTS (SELECT 1 FROM supplier_archives a WHERE a.supplier_id=s.id)
)
BEGIN SELECT RAISE(ABORT,'Active supplier required'); END;
