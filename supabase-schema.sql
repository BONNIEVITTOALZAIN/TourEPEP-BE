-- ===================================
-- FF Tournament Point Calculator
-- Supabase Database Schema
-- ===================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Teams Table
CREATE TABLE IF NOT EXISTS teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  logo TEXT,
  captain TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Matches Table
CREATE TABLE IF NOT EXISTS matches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_number INTEGER NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Results Table
CREATE TABLE IF NOT EXISTS results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  placement INTEGER,
  kills INTEGER,
  placement_points INTEGER DEFAULT 0,
  kill_points INTEGER DEFAULT 0,
  total_points INTEGER DEFAULT 0,
  confidence NUMERIC,
  image_url TEXT,
  image_hash TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(team_id, match_id)
);

-- Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT,
  action TEXT NOT NULL,
  result_id UUID REFERENCES results(id) ON DELETE SET NULL,
  ai_result JSONB,
  final_result JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_results_team_id ON results(team_id);
CREATE INDEX IF NOT EXISTS idx_results_match_id ON results(match_id);
CREATE INDEX IF NOT EXISTS idx_results_image_hash ON results(image_hash);
CREATE INDEX IF NOT EXISTS idx_audit_logs_result_id ON audit_logs(result_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- Enable Row Level Security
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE results ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies (allow authenticated users full access, service role bypasses)
CREATE POLICY "Allow authenticated access to teams" ON teams
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Allow authenticated access to matches" ON matches
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Allow authenticated access to results" ON results
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Allow authenticated access to audit_logs" ON audit_logs
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Create storage bucket for tournament files
-- Note: Run this in Supabase Dashboard > Storage, or via API:
-- INSERT INTO storage.buckets (id, name, public) VALUES ('tournament', 'tournament', true);
