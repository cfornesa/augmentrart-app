CREATE TABLE IF NOT EXISTS piece_additions (
  piece_id INTEGER PRIMARY KEY REFERENCES pieces(id),
  record JSONB NOT NULL CHECK (octet_length(record::text) <= 262144),
  revision INTEGER NOT NULL CHECK (revision > 0),
  artist_id INTEGER NOT NULL REFERENCES artists(id),
  saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
