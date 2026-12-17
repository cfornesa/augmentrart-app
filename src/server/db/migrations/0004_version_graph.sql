ALTER TABLE piece_versions
  ADD COLUMN IF NOT EXISTS parent_version_id INTEGER REFERENCES piece_versions(id),
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
