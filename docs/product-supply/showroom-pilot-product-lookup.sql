-- Run only with an authorized read-only database connection.
-- Results are candidates, not confirmed model-to-product links.
WITH pilot(catalogue_code, model_label) AS (
  VALUES ('WK-PEKSAN-1', 'PKS 002'), ('WK-KENT-53', 'URB DV 1001')
)
SELECT pilot.catalogue_code, pilot.model_label, products.id AS product_id, products.sku,
       CASE
         WHEN products.id IS NULL THEN 'no_candidate'
         WHEN lower(trim(products.sku)) = lower(pilot.catalogue_code) THEN 'sku_match'
         ELSE 'model_match'
       END AS match_basis
FROM pilot
LEFT JOIN products
  ON lower(trim(products.sku)) = lower(pilot.catalogue_code)
  OR lower(trim(products.model)) = lower(pilot.model_label)
ORDER BY pilot.catalogue_code, products.id;
