ALTER TABLE piece_versions
  ADD COLUMN parent_version_id INTEGER REFERENCES piece_versions(id),
  ADD COLUMN deleted_at TIMESTAMPTZ;
