CREATE TABLE IF NOT EXISTS platform_room_look (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  look JSONB NOT NULL
);
