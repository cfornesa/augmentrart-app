ALTER TABLE files
  DROP CONSTRAINT files_content_type_check,
  ADD CONSTRAINT files_content_type_check CHECK (content_type IN ('image/png', 'image/jpeg', 'image/gif', 'image/webp', 'model/gltf-binary', 'model/gltf+json', 'audio/mpeg', 'audio/wav', 'audio/ogg')),
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS alt_text TEXT,
  ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ;

ALTER TABLE piece_versions ADD COLUMN IF NOT EXISTS media_refs JSONB NOT NULL DEFAULT '[]'::jsonb;
