-- Private directory references only, not supplier purchasing or compliance records.
CREATE TABLE supplier_directory_resources (
 id TEXT PRIMARY KEY,
 company_id TEXT NOT NULL REFERENCES supplier_directory_companies(id) ON DELETE RESTRICT,
 kind TEXT NOT NULL CHECK(kind IN ('catalog','technical','certificate','website','other')),
 title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 200),
 target_kind TEXT NOT NULL CHECK(target_kind IN ('https','catalog_ref')),
 target TEXT NOT NULL CHECK(length(target) BETWEEN 1 AND 400),
 edition TEXT NOT NULL DEFAULT '' CHECK(length(edition)<=120),
 edition_key TEXT NOT NULL DEFAULT '',
 source TEXT NOT NULL CHECK(source IN ('manual','qr','existing')),
 status TEXT NOT NULL CHECK(status IN ('active','archived')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
 created_by TEXT NOT NULL, updated_by TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(company_id,kind,target_kind,target,edition_key)
);
CREATE INDEX supplier_directory_resources_company ON supplier_directory_resources(company_id,status,title);
