-- Krikbuzz Live: Supabase (PostgreSQL) Schema
-- Idempotent migration for users, matches, balls, predictions, chat_messages, and innings_summaries.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'fan' CHECK (role IN ('fan', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS matches (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    team_a TEXT NOT NULL,
    team_b TEXT NOT NULL,
    overs_per_innings INT NOT NULL DEFAULT 5,
    status TEXT NOT NULL DEFAULT 'live' CHECK (status IN ('upcoming', 'live', 'completed')),
    current_innings INT NOT NULL DEFAULT 1,
    loop_count INT NOT NULL DEFAULT 0,
    last_seq INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS balls (
    id BIGSERIAL PRIMARY KEY,
    match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    seq INT NOT NULL,
    innings INT NOT NULL,
    over_num INT NOT NULL,
    ball_in_over INT NOT NULL,
    is_legal BOOLEAN NOT NULL DEFAULT TRUE,
    extra_type TEXT CHECK (extra_type IN ('wide', 'noball', 'bye', 'legbye')),
    runs_off_bat INT NOT NULL DEFAULT 0,
    extras INT NOT NULL DEFAULT 0,
    total_runs INT NOT NULL DEFAULT 0,
    is_wicket BOOLEAN NOT NULL DEFAULT FALSE,
    wicket_kind TEXT,
    batter TEXT NOT NULL,
    non_striker TEXT NOT NULL,
    bowler TEXT NOT NULL,
    commentary TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (match_id, seq)
);

CREATE INDEX IF NOT EXISTS idx_balls_match_seq ON balls (match_id, seq);
CREATE INDEX IF NOT EXISTS idx_balls_match_innings_over ON balls (match_id, innings, over_num);

CREATE TABLE IF NOT EXISTS predictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    innings INT NOT NULL,
    over_num INT NOT NULL,
    bucket TEXT NOT NULL CHECK (bucket IN ('0-5', '6-10', '11+')),
    points_awarded INT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (match_id, user_id, innings, over_num)
);

CREATE INDEX IF NOT EXISTS idx_predictions_match_user ON predictions (match_id, user_id);

CREATE TABLE IF NOT EXISTS chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_name TEXT NOT NULL,
    text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_match_created ON chat_messages (match_id, created_at DESC);

CREATE TABLE IF NOT EXISTS innings_summaries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    innings INT NOT NULL,
    loop_count INT NOT NULL DEFAULT 0,
    summary_text TEXT NOT NULL,
    highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
