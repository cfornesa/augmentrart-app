ALTER TABLE photo_drawings DROP CONSTRAINT IF EXISTS photo_drawings_pkey;
ALTER TABLE photo_drawings ADD PRIMARY KEY (piece_id, photo_file_id);
