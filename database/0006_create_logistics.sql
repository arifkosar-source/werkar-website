CREATE TABLE IF NOT EXISTS shipments (
 id TEXT PRIMARY KEY NOT NULL,
 purchase_order_id TEXT NOT NULL REFERENCES purchase_orders(id) ON DELETE RESTRICT,
 reference TEXT NOT NULL COLLATE NOCASE UNIQUE,
 origin_country TEXT NOT NULL CHECK(origin_country GLOB '[A-Z][A-Z]'),
 destination_country TEXT NOT NULL CHECK(destination_country GLOB '[A-Z][A-Z]'),
 destination_place TEXT NOT NULL CHECK(length(trim(destination_place))>0),
 transport_mode TEXT NOT NULL CHECK(transport_mode IN ('road','sea','air','rail','multimodal')),
 carrier TEXT,
 tracking_reference TEXT,
 planned_departure TEXT,
 planned_arrival TEXT,
 status TEXT NOT NULL DEFAULT 'planned' CHECK(status IN ('planned','production','quality_review','packed','dispatched','customs','delivered','closed','cancelled')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK(planned_arrival IS NULL OR planned_departure IS NULL OR planned_arrival>=planned_departure)
);
CREATE TABLE IF NOT EXISTS shipment_packages (
 id TEXT PRIMARY KEY NOT NULL,
 shipment_id TEXT NOT NULL REFERENCES shipments(id) ON DELETE RESTRICT,
 package_reference TEXT NOT NULL,
 length_cm REAL NOT NULL CHECK(length_cm>0),
 width_cm REAL NOT NULL CHECK(width_cm>0),
 height_cm REAL NOT NULL CHECK(height_cm>0),
 gross_weight_kg REAL NOT NULL CHECK(gross_weight_kg>0),
 UNIQUE(shipment_id,package_reference)
);
CREATE TABLE IF NOT EXISTS shipment_events (
 id TEXT PRIMARY KEY NOT NULL,
 shipment_id TEXT NOT NULL REFERENCES shipments(id) ON DELETE RESTRICT,
 event_type TEXT NOT NULL,
 event_date TEXT NOT NULL,
 notes TEXT NOT NULL,
 actor_id TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS shipment_documents (
 id TEXT PRIMARY KEY NOT NULL,
 shipment_id TEXT NOT NULL REFERENCES shipments(id) ON DELETE RESTRICT,
 document_type TEXT NOT NULL CHECK(document_type IN ('invoice','packing_list','transport','origin','insurance','customs','quality','delivery','other')),
 document_reference TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','received','verified','rejected')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS shipments_order_idx ON shipments(purchase_order_id);
CREATE INDEX IF NOT EXISTS shipment_events_idx ON shipment_events(shipment_id);
