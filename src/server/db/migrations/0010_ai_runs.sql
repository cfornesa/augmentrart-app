CREATE TABLE IF NOT EXISTS ai_runs (
  id SERIAL PRIMARY KEY,
  artist_id INTEGER NOT NULL REFERENCES artists(id),
  kind TEXT NOT NULL CHECK (kind IN ('create', 'edit')),
  status TEXT NOT NULL CHECK (status IN ('running', 'done', 'failed', 'not_sent')),
  error TEXT,
  model TEXT NOT NULL,
  input_tokens INTEGER,
  output_tokens INTEGER,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS ai_runs_artist_started_idx ON ai_runs (artist_id, started_at DESC);
CREATE INDEX IF NOT EXISTS ai_runs_status_started_idx ON ai_runs (status, started_at);
