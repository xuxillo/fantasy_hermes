-- ============================================================
-- Esquema de tablas para LaLiga datos (temporada 2025/2026)
-- ============================================================

-- Tabla de equipos (sofascore_teams)
CREATE TABLE IF NOT EXISTS sofascore_teams (
    id BIGINT PRIMARY KEY,
    name TEXT NOT NULL,
    short_name TEXT,
    slug TEXT,
    raw JSONB DEFAULT '{}'::jsonb
);

-- Tabla de jugadores (sofascore_players)
CREATE TABLE IF NOT EXISTS sofascore_players (
    id BIGINT PRIMARY KEY,
    name TEXT NOT NULL,
    short_name TEXT,
    position TEXT,
    role TEXT,
    club_id BIGINT REFERENCES sofascore_teams(id),
    club_name TEXT,
    raw JSONB DEFAULT '{}'::jsonb
);

-- Tabla de eventos de partido (sofascore_match_events)
CREATE TABLE IF NOT EXISTS sofascore_match_events (
    id BIGSERIAL PRIMARY KEY,
    evento_id BIGINT UNIQUE,
    temporada_id TEXT NOT NULL,
    matchday TEXT,
    fecha TIMESTAMPTZ,
    home_team_id BIGINT REFERENCES sofascore_teams(id),
    away_team_id BIGINT REFERENCES sofascore_teams(id),
    home_goals INTEGER,
    away_goals INTEGER,
    status TEXT,
    stats_sync_status TEXT DEFAULT 'pending'
);

-- Tabla de imágenes de equipos (imagenes_equipos)
CREATE TABLE IF NOT EXISTS imagenes_equipos (
    team_id BIGINT PRIMARY KEY REFERENCES sofascore_teams(id),
    image_url TEXT,
    image_path TEXT
);

-- Tabla de imágenes de jugadores (imagenes_jugadores)
CREATE TABLE IF NOT EXISTS imagenes_jugadores (
    player_id BIGINT PRIMARY KEY REFERENCES sofascore_players(id),
    image_url TEXT,
    image_path TEXT
);