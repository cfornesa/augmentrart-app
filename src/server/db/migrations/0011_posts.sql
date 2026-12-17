CREATE TABLE IF NOT EXISTS posts (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  artist_id INTEGER NOT NULL REFERENCES artists(id),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  current_version_id INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS post_versions (
  id SERIAL PRIMARY KEY,
  post_id INTEGER NOT NULL REFERENCES posts(id),
  version_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  piece_id INTEGER REFERENCES pieces(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (post_id, version_number)
);
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE contype = 'f'
      AND conrelid = 'posts'::regclass
      AND confrelid = 'post_versions'::regclass
      AND conkey = ARRAY[(SELECT attnum FROM pg_attribute
        WHERE attrelid = 'posts'::regclass AND attname = 'current_version_id')]::smallint[]
      AND confkey = ARRAY[(SELECT attnum FROM pg_attribute
        WHERE attrelid = 'post_versions'::regclass AND attname = 'id')]::smallint[]
  ) THEN
    ALTER TABLE posts ADD FOREIGN KEY (current_version_id) REFERENCES post_versions(id);
  END IF;
END
$$;
