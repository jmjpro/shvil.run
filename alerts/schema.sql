-- Items already seen, so each comment or message is emailed once.
CREATE TABLE IF NOT EXISTS seen (
  id TEXT PRIMARY KEY,          -- "<network>:<item id>"
  network TEXT NOT NULL,
  first_seen TEXT NOT NULL
);
-- Tokens that rotate (Instagram, Threads) and small bits of state.
CREATE TABLE IF NOT EXISTS kv (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated TEXT NOT NULL
);
