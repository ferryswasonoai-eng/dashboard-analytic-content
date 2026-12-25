CREATE TABLE IF NOT EXISTS videos (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  channel TEXT NOT NULL,
  thumb TEXT,
  duration_sec INTEGER NOT NULL,
  published_at TEXT NOT NULL,
  refreshed_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS snapshots (
  video_id TEXT NOT NULL,
  taken_at TEXT NOT NULL,
  views INTEGER NOT NULL,
  likes INTEGER,
  comments INTEGER,
  PRIMARY KEY (video_id, taken_at)
);
CREATE INDEX IF NOT EXISTS snapshots_time ON snapshots (taken_at);
