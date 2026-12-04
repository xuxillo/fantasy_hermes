-- Bloque 1 de instalación — catálogo deportivo del juego final.
-- Ejecutar después de comprobar que la prueba de conexión funcionó.

CREATE SCHEMA IF NOT EXISTS fantasy_final;

CREATE TABLE IF NOT EXISTS fantasy_final.temporadas (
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

CREATE UNIQUE INDEX IF NOT EXISTS una_temporada_activa
    ON fantasy_final.temporadas (activa) WHERE activa = TRUE;

CREATE TABLE IF NOT EXISTS fantasy_final.sofascore_matchdays (
    id BIGSERIAL PRIMARY KEY,
    temporada_id BIGINT NOT NULL REFERENCES fantasy_final.temporadas(id),
    matchday INTEGER NOT NULL,
    fecha_inicio TIMESTAMPTZ,
    fecha_fin TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'scheduled',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (temporada_id, matchday)
);

CREATE TABLE IF NOT EXISTS fantasy_final.sofascore_teams (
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

CREATE TABLE IF NOT EXISTS fantasy_final.sofascore_players (
    id BIGINT PRIMARY KEY,
    name TEXT NOT NULL,
    short_name TEXT,
    position TEXT,
    role TEXT,
    club_id BIGINT REFERENCES fantasy_final.sofascore_teams(id),
    club_name TEXT,
    sofascore_market_value BIGINT,
    raw JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fantasy_final.players (
    id BIGSERIAL PRIMARY KEY,
    sofascore_player_id BIGINT UNIQUE REFERENCES fantasy_final.sofascore_players(id),
    name TEXT NOT NULL,
    short_name TEXT,
    position TEXT NOT NULL CHECK (position IN ('POR', 'DEF', 'MED', 'DEL')),
    role TEXT,
    club_id BIGINT REFERENCES fantasy_final.sofascore_teams(id),
    club_name TEXT,
    fantasy_market_value BIGINT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fantasy_final.player_mappings (
    id BIGSERIAL PRIMARY KEY,
    fantasy_player_id BIGINT NOT NULL REFERENCES fantasy_final.players(id),
    sofascore_player_id BIGINT NOT NULL REFERENCES fantasy_final.sofascore_players(id),
    confidence NUMERIC(4,3),
    source TEXT NOT NULL,
    verified_at TIMESTAMPTZ,
    UNIQUE (fantasy_player_id, sofascore_player_id)
);

SELECT 'catalogo_base_creado' AS resultado;
