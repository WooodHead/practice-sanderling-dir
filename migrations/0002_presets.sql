CREATE TABLE budget_presets (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL,
  label TEXT NOT NULL,
  seats INTEGER NOT NULL CHECK (seats >= 1 AND seats <= 500),
  clients INTEGER NOT NULL CHECK (clients >= 1 AND clients <= 5000),
  billing_cycle TEXT NOT NULL CHECK (billing_cycle IN ('annual', 'monthly')),
  slugs_json TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX budget_presets_account ON budget_presets(account_id, updated_at DESC);
