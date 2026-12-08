CREATE TABLE supplier_catalogue (
  supplier_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  origin_country TEXT CHECK(origin_country GLOB '[A-Z][A-Z]'),
  unit_price TEXT,
  currency TEXT CHECK(currency GLOB '[A-Z][A-Z][A-Z]'),
  unit TEXT NOT NULL CHECK(unit IN ('each','m2','m')),
  catalogue_url TEXT,
  image_url TEXT,
  CHECK((unit_price IS NULL) = (currency IS NULL)),
  PRIMARY KEY (supplier_id,product_id),
  FOREIGN KEY (supplier_id,product_id) REFERENCES supplier_products(supplier_id,product_id)
);
