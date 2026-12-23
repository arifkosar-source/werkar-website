-- Private address book only; never changes supplier purchasing status.
CREATE TABLE IF NOT EXISTS supplier_directory_companies (
 id TEXT PRIMARY KEY, supplier_id TEXT UNIQUE REFERENCES suppliers(id) ON DELETE RESTRICT,
 name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 200),
 name_key TEXT NOT NULL UNIQUE CHECK(length(name_key)>0),
 status TEXT NOT NULL CHECK(status IN ('prospect','active','passive')),
 sector TEXT CHECK(sector IS NULL OR sector IN ('windows_doors','glass','hardware','construction','logistics','food','retail','services','other')),
 phone TEXT, fax TEXT, website TEXT, email TEXT, notes TEXT, version INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS supplier_directory_contacts (
 id TEXT PRIMARY KEY, company_id TEXT NOT NULL REFERENCES supplier_directory_companies(id) ON DELETE RESTRICT,
 first_name TEXT NOT NULL CHECK(length(trim(first_name)) BETWEEN 1 AND 100),
 last_name TEXT NOT NULL CHECK(length(trim(last_name)) BETWEEN 1 AND 100),
 name_key TEXT NOT NULL CHECK(length(name_key)>0), email_key TEXT, mobile_key TEXT,
 title TEXT, standard_title TEXT CHECK(standard_title IS NULL OR standard_title IN ('chair','president','founder','ceo','general_manager','deputy_general_manager','director','sales_director','sales_manager','export_director','export_manager','export_sales_director','export_sales_manager','purchasing','technical','production','business_manager','store_manager','operations','project_manager','finance','marketing','business_development','sales_representative','engineer_architect','customer_service','other')), email TEXT, mobile TEXT, phone TEXT, notes TEXT,
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','passive')),
 version INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS directory_contacts_company ON supplier_directory_contacts(company_id,last_name,first_name);
CREATE INDEX IF NOT EXISTS directory_companies_name ON supplier_directory_companies(name COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS directory_companies_sector ON supplier_directory_companies(sector,name);

-- Database trigger executes within each SQLite/D1 write, rather than relying on a client precheck.
-- A same-name person at one firm needs distinct comparable personal contact evidence to coexist.
-- Office/switchboard numbers are deliberately not unique; matching name alone across firms is not identity.
CREATE INDEX directory_contacts_identity ON supplier_directory_contacts(company_id,name_key);
CREATE TRIGGER directory_person_duplicate_insert BEFORE INSERT ON supplier_directory_contacts
WHEN EXISTS (
 SELECT 1 FROM supplier_directory_contacts c WHERE c.company_id=NEW.company_id AND c.name_key=NEW.name_key
 AND ((NEW.email_key IS NOT NULL AND c.email_key=NEW.email_key)
   OR (NEW.mobile_key IS NOT NULL AND c.mobile_key=NEW.mobile_key)
   OR NOT ((NEW.email_key IS NOT NULL AND c.email_key IS NOT NULL AND c.email_key<>NEW.email_key)
        OR (NEW.mobile_key IS NOT NULL AND c.mobile_key IS NOT NULL AND c.mobile_key<>NEW.mobile_key)))
)
BEGIN SELECT RAISE(ABORT,'Directory person duplicate'); END;
CREATE TRIGGER directory_person_duplicate_update BEFORE UPDATE OF name_key,email_key,mobile_key,company_id ON supplier_directory_contacts
WHEN (OLD.name_key IS NOT NEW.name_key OR OLD.email_key IS NOT NEW.email_key OR OLD.mobile_key IS NOT NEW.mobile_key OR OLD.company_id IS NOT NEW.company_id)
AND EXISTS (
 SELECT 1 FROM supplier_directory_contacts c WHERE c.id<>OLD.id AND c.company_id=NEW.company_id AND c.name_key=NEW.name_key
 AND ((NEW.email_key IS NOT NULL AND c.email_key=NEW.email_key)
   OR (NEW.mobile_key IS NOT NULL AND c.mobile_key=NEW.mobile_key)
   OR NOT ((NEW.email_key IS NOT NULL AND c.email_key IS NOT NULL AND c.email_key<>NEW.email_key)
        OR (NEW.mobile_key IS NOT NULL AND c.mobile_key IS NOT NULL AND c.mobile_key<>NEW.mobile_key)))
)
BEGIN SELECT RAISE(ABORT,'Directory person duplicate'); END;
