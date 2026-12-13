CREATE TABLE catalogue_revisions (
 slug TEXT NOT NULL,
 revision INTEGER NOT NULL CHECK(revision>0),
 title TEXT NOT NULL,
 path TEXT NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('draft','approved','withdrawn')),
 actor TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(slug,revision)
);
