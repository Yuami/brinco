CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY NOT NULL,
  nickname TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  best_ms INTEGER,
  clock_ms INTEGER,
  yarn INTEGER,
  best_at INTEGER
);
CREATE INDEX IF NOT EXISTS players_ranking ON players(best_ms, best_at);
