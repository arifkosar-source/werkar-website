CREATE TABLE quotation_documents (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id),
  supplier_id TEXT NOT NULL REFERENCES suppliers(id),
  reference TEXT NOT NULL,
  quote_date TEXT NOT NULL,
  valid_until TEXT NOT NULL,
  amount TEXT NOT NULL,
  currency TEXT NOT NULL,
  incoterm TEXT NOT NULL,
  lead_days INTEGER NOT NULL CHECK (lead_days >= 0),
  status TEXT NOT NULL CHECK (status IN ('review','revision','approved','rejected')),
  notes TEXT NOT NULL,
  filename TEXT NOT NULL,
  UNIQUE(project_id,supplier_id,reference)
);
CREATE INDEX quotation_documents_project ON quotation_documents(project_id, quote_date);
