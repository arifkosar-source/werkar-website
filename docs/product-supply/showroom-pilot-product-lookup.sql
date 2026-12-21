-- Run only with an authorized read-only database connection.
-- Candidate counts do not authorize product creation or assignment.
WITH pilot(catalogue_code, model_label) AS (
  VALUES ('WK-PEKSAN-1', 'PKS 002'), ('WK-KENT-53', 'URB DV 1001')
),
candidates AS (
  SELECT pilot.catalogue_code, pilot.model_label, products.id AS product_id, products.sku,
         lower(trim(products.sku)) = lower(pilot.catalogue_code) AS sku_match,
         lower(replace(trim(products.model), ' ', '')) =
           lower(replace(pilot.model_label, ' ', '')) AS model_match,
         EXISTS (
           SELECT 1 FROM supplier_products AS link
           WHERE link.product_id = products.id
             AND lower(replace(trim(link.supplier_reference), ' ', '')) IN
               (lower(pilot.catalogue_code), lower(replace(pilot.model_label, ' ', '')))
         ) AS supplier_reference_match
  FROM pilot CROSS JOIN products
),
matched AS (
  SELECT * FROM candidates WHERE sku_match OR model_match OR supplier_reference_match
),
review AS (
  SELECT pilot.catalogue_code, pilot.model_label, matched.product_id, matched.sku,
         coalesce(matched.sku_match, 0) AS sku_match,
         coalesce(matched.model_match, 0) AS model_match,
         coalesce(matched.supplier_reference_match, 0) AS supplier_reference_match,
         count(matched.product_id) OVER (PARTITION BY pilot.catalogue_code) AS candidate_count
  FROM pilot
  LEFT JOIN matched ON matched.catalogue_code = pilot.catalogue_code
)
SELECT *, CASE candidate_count
            WHEN 0 THEN 'no_candidate'
            WHEN 1 THEN 'single_candidate_requires_verification'
            ELSE 'ambiguous_candidates'
          END AS review_status
FROM review
ORDER BY catalogue_code, product_id;
