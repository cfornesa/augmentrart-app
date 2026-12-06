CREATE TABLE IF NOT EXISTS artists (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pieces (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  artist_id INTEGER NOT NULL REFERENCES artists(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('draft', 'active', 'archived')),
  current_version_id INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS piece_versions (
  id SERIAL PRIMARY KEY,
  piece_id INTEGER NOT NULL REFERENCES pieces(id),
  version_number INTEGER NOT NULL,
  html_code TEXT NOT NULL DEFAULT '',
  css_code TEXT NOT NULL DEFAULT '',
  generated_code TEXT NOT NULL DEFAULT '',
  prompt TEXT,
  vendor TEXT,
  model TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (piece_id, version_number)
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'pieces_current_version_id_fkey'
      AND conrelid = 'pieces'::regclass
  ) THEN
    ALTER TABLE pieces
      ADD CONSTRAINT pieces_current_version_id_fkey
      FOREIGN KEY (current_version_id) REFERENCES piece_versions(id);
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS pieces_public_order_idx
  ON pieces (updated_at DESC, slug)
  WHERE status = 'active' AND current_version_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS piece_versions_piece_idx
  ON piece_versions (piece_id, version_number DESC);
