-- Reserved after independent supplier contact directory 0025. Apply only after staging ledger review.
-- Append-only, project-keyed draft snapshots. No modification to existing records.
CREATE TABLE field_survey_revisions (
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
 revision INTEGER NOT NULL CHECK(revision BETWEEN 1 AND 2147483647),
 actor_id TEXT NOT NULL CHECK(length(trim(actor_id)) BETWEEN 1 AND 200),
 rows_json TEXT NOT NULL CHECK(length(rows_json)<=250000 AND json_valid(rows_json) AND json_type(rows_json)='array' AND json_array_length(rows_json)<=100),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 PRIMARY KEY(project_id,revision)
);
CREATE TRIGGER field_survey_revision_immutable_update BEFORE UPDATE ON field_survey_revisions
BEGIN SELECT RAISE(ABORT,'Survey revisions are immutable'); END;
CREATE TRIGGER field_survey_revision_immutable_delete BEFORE DELETE ON field_survey_revisions
BEGIN SELECT RAISE(ABORT,'Survey revisions are immutable'); END;
