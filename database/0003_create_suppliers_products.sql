CREATE TABLE IF NOT EXISTS suppliers (
 id TEXT PRIMARY KEY NOT NULL,
 name TEXT NOT NULL CHECK(length(trim(name))>0),
 country_code TEXT NOT NULL CHECK(country_code GLOB '[A-Z][A-Z]'),
 city TEXT NOT NULL CHECK(length(trim(city))>0),
 website TEXT,
 contact_name TEXT,
 email TEXT,
 phone TEXT,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','inactive')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS products (
 id TEXT PRIMARY KEY NOT NULL,
 sku TEXT NOT NULL COLLATE NOCASE UNIQUE CHECK(length(trim(sku))>0),
 name TEXT NOT NULL CHECK(length(trim(name))>0),
 category TEXT NOT NULL CHECK(length(trim(category))>0),
 model TEXT,
 technical_specs TEXT,
 catalogue_url TEXT,
 image_url TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS supplier_products (
 supplier_id TEXT NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
 product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
 supplier_reference TEXT,
 PRIMARY KEY(supplier_id,product_id)
);
CREATE TABLE IF NOT EXISTS project_products (
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
 product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
 quantity REAL NOT NULL CHECK(quantity>0),
 unit TEXT NOT NULL CHECK(length(trim(unit))>0),
 PRIMARY KEY(project_id,product_id)
);
CREATE TABLE IF NOT EXISTS product_compliance (
 id TEXT PRIMARY KEY NOT NULL,
 product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
 market_country TEXT NOT NULL CHECK(market_country GLOB '[A-Z][A-Z]'),
 requirement TEXT NOT NULL CHECK(length(trim(requirement))>0),
 status TEXT NOT NULL DEFAULT 'unverified' CHECK(status IN ('unverified','pending','verified','rejected','expired')),
 evidence_url TEXT,
 verified_at TEXT,
 verified_by TEXT,
 CHECK(status!='verified' OR (length(trim(coalesce(evidence_url,'')))>0 AND verified_at IS NOT NULL AND length(trim(coalesce(verified_by,'')))>0))
);
