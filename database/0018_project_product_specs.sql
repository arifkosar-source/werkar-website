CREATE TABLE IF NOT EXISTS project_product_specs (
 project_id TEXT NOT NULL, product_id TEXT NOT NULL,
 variants_json TEXT NOT NULL CHECK(json_valid(variants_json)),
 PRIMARY KEY(project_id,product_id),
 FOREIGN KEY(project_id,product_id) REFERENCES project_products(project_id,product_id)
);
