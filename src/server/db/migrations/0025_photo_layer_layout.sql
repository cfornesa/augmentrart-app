ALTER TABLE photo_drawings
  ADD COLUMN IF NOT EXISTS layer_layout JSONB;
