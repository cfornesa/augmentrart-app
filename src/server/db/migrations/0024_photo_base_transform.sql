ALTER TABLE photo_drawings
  ADD COLUMN IF NOT EXISTS base_transform JSONB;
