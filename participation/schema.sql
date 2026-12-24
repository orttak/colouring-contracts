-- Fixed columns only for what the database must check or look up.
-- Everything else lives in the JSON column "data", so new questions or fields
-- need no migration. In Postgres/Supabase, "data" becomes jsonb.

CREATE TABLE IF NOT EXISTS attribute_versions (   -- the exact wording that was voted on
  attribute_id TEXT NOT NULL,
  rev          INTEGER NOT NULL,
  data         TEXT NOT NULL CHECK (json_valid(data)),
  PRIMARY KEY (attribute_id, rev)
);

CREATE TABLE IF NOT EXISTS codes (                -- shared community codes
  code_hash TEXT PRIMARY KEY,
  active    INTEGER NOT NULL DEFAULT 1,
  data      TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(data))   -- {"label": "Germany"}
);

CREATE TABLE IF NOT EXISTS participants (
  id         INTEGER PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  code_hash  TEXT NOT NULL REFERENCES codes(code_hash),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  data       TEXT NOT NULL CHECK (json_valid(data))               -- {"name", "countries": ["DEU"], "organisation"}
);

-- Append-only: a changed vote is a new row and the latest one counts.
CREATE TABLE IF NOT EXISTS entries (
  id             INTEGER PRIMARY KEY,
  kind           TEXT NOT NULL,                   -- vote | comment | proposal
  participant_id INTEGER NOT NULL REFERENCES participants(id),
  attribute_id   TEXT,                            -- empty for proposals
  rev            INTEGER,
  hidden         INTEGER NOT NULL DEFAULT 0,      -- moderation
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  data           TEXT NOT NULL CHECK (json_valid(data)),
  FOREIGN KEY (attribute_id, rev) REFERENCES attribute_versions(attribute_id, rev)
);
CREATE INDEX IF NOT EXISTS entries_lookup ON entries (kind, attribute_id, rev, participant_id);
