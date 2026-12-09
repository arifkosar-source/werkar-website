CREATE TABLE IF NOT EXISTS organization_branding (
  organization_id TEXT PRIMARY KEY,
  brand_name TEXT NOT NULL,
  primary_color TEXT NOT NULL,
  website TEXT NOT NULL DEFAULT '',
  contact TEXT NOT NULL DEFAULT '',
  revision TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS organization_brand_assets (
  organization_id TEXT NOT NULL REFERENCES organization_branding(organization_id),
  slot TEXT NOT NULL CHECK(slot IN ('main','light','dark','favicon')),
  media_type TEXT NOT NULL CHECK(media_type IN ('image/png','image/svg+xml')),
  content_base64 TEXT NOT NULL,
  PRIMARY KEY(organization_id,slot)
);
