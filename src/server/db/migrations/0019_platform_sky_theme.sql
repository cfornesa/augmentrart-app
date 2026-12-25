CREATE TABLE IF NOT EXISTS platform_sky_theme (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  theme JSONB NOT NULL
);
