ALTER TABLE files
  ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS revision INTEGER NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS file_revisions (
  file_id TEXT NOT NULL REFERENCES files(id),
  revision INTEGER NOT NULL,
  object_name TEXT NOT NULL,
  content_type TEXT NOT NULL CHECK (content_type IN ('image/png', 'image/jpeg', 'image/gif', 'image/webp', 'model/gltf-binary', 'model/gltf+json', 'audio/mpeg', 'audio/wav', 'audio/ogg')),
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  original_name TEXT NOT NULL,
  replaced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (file_id, revision)
);

CREATE INDEX IF NOT EXISTS file_revisions_latest_idx ON file_revisions (file_id, revision DESC);
