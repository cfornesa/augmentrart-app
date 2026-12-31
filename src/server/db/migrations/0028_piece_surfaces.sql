CREATE TABLE IF NOT EXISTS piece_surfaces (
  piece_id INTEGER PRIMARY KEY REFERENCES pieces(id),
  record JSONB NOT NULL CHECK (octet_length(record::text) <= 1048576),
  png BYTEA NOT NULL CHECK (octet_length(png) <= 2097152),
  revision INTEGER NOT NULL CHECK (revision > 0),
  artist_id INTEGER NOT NULL REFERENCES artists(id),
  saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
