-- Bloque 3 de instalación — usuarios, ligas, plantillas y mercado.

CREATE TABLE IF NOT EXISTS fantasy_final.users (
    id BIGSERIAL PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    email TEXT UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    avatar_url TEXT
);

CREATE TABLE IF NOT EXISTS fantasy_final.leagues (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    owner_id BIGINT NOT NULL REFERENCES fantasy_final.users(id),
    temporada_id BIGINT NOT NULL REFERENCES fantasy_final.temporadas(id),
    invite_code TEXT NOT NULL UNIQUE,
    season_start_date DATE,
    current_matchday INTEGER NOT NULL DEFAULT 1,
    market_size INTEGER NOT NULL DEFAULT 20,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fantasy_final.user_leagues (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES fantasy_final.users(id),
    league_id BIGINT NOT NULL REFERENCES fantasy_final.leagues(id),
    team_name TEXT NOT NULL,
    budget BIGINT NOT NULL DEFAULT 50000000,
    last_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, league_id)
);

CREATE TABLE IF NOT EXISTS fantasy_final.squad_players (
    id BIGSERIAL PRIMARY KEY,
    user_league_id BIGINT NOT NULL REFERENCES fantasy_final.user_leagues(id),
    player_id BIGINT NOT NULL REFERENCES fantasy_final.players(id),
    contract_weeks INTEGER NOT NULL DEFAULT 10,
    purchase_price BIGINT,
    purchased_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status TEXT NOT NULL DEFAULT 'squad'
);

CREATE TABLE IF NOT EXISTS fantasy_final.matchday_squad (
    id BIGSERIAL PRIMARY KEY,
    user_league_id BIGINT NOT NULL REFERENCES fantasy_final.user_leagues(id),
    matchday INTEGER NOT NULL,
    formation TEXT NOT NULL DEFAULT '4-4-2',
    captain_player_id BIGINT REFERENCES fantasy_final.players(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_league_id, matchday)
);

CREATE TABLE IF NOT EXISTS fantasy_final.matchday_lineup (
    id BIGSERIAL PRIMARY KEY,
    matchday_squad_id BIGINT NOT NULL REFERENCES fantasy_final.matchday_squad(id),
    player_id BIGINT NOT NULL REFERENCES fantasy_final.players(id),
    position_slot TEXT NOT NULL,
    is_starter BOOLEAN NOT NULL DEFAULT TRUE,
    slot_order INTEGER NOT NULL DEFAULT 0,
    UNIQUE (matchday_squad_id, player_id)
);

CREATE TABLE IF NOT EXISTS fantasy_final.matchday_results (
    id BIGSERIAL PRIMARY KEY,
    league_id BIGINT NOT NULL REFERENCES fantasy_final.leagues(id),
    matchday INTEGER NOT NULL,
    user_league_id BIGINT NOT NULL REFERENCES fantasy_final.user_leagues(id),
    points INTEGER NOT NULL DEFAULT 0,
    goals INTEGER NOT NULL DEFAULT 0,
    assists INTEGER NOT NULL DEFAULT 0,
    clean_sheets INTEGER NOT NULL DEFAULT 0,
    mvp_player_id BIGINT REFERENCES fantasy_final.players(id),
    finished_at TIMESTAMPTZ,
    UNIQUE (league_id, matchday, user_league_id)
);

CREATE TABLE IF NOT EXISTS fantasy_final.fantasy_market_value_history (
    id BIGSERIAL PRIMARY KEY,
    player_id BIGINT NOT NULL REFERENCES fantasy_final.players(id),
    value BIGINT NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fantasy_final.market_players (
    id BIGSERIAL PRIMARY KEY,
    league_id BIGINT NOT NULL REFERENCES fantasy_final.leagues(id),
    player_id BIGINT NOT NULL REFERENCES fantasy_final.players(id),
    listed_date DATE NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    UNIQUE (league_id, player_id, listed_date)
);

CREATE TABLE IF NOT EXISTS fantasy_final.bids (
    id BIGSERIAL PRIMARY KEY,
    market_player_id BIGINT NOT NULL REFERENCES fantasy_final.market_players(id),
    user_league_id BIGINT NOT NULL REFERENCES fantasy_final.user_leagues(id),
    amount BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_winning BOOLEAN NOT NULL DEFAULT FALSE,
    resolved BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS fantasy_final.user_offers (
    id BIGSERIAL PRIMARY KEY,
    from_user_league_id BIGINT NOT NULL REFERENCES fantasy_final.user_leagues(id),
    to_user_league_id BIGINT NOT NULL REFERENCES fantasy_final.user_leagues(id),
    target_player_id BIGINT NOT NULL REFERENCES fantasy_final.players(id),
    offered_cash BIGINT NOT NULL DEFAULT 0,
    offered_player_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    responded_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS fantasy_final.transactions (
    id BIGSERIAL PRIMARY KEY,
    user_league_id BIGINT NOT NULL REFERENCES fantasy_final.user_leagues(id),
    type TEXT NOT NULL,
    amount BIGINT NOT NULL,
    related_player_id BIGINT REFERENCES fantasy_final.players(id),
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fantasy_final.read_reminders (
    user_league_id BIGINT NOT NULL REFERENCES fantasy_final.user_leagues(id),
    key TEXT NOT NULL,
    read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_league_id, key)
);

CREATE TABLE IF NOT EXISTS fantasy_final.password_reset_tokens (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES fantasy_final.users(id),
    token_hash TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS fantasy_final.supertablon_entries (
    id BIGSERIAL PRIMARY KEY,
    league_id BIGINT NOT NULL REFERENCES fantasy_final.leagues(id),
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    related_user_league_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    related_player_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    matchday INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    read_by JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_market_history_player_date
    ON fantasy_final.fantasy_market_value_history(player_id, recorded_at);
CREATE INDEX IF NOT EXISTS idx_squad_user_league
    ON fantasy_final.squad_players(user_league_id);

SELECT 'juego_usuarios_mercado_creado' AS resultado;
