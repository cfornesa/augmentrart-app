ALTER TABLE pieces ADD COLUMN IF NOT EXISTS fork_source_id INTEGER REFERENCES pieces(id),
  ADD COLUMN IF NOT EXISTS fork_source_title TEXT,
  ADD COLUMN IF NOT EXISTS fork_source_slug TEXT;
