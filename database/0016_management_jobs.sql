CREATE TABLE management_jobs (
  sequence INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id TEXT NOT NULL REFERENCES management_users(id),
  resource TEXT NOT NULL,
  module TEXT NOT NULL,
  lock_key TEXT NOT NULL,
  request_key TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  payload TEXT CHECK (payload IS NULL OR json_valid(payload)),
  depends_on INTEGER REFERENCES management_jobs(sequence),
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','retrying','completed','failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  available_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  finished_at INTEGER,
  lease_token TEXT,
  lease_expires_at INTEGER,
  result TEXT CHECK (result IS NULL OR json_valid(result)),
  message TEXT,
  UNIQUE (actor_id, request_key),
  CHECK (depends_on IS NULL OR depends_on < sequence)
);
CREATE INDEX management_jobs_claim ON management_jobs(status, available_at, sequence);
CREATE INDEX management_jobs_lock ON management_jobs(lock_key, sequence, status);
CREATE INDEX management_jobs_actor ON management_jobs(actor_id, sequence DESC);
