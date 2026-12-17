CREATE TABLE IF NOT EXISTS reactions (
  id SERIAL PRIMARY KEY,
  artist_id INTEGER NOT NULL REFERENCES artists(id),
  piece_id INTEGER REFERENCES pieces(id),
  post_id INTEGER REFERENCES posts(id),
  kind TEXT NOT NULL CHECK (kind IN ('love')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  CHECK ((piece_id IS NOT NULL) <> (post_id IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS reactions_piece_artist_kind_idx
  ON reactions (piece_id, artist_id, kind) WHERE piece_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS reactions_post_artist_kind_idx
  ON reactions (post_id, artist_id, kind) WHERE post_id IS NOT NULL;
