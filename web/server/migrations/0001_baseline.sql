CREATE TABLE visitors (
  id TEXT PRIMARY KEY,
  first_seen TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE visits (
  visitor_id TEXT NOT NULL REFERENCES visitors(id),
  visit_id TEXT NOT NULL,
  page TEXT NOT NULL,
  referrer_host TEXT,
  visited_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(visitor_id,visit_id)
);
CREATE INDEX visits_by_date ON visits(visited_at);
CREATE TABLE visit_attribution (
  visitor_id TEXT NOT NULL,
  visit_id TEXT NOT NULL,
  source TEXT, medium TEXT, campaign TEXT, country TEXT, region TEXT,
  PRIMARY KEY(visitor_id,visit_id),
  FOREIGN KEY(visitor_id,visit_id) REFERENCES visits(visitor_id,visit_id)
);
CREATE TABLE editions (
  day TEXT PRIMARY KEY,
  exercise TEXT NOT NULL,
  version INTEGER NOT NULL,
  items TEXT NOT NULL
);
CREATE TABLE games (
  id TEXT PRIMARY KEY,
  visitor_id TEXT NOT NULL REFERENCES visitors(id),
  day TEXT NOT NULL,
  exercise TEXT NOT NULL,
  mode TEXT NOT NULL CHECK(mode IN ('daily','practice')),
  version INTEGER NOT NULL,
  practice_seed TEXT,
  start_ms INTEGER NOT NULL,
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT,
  elapsed_ms INTEGER,
  score REAL,
  accuracy REAL,
  result TEXT,
  responses TEXT,
  interrupted INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX one_daily ON games(visitor_id,day) WHERE mode='daily';
CREATE INDEX games_by_start ON games(started_at);
CREATE INDEX games_by_completion ON games(completed_at);
CREATE INDEX games_by_player ON games(visitor_id,mode,day DESC);
CREATE INDEX games_by_score ON games(day,version,exercise,score) WHERE mode='daily' AND score IS NOT NULL;
CREATE TABLE comparisons (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL UNIQUE REFERENCES visitors(id),
  snapshot TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
