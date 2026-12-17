ALTER TABLE piece_versions ADD COLUMN IF NOT EXISTS thumbnail_file_id TEXT NULL REFERENCES files(id);
