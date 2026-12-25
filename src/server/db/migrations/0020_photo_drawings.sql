CREATE TABLE IF NOT EXISTS photo_drawings (
  piece_id INTEGER PRIMARY KEY REFERENCES pieces(id),
  photo_file_id TEXT NOT NULL REFERENCES files(id),
  png BYTEA NOT NULL CHECK (octet_length(png) <= 2097152),
  revision INTEGER NOT NULL CHECK (revision > 0),
  artist_id INTEGER NOT NULL REFERENCES artists(id),
  saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
