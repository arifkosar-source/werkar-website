CREATE TABLE supplier_compliance_documents (
 id TEXT PRIMARY KEY NOT NULL,
 supplier_id TEXT NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
 product_id TEXT,
 scope TEXT NOT NULL CHECK(scope IN ('company','profile','finished_assembly')),
 market_country TEXT NOT NULL CHECK(market_country GLOB '[A-Z][A-Z]'),
 title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 200),
 reference TEXT NOT NULL CHECK(length(trim(reference)) BETWEEN 1 AND 200),
 issuer TEXT NOT NULL CHECK(length(trim(issuer)) BETWEEN 1 AND 200),
 maker TEXT,
 configuration TEXT,
 evidence_url TEXT NOT NULL,
 expires_on TEXT,
 created_by TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(supplier_id,product_id) REFERENCES supplier_products(supplier_id,product_id) ON DELETE RESTRICT,
 CHECK((scope='company' AND product_id IS NULL) OR
       (scope IN ('profile','finished_assembly') AND product_id IS NOT NULL
        AND length(trim(coalesce(maker,'')))>0 AND length(trim(coalesce(configuration,'')))>0))
);
CREATE INDEX supplier_compliance_documents_owner ON supplier_compliance_documents(supplier_id,created_at DESC,id DESC);
