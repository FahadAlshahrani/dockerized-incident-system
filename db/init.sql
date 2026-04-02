CREATE TABLE incidents (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'pending',
  severity TEXT DEFAULT 'unclassified',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);