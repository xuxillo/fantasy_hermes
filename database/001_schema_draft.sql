-- BORRADOR DE PRIMERA INSTALACIÓN — ejecutar solo en el esquema aislado fantasy_final.
-- Fuente: docs/03_ARQUITECTURA/12_MODELO_DATOS_DEFINITIVO.md
-- Supabase será la única fuente de datos; el backend será el único escritor.

-- Esquema aislado: no toca las tablas antiguas que siguen en `public`.
CREATE SCHEMA IF NOT EXISTS fantasy_final;
SET search_path TO fantasy_final, public;

-- Catálogo deportivo externo
CREATE TABLE temporadas (
    id BIGSERIAL PRIMARY KEY,
    sofascore_season_id BIGINT NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    torneo_id BIGINT NOT NULL,
    torneo_nombre TEXT,
    fecha_inicio DATE,
    fecha_fin DATE,
    activa BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX una_temporada_activa
    ON temporadas (activa) WHERE activa = TRUE;

CREATE TABLE sofascore_matchdays (
    id BIGSERIAL PRIMARY KEY,
    temporada_id BIGINT NOT NULL REFERENCES temporadas(id),
    matchday INTEGER NOT NULL,
    fecha_inicio TIMESTAMPTZ,
    fecha_fin TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'scheduled',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (temporada_id, matchday)
);

CREATE TABLE sofascore_teams (
    id BIGINT PRIMARY KEY,
    name TEXT NOT NULL,
    short_name TEXT,
    slug TEXT,
    torneo_id BIGINT,
    categoria_id BIGINT,
    pais_alpha2 TEXT,
    raw JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE sofascore_players (
    id BIGINT PRIMARY KEY,
    name TEXT NOT NULL,
    short_name TEXT,
    position TEXT,
    role TEXT,
    club_id BIGINT REFERENCES sofascore_teams(id),
    club_name TEXT,
    sofascore_market_value BIGINT,
    raw JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE sofascore_match_events (
    id BIGSERIAL PRIMARY KEY,
    evento_id BIGINT NOT NULL UNIQUE,
    temporada_id BIGINT NOT NULL REFERENCES temporadas(id),
    matchday_id BIGINT REFERENCES sofascore_matchdays(id),
    matchday INTEGER NOT NULL,
    fecha TIMESTAMPTZ,
    home_team_id BIGINT REFERENCES sofascore_teams(id),
    away_team_id BIGINT REFERENCES sofascore_teams(id),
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

-- Catálogo utilizado por el juego
CREATE TABLE players (
    id BIGSERIAL PRIMARY KEY,
    sofascore_player_id BIGINT UNIQUE REFERENCES sofascore_players(id),
    name TEXT NOT NULL,
    short_name TEXT,
    position TEXT NOT NULL CHECK (position IN ('POR', 'DEF', 'MED', 'DEL')),
    role TEXT,
    club_id BIGINT REFERENCES sofascore_teams(id),
    club_name TEXT,
    fantasy_market_value BIGINT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE player_mappings (
    id BIGSERIAL PRIMARY KEY,
    fantasy_player_id BIGINT NOT NULL REFERENCES players(id),
    sofascore_player_id BIGINT NOT NULL REFERENCES sofascore_players(id),
    confidence NUMERIC(4,3),
    source TEXT NOT NULL,
    verified_at TIMESTAMPTZ,
    UNIQUE (fantasy_player_id, sofascore_player_id)
);

CREATE TABLE jugador_stats (
    id BIGSERIAL PRIMARY KEY,
    player_id BIGINT NOT NULL REFERENCES players(id),
    match_id BIGINT NOT NULL REFERENCES sofascore_match_events(id),
    temporada_id BIGINT NOT NULL REFERENCES temporadas(id),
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

CREATE TABLE imagenes_jugadores (
    player_id BIGINT PRIMARY KEY REFERENCES players(id),
    image_url TEXT,
    image_path TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE imagenes_equipos (
    team_id BIGINT PRIMARY KEY REFERENCES sofascore_teams(id),
    image_url TEXT,
    image_path TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Usuarios y estado fantasy
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    email TEXT UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    avatar_url TEXT
);

CREATE TABLE leagues (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    owner_id BIGINT NOT NULL REFERENCES users(id),
    temporada_id BIGINT NOT NULL REFERENCES temporadas(id),
    invite_code TEXT NOT NULL UNIQUE,
    season_start_date DATE,
    current_matchday INTEGER NOT NULL DEFAULT 1,
    market_size INTEGER NOT NULL DEFAULT 20,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE user_leagues (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    league_id BIGINT NOT NULL REFERENCES leagues(id),
    team_name TEXT NOT NULL,
    budget BIGINT NOT NULL DEFAULT 50000000,
    last_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, league_id)
);

CREATE TABLE squad_players (
    id BIGSERIAL PRIMARY KEY,
    user_league_id BIGINT NOT NULL REFERENCES user_leagues(id),
    player_id BIGINT NOT NULL REFERENCES players(id),
    contract_weeks INTEGER NOT NULL DEFAULT 10,
    purchase_price BIGINT,
    purchased_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status TEXT NOT NULL DEFAULT 'squad'
);

CREATE TABLE matchday_squad (
    id BIGSERIAL PRIMARY KEY,
    user_league_id BIGINT NOT NULL REFERENCES user_leagues(id),
    matchday INTEGER NOT NULL,
    formation TEXT NOT NULL DEFAULT '4-4-2',
    captain_player_id BIGINT REFERENCES players(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_league_id, matchday)
);

CREATE TABLE matchday_lineup (
    id BIGSERIAL PRIMARY KEY,
    matchday_squad_id BIGINT NOT NULL REFERENCES matchday_squad(id),
    player_id BIGINT NOT NULL REFERENCES players(id),
    position_slot TEXT NOT NULL,
    is_starter BOOLEAN NOT NULL DEFAULT TRUE,
    slot_order INTEGER NOT NULL DEFAULT 0,
    UNIQUE (matchday_squad_id, player_id)
);

CREATE TABLE matchday_results (
    id BIGSERIAL PRIMARY KEY,
    league_id BIGINT NOT NULL REFERENCES leagues(id),
    matchday INTEGER NOT NULL,
    user_league_id BIGINT NOT NULL REFERENCES user_leagues(id),
    points INTEGER NOT NULL DEFAULT 0,
    goals INTEGER NOT NULL DEFAULT 0,
    assists INTEGER NOT NULL DEFAULT 0,
    clean_sheets INTEGER NOT NULL DEFAULT 0,
    mvp_player_id BIGINT REFERENCES players(id),
    finished_at TIMESTAMPTZ,
    UNIQUE (league_id, matchday, user_league_id)
);

CREATE TABLE fantasy_market_value_history (
    id BIGSERIAL PRIMARY KEY,
    player_id BIGINT NOT NULL REFERENCES players(id),
    value BIGINT NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE market_players (
    id BIGSERIAL PRIMARY KEY,
    league_id BIGINT NOT NULL REFERENCES leagues(id),
    player_id BIGINT NOT NULL REFERENCES players(id),
    listed_date DATE NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    UNIQUE (league_id, player_id, listed_date)
);

CREATE TABLE bids (
    id BIGSERIAL PRIMARY KEY,
    market_player_id BIGINT NOT NULL REFERENCES market_players(id),
    user_league_id BIGINT NOT NULL REFERENCES user_leagues(id),
    amount BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_winning BOOLEAN NOT NULL DEFAULT FALSE,
    resolved BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE user_offers (
    id BIGSERIAL PRIMARY KEY,
    from_user_league_id BIGINT NOT NULL REFERENCES user_leagues(id),
    to_user_league_id BIGINT NOT NULL REFERENCES user_leagues(id),
    target_player_id BIGINT NOT NULL REFERENCES players(id),
    offered_cash BIGINT NOT NULL DEFAULT 0,
    offered_player_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    responded_at TIMESTAMPTZ
);

CREATE TABLE transactions (
    id BIGSERIAL PRIMARY KEY,
    user_league_id BIGINT NOT NULL REFERENCES user_leagues(id),
    type TEXT NOT NULL,
    amount BIGINT NOT NULL,
    related_player_id BIGINT REFERENCES players(id),
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE read_reminders (
    user_league_id BIGINT NOT NULL REFERENCES user_leagues(id),
    key TEXT NOT NULL,
    read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_league_id, key)
);

CREATE TABLE password_reset_tokens (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    token_hash TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ
);

CREATE TABLE supertablon_entries (
    id BIGSERIAL PRIMARY KEY,
    league_id BIGINT NOT NULL REFERENCES leagues(id),
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    related_user_league_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    related_player_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    matchday INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    read_by JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX idx_stats_match ON jugador_stats(match_id);
CREATE INDEX idx_stats_player_matchday ON jugador_stats(player_id, temporada_id, matchday);
CREATE INDEX idx_matches_status ON sofascore_match_events(status, stats_sync_status);
CREATE INDEX idx_squad_user_league ON squad_players(user_league_id);
CREATE INDEX idx_market_history_player_date ON fantasy_market_value_history(player_id, recorded_at);

-- No dejar el search_path cambiado para futuras consultas de la sesión.
SET search_path TO public;

-- Pendiente antes de ejecutar: RLS, roles, políticas, triggers de updated_at,
-- tablas opcionales (pujas, ofertas, chat, logros) y revisión de nombres.
