-- Bloque 2 de instalación — partidos, estadísticas e imágenes.

CREATE TABLE IF NOT EXISTS fantasy_final.sofascore_match_events (
    id BIGSERIAL PRIMARY KEY,
    evento_id BIGINT NOT NULL UNIQUE,
    temporada_id BIGINT NOT NULL REFERENCES fantasy_final.temporadas(id),
    matchday_id BIGINT REFERENCES fantasy_final.sofascore_matchdays(id),
    matchday INTEGER NOT NULL,
    fecha TIMESTAMPTZ,
    home_team_id BIGINT REFERENCES fantasy_final.sofascore_teams(id),
    away_team_id BIGINT REFERENCES fantasy_final.sofascore_teams(id),
    home_goals INTEGER,
    away_goals INTEGER,
    status TEXT NOT NULL DEFAULT 'scheduled',
    incidents_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    last_stats_sync_at TIMESTAMPTZ,
    stats_sync_status TEXT NOT NULL DEFAULT 'pending',
    stats_sync_attempts INTEGER NOT NULL DEFAULT 0,
    processed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fantasy_final.jugador_stats (
    id BIGSERIAL PRIMARY KEY,
    player_id BIGINT NOT NULL REFERENCES fantasy_final.players(id),
    match_id BIGINT NOT NULL REFERENCES fantasy_final.sofascore_match_events(id),
    temporada_id BIGINT NOT NULL REFERENCES fantasy_final.temporadas(id),
    matchday INTEGER NOT NULL,
    position_at_match TEXT NOT NULL CHECK (position_at_match IN ('POR', 'DEF', 'MED', 'DEL')),
    role_at_match TEXT,
    minutes_played INTEGER NOT NULL DEFAULT 0,
    goals INTEGER NOT NULL DEFAULT 0,
    assists INTEGER NOT NULL DEFAULT 0,
    shots_on_target INTEGER NOT NULL DEFAULT 0,
    shots_off_target INTEGER NOT NULL DEFAULT 0,
    key_passes INTEGER NOT NULL DEFAULT 0,
    dribbles_completed INTEGER NOT NULL DEFAULT 0,
    aerials_won INTEGER NOT NULL DEFAULT 0,
    interceptions INTEGER NOT NULL DEFAULT 0,
    clearances INTEGER NOT NULL DEFAULT 0,
    tackles_won INTEGER NOT NULL DEFAULT 0,
    fouls_committed INTEGER NOT NULL DEFAULT 0,
    fouls_suffered INTEGER NOT NULL DEFAULT 0,
    yellow_cards INTEGER NOT NULL DEFAULT 0,
    red_cards INTEGER NOT NULL DEFAULT 0,
    second_yellow BOOLEAN NOT NULL DEFAULT FALSE,
    penalties_scored INTEGER NOT NULL DEFAULT 0,
    penalties_missed INTEGER NOT NULL DEFAULT 0,
    penalties_conceded INTEGER NOT NULL DEFAULT 0,
    penalties_saved INTEGER NOT NULL DEFAULT 0,
    own_goals INTEGER NOT NULL DEFAULT 0,
    saves INTEGER NOT NULL DEFAULT 0,
    ball_recovery INTEGER NOT NULL DEFAULT 0,
    blocked_scoring_attempt INTEGER NOT NULL DEFAULT 0,
    clean_sheet BOOLEAN NOT NULL DEFAULT FALSE,
    goals_conceded INTEGER NOT NULL DEFAULT 0,
    rating NUMERIC(4,2),
    stats_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    fantasy_points INTEGER,
    scoring_version TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (player_id, match_id)
);

CREATE TABLE IF NOT EXISTS fantasy_final.imagenes_jugadores (
    player_id BIGINT PRIMARY KEY REFERENCES fantasy_final.players(id),
    image_url TEXT,
    image_path TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fantasy_final.imagenes_equipos (
    team_id BIGINT PRIMARY KEY REFERENCES fantasy_final.sofascore_teams(id),
    image_url TEXT,
    image_path TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stats_match
    ON fantasy_final.jugador_stats(match_id);
CREATE INDEX IF NOT EXISTS idx_stats_player_matchday
    ON fantasy_final.jugador_stats(player_id, temporada_id, matchday);
CREATE INDEX IF NOT EXISTS idx_matches_status
    ON fantasy_final.sofascore_match_events(status, stats_sync_status);

SELECT 'partidos_estadisticas_creado' AS resultado;
