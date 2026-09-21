export const WATCHWARE_DDL_STATEMENTS = `
-- Watchware PostgreSQL Relational Schema (20 Tables)

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS github_identities (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  github_user_id VARCHAR(255) UNIQUE NOT NULL,
  username VARCHAR(255) NOT NULL,
  avatar_url TEXT,
  access_token_hash VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS repositories (
  id UUID PRIMARY KEY,
  url TEXT UNIQUE NOT NULL,
  owner VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  default_branch VARCHAR(255) NOT NULL DEFAULT 'main',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS repository_snapshots (
  id UUID PRIMARY KEY,
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  commit_hash VARCHAR(255) NOT NULL,
  tree_hash VARCHAR(255),
  snapshot_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_repo_commit UNIQUE (repository_id, commit_hash)
);

CREATE TABLE IF NOT EXISTS analysis_jobs (
  id UUID PRIMARY KEY,
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  snapshot_id UUID NOT NULL REFERENCES repository_snapshots(id) ON DELETE RESTRICT,
  current_stage VARCHAR(100) NOT NULL,
  status VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS analysis_stages (
  id UUID PRIMARY KEY,
  job_id UUID NOT NULL REFERENCES analysis_jobs(id) ON DELETE CASCADE,
  stage_type VARCHAR(100) NOT NULL,
  status VARCHAR(50) NOT NULL,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS artifacts (
  id UUID PRIMARY KEY,
  job_id UUID NOT NULL REFERENCES analysis_jobs(id) ON DELETE CASCADE,
  snapshot_id UUID NOT NULL REFERENCES repository_snapshots(id) ON DELETE RESTRICT,
  stage_type VARCHAR(100) NOT NULL,
  artifact_type VARCHAR(100) NOT NULL,
  uri TEXT NOT NULL,
  sha256_checksum VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS evidence_records (
  id UUID PRIMARY KEY,
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  snapshot_id UUID NOT NULL REFERENCES repository_snapshots(id) ON DELETE RESTRICT,
  file_path TEXT NOT NULL,
  start_line INT NOT NULL,
  start_column INT NOT NULL,
  end_line INT NOT NULL,
  end_column INT NOT NULL,
  entity_id VARCHAR(255),
  evidence_type VARCHAR(50) NOT NULL,
  confidence VARCHAR(50) NOT NULL,
  snippet TEXT,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS software_entities (
  id VARCHAR(255) PRIMARY KEY,
  snapshot_id UUID NOT NULL REFERENCES repository_snapshots(id) ON DELETE RESTRICT,
  kind VARCHAR(50) NOT NULL,
  name VARCHAR(255) NOT NULL,
  file_path TEXT NOT NULL,
  exported BOOLEAN NOT NULL DEFAULT FALSE,
  evidence_id UUID NOT NULL REFERENCES evidence_records(id) ON DELETE CASCADE,
  confidence VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS software_relationships (
  id UUID PRIMARY KEY,
  snapshot_id UUID NOT NULL REFERENCES repository_snapshots(id) ON DELETE RESTRICT,
  source_entity_id VARCHAR(255) NOT NULL REFERENCES software_entities(id) ON DELETE CASCADE,
  target_entity_id VARCHAR(255) NOT NULL REFERENCES software_entities(id) ON DELETE CASCADE,
  kind VARCHAR(50) NOT NULL,
  evidence_id UUID NOT NULL REFERENCES evidence_records(id) ON DELETE CASCADE,
  confidence VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS behavior_flows (
  id UUID PRIMARY KEY,
  snapshot_id UUID NOT NULL REFERENCES repository_snapshots(id) ON DELETE RESTRICT,
  name VARCHAR(255) NOT NULL,
  trigger_type VARCHAR(50) NOT NULL,
  evidence_id UUID NOT NULL REFERENCES evidence_records(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS business_concepts (
  id UUID PRIMARY KEY,
  snapshot_id UUID NOT NULL REFERENCES repository_snapshots(id) ON DELETE RESTRICT,
  domain_name VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS learning_models (
  id UUID PRIMARY KEY,
  snapshot_id UUID NOT NULL REFERENCES repository_snapshots(id) ON DELETE RESTRICT,
  title VARCHAR(255) NOT NULL,
  overview TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chapters (
  id UUID PRIMARY KEY,
  learning_model_id UUID NOT NULL REFERENCES learning_models(id) ON DELETE CASCADE,
  order_index INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS scenes (
  id UUID PRIMARY KEY,
  chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  duration_ms INT NOT NULL,
  keyframe_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS questions (
  id UUID PRIMARY KEY,
  chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  category VARCHAR(50) NOT NULL,
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS answers (
  id UUID PRIMARY KEY,
  question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assets (
  id UUID PRIMARY KEY,
  scene_id UUID NOT NULL REFERENCES scenes(id) ON DELETE CASCADE,
  asset_type VARCHAR(50) NOT NULL,
  uri TEXT NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  sha256_checksum VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY,
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  snapshot_id UUID NOT NULL REFERENCES repository_snapshots(id) ON DELETE RESTRICT,
  chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE RESTRICT,
  playback_state VARCHAR(50) NOT NULL DEFAULT 'IDLE',
  current_timestamp_ms INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY,
  job_id UUID NOT NULL REFERENCES analysis_jobs(id) ON DELETE CASCADE,
  snapshot_id UUID NOT NULL REFERENCES repository_snapshots(id) ON DELETE RESTRICT,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Canonical Knowledge Graph Tables
CREATE TABLE IF NOT EXISTS kg_nodes (
  id VARCHAR(255) PRIMARY KEY,
  snapshot_id UUID NOT NULL REFERENCES repository_snapshots(id) ON DELETE CASCADE,
  category VARCHAR(50) NOT NULL,
  name VARCHAR(255) NOT NULL,
  qualified_name TEXT,
  file_path TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  confidence VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS kg_edges (
  id VARCHAR(255) PRIMARY KEY,
  snapshot_id UUID NOT NULL REFERENCES repository_snapshots(id) ON DELETE CASCADE,
  source_node_id VARCHAR(255) NOT NULL REFERENCES kg_nodes(id) ON DELETE CASCADE,
  target_node_id VARCHAR(255) NOT NULL REFERENCES kg_nodes(id) ON DELETE CASCADE,
  category VARCHAR(50) NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  confidence VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance Indexes for Fast Lookups
CREATE INDEX IF NOT EXISTS idx_snapshots_repo_commit ON repository_snapshots(repository_id, commit_hash);
CREATE INDEX IF NOT EXISTS idx_evidence_snapshot_file ON evidence_records(snapshot_id, file_path);
CREATE INDEX IF NOT EXISTS idx_entities_snapshot_path ON software_entities(snapshot_id, file_path);
CREATE INDEX IF NOT EXISTS idx_relationships_source_target ON software_relationships(snapshot_id, source_entity_id, target_entity_id);
CREATE INDEX IF NOT EXISTS idx_kg_nodes_snapshot_cat ON kg_nodes(snapshot_id, category);
CREATE INDEX IF NOT EXISTS idx_kg_edges_source_target ON kg_edges(snapshot_id, source_node_id, target_node_id);
CREATE INDEX IF NOT EXISTS idx_scenes_chapter ON scenes(chapter_id);
CREATE INDEX IF NOT EXISTS idx_sessions_snapshot ON sessions(snapshot_id);
`;

