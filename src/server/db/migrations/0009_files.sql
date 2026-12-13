CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY,
  artist_id INTEGER NOT NULL REFERENCES artists(id),
  object_name TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('image', 'model')),
  content_type TEXT NOT NULL CHECK (content_type IN ('image/png', 'image/jpeg', 'model/gltf-binary', 'model/gltf+json')),
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  original_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS files_artist_id_idx ON files (artist_id);
