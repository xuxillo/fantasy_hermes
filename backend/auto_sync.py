"""
auto_sync.py - Actualizacion automatica de datos de SoFascore -> Supabase.

Caracteristicas:
  - 'live_scoring': despues de cada partido, extrae eventos + stats y
    calcula puntos fantasy en tiempo real.
  - 'weekly_sync': actualiza jugadores, equipos, escudos, fotos (1x/semana).
  - 'schedule_sync': sincroniza el calendario de partidos pendientes.
  - Rate-limit-aware: solo pide datos que NO estan en la BD.

Uso:
  python backend/auto_sync.py --mode live       # solo scoring en vivo
  python backend/auto_sync.py --mode weekly     # solo sincronizacion semanal
  python backend/auto_sync.py --mode all        # todo (default)

Cron PA (cada 15 min durante matchday):
  */15 16-23 * * * cd /home/user/app-fantasy && python backend/auto_sync.py --mode live
Cron semanal (domingo 3am):
  0 3 * * 0 cd /home/user/app-fantasy && python backend/auto_sync.py --mode weekly
"""
from __future__ import annotations

import os
import sys
import json
import time
import datetime
import random
import threading
import requests
from curl_cffi import requests as curl_requests

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fantasy_config import (
    SOFASCORE_API, SOFASCORE_CDN,
    SUPABASE_URL, SUPABASE_KEY,
    TEMPORADA_IDS, GURUTZE_DISABLE_SOFA_UPDATE,
    GURUTZE_DISABLE_NIGHTLY,
)
from configuracion import TORNEO_ID
from scoring_engine import PlayerMatchStats, ScoringParams, calculate_points


# =====================================================================
# CONEXIONES
# =====================================================================

def get_supabase_client():
    """Crea y retorna el cliente de Supabase (HTTP API)."""
    from supabase import create_client
    client = create_client(SUPABASE_URL, SUPABASE_KEY)
    return client.schema(os.environ.get("SUPABASE_DB_SCHEMA", "fantasy_final"))


def _get_internal_season_id(supabase, sofascore_season_id: int):
    """Resuelve el id interno sin guardar el id externo en una FK."""
    response = supabase.table("temporadas") \
        .select("id") \
        .eq("sofascore_season_id", sofascore_season_id) \
        .limit(1) \
        .execute()
    if not response.data:
        print(
            f"  [WARN] No existe temporada interna para SofaScore {sofascore_season_id}; "
            "se omite su calendario hasta cargar el catálogo de temporadas."
        )
        return None
    return response.data[0]["id"]


def _ensure_matchday(supabase, temporada_id: int, matchday: int):
    """Crea o recupera la jornada sin duplicarla."""
    response = supabase.table("sofascore_matchdays") \
        .select("id") \
        .eq("temporada_id", temporada_id) \
        .eq("matchday", matchday) \
        .limit(1) \
        .execute()
    if response.data:
        return response.data[0]["id"]
    response = supabase.table("sofascore_matchdays").insert({
        "temporada_id": temporada_id,
        "matchday": matchday,
        "status": "scheduled",
    }).execute()
    return response.data[0]["id"] if response.data else None


def _resolve_internal_player_ids(supabase, external_ids):
    """Relaciona ids de SofaScore con ids internos de ``players``.

    ``jugador_stats.player_id`` es una FK al catálogo del juego. Nunca se
    debe guardar ahí directamente el id externo de SofaScore.
    """
    ids = [int(value) for value in set(external_ids) if value]
    if not ids:
        return {}
    response = supabase.table("players") \
        .select("id,sofascore_player_id") \
        .in_("sofascore_player_id", ids) \
        .execute()
    return {
        row["sofascore_player_id"]: row["id"]
        for row in (response.data or [])
        if row.get("sofascore_player_id") is not None
    }


def _apply_match_context(stats, match):
    """Añade goles encajados y portería a cero con el resultado del partido."""
    home_goals = int(match.get("home_goals") or 0)
    away_goals = int(match.get("away_goals") or 0)
    for ps in stats.values():
        ps["goals_conceded"] = away_goals if ps.get("team_side") == "home" else home_goals
        ps["clean_sheet"] = (
            ps.get("minutes_played", 0) >= 60
            and _resolve_position(ps) in {"POR", "DEF"}
            and ps["goals_conceded"] == 0
        )
    return stats


def get_sofascore_session():
    """Obtiene una session de SoFascore (API oficial o CDN fallback)."""
    if os.environ.get("SOFA_API_KEY"):
        return _sofa_api_session()
    return _sofa_cdn_session()


def _sofa_api_session():
    """Session para la API oficial de SoFascore."""
    api_key = os.environ.get("SOFA_API_KEY", "")
    headers = {
        "accept": "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    }
    if api_key:
        headers["x-sofascore-api-key"] = api_key
    return {"base": SOFASCORE_API, "headers": headers, "type": "api"}


def _sofa_cdn_session():
    """Session para extraer datos del CDN de SoFascore (fallback)."""
    client = curl_requests.Session(impersonate="chrome")
    client.headers.update({
        "Accept": "application/json, text/plain, */*",
        "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
        "Referer": "https://www.sofascore.com/",
        "Origin": "https://www.sofascore.com",
        "X-Requested-With": "XMLHttpRequest",
    })
    return {
        "base": SOFASCORE_CDN,
        "headers": {
            "accept": "application/json",
            "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Origin": "https://www.sofascore.com",
            "Referer": "https://www.sofascore.com/",
            "X-Requested-With": "XMLHttpRequest",
        },
        "type": "cdn",
        "client": client,
        "last_request": 0.0,
        "request_lock": threading.Lock(),
    }


def rate_limited_get(session, url, retries=3, delay=1.0):
    """Fetch con reintentos y rate limiting."""
    for attempt in range(retries):
        try:
            if session.get("type") == "cdn":
                # Replica el extractor antiguo: una sesión persistente y un
                # intervalo mínimo para no disparar el bloqueo anti-bot.
                with session["request_lock"]:
                    elapsed = time.monotonic() - session["last_request"]
                    wait = max(0.0, 4.0 - elapsed)
                    if wait:
                        time.sleep(wait)
                    session["last_request"] = time.monotonic()
                resp = session["client"].get(url, timeout=60)
            else:
                resp = requests.get(url, headers=session["headers"], timeout=30)
            if resp.status_code == 200:
                if session.get("type") == "cdn":
                    time.sleep(8.0 + random.uniform(0, 3.0))
                return resp.json()
            elif resp.status_code == 429:
                time.sleep(max(30.0, delay * (attempt + 1)))
            elif resp.status_code == 403:
                print(f"  [WARN] 403 (posible IP block): {url}")
                return None
            else:
                print(f"  [WARN] {resp.status_code} {url}")
                return None
        except Exception as e:
            print(f"  [ERROR] {e}")
            time.sleep(delay)
    return None


# =====================================================================
# CALCULO DE PUNTOS FANTASY
# =====================================================================

def _resolve_position(stats: dict) -> str:
    """Mapea la posicion del jugador a POR/DEF/MED/DEL."""
    pos = (stats.get("position") or "").upper()
    if pos in {"G", "GK", "POR"} or "GOALKEEPER" in pos or "GOLEIRO" in pos:
        return "POR"
    elif pos in {"D", "DF", "DEF"} or "DEF" in pos or "DEFENSOR" in pos:
        return "DEF"
    elif pos in {"M", "MID", "MED"} or "MID" in pos or "MED" in pos or "CENTROCAMPISTA" in pos or "MEDIO" in pos:
        return "MED"
    elif pos in {"F", "FW", "FWD", "DEL"} or "FWD" in pos or "DEL" in pos or "ATTACK" in pos or "DELANTERO" in pos:
        return "DEL"
    elif "WING" in pos or "EXTREMO" in pos:
        return "MED"
    return "MED"


def calculate_fantasy_points(stats: dict, position: str) -> dict:
    """Calcula puntos usando el motor único del proyecto.

    Se mantiene este nombre porque hay llamadas antiguas en el sincronizador,
    pero ya no contiene una segunda implementación de las reglas.
    """
    def number(key: str, default=0):
        value = stats.get(key, default)
        try:
            return int(value or 0)
        except (TypeError, ValueError):
            return default

    normalized = PlayerMatchStats(
        player_id=number("player_id"),
        position=position,
        role=stats.get("role") or stats.get("position"),
        minutes=number("minutes_played"),
        goals=number("goals"),
        assists=number("assists"),
        shots_on_target=number("shots_on_target"),
        key_passes=number("key_passes"),
        dribbles_completed=number("dribbles_completed"),
        aerials_won=number("aerials_won"),
        interceptions=number("interceptions"),
        clearances=number("clearances"),
        tackles_won=number("tackles_won"),
        fouls_committed=number("fouls_committed"),
        fouls_suffered=number("fouls_suffered"),
        yellow_cards=number("yellow_cards"),
        red_cards=number("red_cards"),
        second_yellow=bool(stats.get("second_yellow", False)),
        penalties_scored=number("penalties_scored"),
        penalties_missed=number("penalties_missed"),
        penalties_conceded=number("penalties_conceded"),
        penalties_saved=number("penalties_saved"),
        clean_sheet=bool(stats.get("clean_sheet", False)),
        own_goals=number("own_goals"),
        goals_conceded=number("goals_conceded"),
        saves=number("saves"),
        ball_recovery=number("ball_recovery"),
        blocked_scoring_attempt=number("blocked_scoring_attempt"),
        rating=float(stats.get("rating") or 0),
    )
    points = calculate_points(normalized, ScoringParams.default())
    return {"total_points": points, "breakdown": "calculado por scoring_engine"}


# =====================================================================
# FETCH DE DATOS DESDE SOFASCORE
# =====================================================================

def fetch_player_stats_for_match(supabase, session, match_id):
    """Extrae estadísticas de jugadores desde las alineaciones del partido.

    El extractor histórico verificado del proyecto usa `/event/{id}/lineups`.
    La respuesta no tiene un bloque `statistics` global: las estadísticas van
    dentro de cada jugador, en `player.statistics`.
    """
    url = f"{session['base']}/event/{match_id}/lineups"
    data = rate_limited_get(session, url)
    if not data:
        return {}

    player_stats = {}

    for side in ("home", "away"):
        team_stats = data.get(side, {}) if isinstance(data, dict) else {}
        for player in team_stats.get("players", []) or []:
            pid = _get_player_id(player)
            if not pid:
                continue
            player_stats[pid] = _extract_player_stats(player, side, match_id)
    return player_stats


def _get_player_id(player):
    """Extrae el player_id del formato SoFascore."""
    p = player.get("player")
    if isinstance(p, dict):
        return p.get("id")
    return player.get("playerId")


def _extract_player_stats(player, side, match_id):
    """Extrae stats planas de un jugador."""
    statistics = player.get("statistics") or {}

    def s(key, default=0):
        v = statistics.get(key, default)
        return v if v is not None else default

    def s_any(*keys, default=0):
        for key in keys:
            if statistics.get(key) is not None:
                return statistics[key]
        return default

    return {
        "player_id": _get_player_id(player),
        "match_id": match_id,
        "team_side": side,
        "rating": s("rating"),
        "goals": s("goals"),
        "assists": s_any("goalAssist", "assists"),
        "yellow_cards": s_any("yellowCards", "yellowCard"),
        "red_cards": s_any("redCards", "redCard"),
        "minutes_played": s("minutesPlayed"),
        "substituted": s("substituted"),
        "position": player.get("position") or statistics.get("position", ""),
        "shots_on_target": s_any("onTargetScoringAttempt", "shotsOnTarget"),
        "key_passes": s_any("keyPass", "keyPasses"),
        "tackles_won": s_any("wonTackle", "tacklesWon"),
        "interceptions": s("interceptionWon"),
        "clearances": s("totalClearance"),
        "saves": s("saves"),
        "aerials_won": s_any("aerialWon", "aerialsWon"),
        "dribbles_completed": s_any("dribbleWon", "dribblesCompleted"),
        "ball_recovery": s("ballRecovery"),
        "penalties_saved": s("penaltiesSaved"),
        "own_goals": s("ownGoals"),
        "fouls_committed": s_any("fouls", "foulsCommitted"),
        "fouls_suffered": s_any("wasFouled", "foulsSuffered"),
        "blocked_scoring_attempt": s("blockedScoringAttempt"),
        "stats_json": statistics,
        "role": player.get("position"),
    }


def _build_stats_record(ps, position, fantasy, now, temporada_id=None, matchday=None):
    """Construye el dict para insertar en jugador_stats."""
    return {
        "player_id": ps.get("player_id"),
        "match_id": ps.get("match_id"),
        "temporada_id": temporada_id,
        "matchday": matchday,
        "rating": ps.get("rating"),
        "goals": ps.get("goals", 0),
        "assists": ps.get("assists", 0),
        "minutes_played": ps.get("minutes_played", 0),
        "yellow_cards": ps.get("yellow_cards", 0),
        "red_cards": ps.get("red_cards", 0),
        "shots_on_target": ps.get("shots_on_target", 0),
        "key_passes": ps.get("key_passes", 0),
        "tackles_won": ps.get("tackles_won", 0),
        "interceptions": ps.get("interceptions", 0),
        "clearances": ps.get("clearances", 0),
        "saves": ps.get("saves", 0),
        "aerials_won": ps.get("aerials_won", 0),
        "dribbles_completed": ps.get("dribbles_completed", 0),
        "ball_recovery": ps.get("ball_recovery", 0),
        "penalties_saved": ps.get("penalties_saved", 0),
        "own_goals": ps.get("own_goals", 0),
        "fouls_committed": ps.get("fouls_committed", 0),
        "fouls_suffered": ps.get("fouls_suffered", 0),
        "blocked_scoring_attempt": ps.get("blocked_scoring_attempt", 0),
        "stats_json": ps.get("stats_json") or {},
        "fantasy_points": fantasy["total_points"],
        "position_at_match": position,
        "role_at_match": ps.get("role") or ps.get("position"),
        "updated_at": now.isoformat(),
    }


# =====================================================================
# MODO: LIVE SCORING
# =====================================================================

def live_scoring_sync(supabase, session):
    """
    MODO LIVE: sincroniza resultados + puntuaciones de partidos recentes.
    Busca partidos 'finished' de las ultimas 24h y extrae stats si faltan.
    """
    if GURUTZE_DISABLE_SOFA_UPDATE:
        print("[INFO] SofaUpdate deshabilitado")
        return 0

    now = datetime.datetime.now(datetime.UTC) if hasattr(datetime, 'UTC') else datetime.datetime.utcnow()
    since = (now - datetime.timedelta(hours=24)).strftime("%Y-%m-%dT%H:%M:%SZ")

    resp = supabase.table("sofascore_match_events") \
        .select("id, evento_id, temporada_id, matchday, status, home_goals, away_goals") \
        .in_("status", ["FINISHED", "Finished", "finalizado", "Final"]) \
        .gte("fecha", since) \
        .execute()

    if not resp.data:
        print("[INFO] No hay partidos terminados desde las ultimas 24h")
        return 0

    updated = 0
    for match in resp.data:
        event_id = match["evento_id"]
        match_id = match["id"]

        existing = supabase.table("jugador_stats") \
            .select("player_id", count="exact") \
            .eq("match_id", match_id) \
            .execute()
        if existing.count and existing.count > 0:
            print(f"  [SKIP] match {match_id}: stats existen ({existing.count} jugadores)")
            continue

        print(f"  [SYNC] match {match_id}: extrayendo stats...")
        stats = fetch_player_stats_for_match(supabase, session, event_id)
        if not stats:
            continue
        _apply_match_context(stats, match)
        player_map = _resolve_internal_player_ids(supabase, stats.keys())

        for player_id, ps in stats.items():
            internal_player_id = player_map.get(player_id)
            if internal_player_id is None:
                print(f"    [WARN] player {player_id}: no existe en players; se omite")
                continue
            ps["match_id"] = match_id
            ps["player_id"] = internal_player_id
            position = _resolve_position(ps)
            fantasy = calculate_fantasy_points(ps, position)
            record = _build_stats_record(
                ps, position, fantasy, now,
                temporada_id=match.get("temporada_id"),
                matchday=match.get("matchday"),
            )
            try:
                supabase.table("jugador_stats").upsert(
                    record, on_conflict="player_id,match_id"
                ).execute()
                updated += 1
                time.sleep(0.05)
            except Exception as e:
                print(f"    [ERROR] player {player_id}: {e}")

    print(f"  [OK] {updated} jugadores actualizados con puntos fantasy")
    return updated


# =====================================================================
# MODO: SCHEDULE SYNC
# =====================================================================

def schedule_sync(supabase, session):
    """Sincroniza el calendario de partidos pendientes."""
    print("  [SCHEDULE] Sincronizando calendario de partidos...")

    for temporada_id in TEMPORADA_IDS:
        internal_season_id = _get_internal_season_id(supabase, temporada_id)
        if internal_season_id is None:
            continue
        for ronda in range(1, 39):
            url = f"{session['base']}/sport/football/standings-round/{temporada_id}/round/{ronda}"
            data = rate_limited_get(session, url)
            if not data:
                continue

            matches = data.get("matches", data.get("events", []))
            if not matches:
                continue

            matchday_id = _ensure_matchday(supabase, internal_season_id, ronda)

            for match in matches:
                match_id = match.get("id") or match.get("evento_id")
                if not match_id:
                    continue

                existing = supabase.table("sofascore_match_events") \
                    .select("evento_id") \
                    .eq("evento_id", match_id) \
                    .execute()
                if existing.data:
                    continue  # Skip if already synced

                home = match.get("home", {})
                away = match.get("away", {})
                match_data = {
                    "evento_id": match_id,
                    "temporada_id": internal_season_id,
                    "matchday_id": matchday_id,
                    "matchday": ronda,
                    "fecha": match.get("fecha") or match.get("date", {}).get("date", ""),
                    "home_team_id": home.get("id") if isinstance(home, dict) else None,
                    "away_team_id": away.get("id") if isinstance(away, dict) else None,
                    "home_goals": home.get("score", {}).get("current", 0) if isinstance(home, dict) else 0,
                    "away_goals": away.get("score", {}).get("current", 0) if isinstance(away, dict) else 0,
                    "status": match.get("status", match.get("state", {}).get("description", "SCHEDULED")),
                    "updated_at": (datetime.datetime.now(datetime.UTC) if hasattr(datetime, 'UTC') else datetime.datetime.utcnow()).isoformat(),
                }
                try:
                    supabase.table("sofascore_match_events").upsert(
                        match_data, on_conflict="evento_id"
                    ).execute()
                    time.sleep(0.1)
                except Exception as e:
                    print(f"    [ERROR] match {match_id}: {e}")

    print("  [OK] Schedule sync completado")


# =====================================================================
# MODO: WEEKLY SYNC
# =====================================================================

def weekly_sync(supabase, session):
    """Actualiza jugadores, equipos, escudos, fotos (1x/semana)."""
    print("  [WEEKLY] Sincronizando jugadores y equipos...")
    now = datetime.datetime.now(datetime.UTC) if hasattr(datetime, 'UTC') else datetime.datetime.utcnow()

    for temporada_id in TEMPORADA_IDS:
        # Endpoint validado por los extractores antiguos del proyecto.
        url = f"{session['base']}/unique-tournament/{TORNEO_ID}/season/{temporada_id}/standings/total"
        data = rate_limited_get(session, url)
        if not data:
            continue

        teams = []
        for block in data.get("standings", []) or []:
            for row in (block.get("rows", []) if isinstance(block, dict) else []):
                team = row.get("team") if isinstance(row, dict) else None
                if isinstance(team, dict):
                    teams.append(team)
        team_ids = []

        for team in teams:
            team_id = team.get("id") or team.get("id")
            if not team_id:
                continue
            team_ids.append(team_id)
            team_data = {
                "id": team_id,
                "name": team.get("name", ""),
                "short_name": team.get("shortName", "") or team.get("name", "").split()[-1],
                "slug": team.get("slug", ""),
                "updated_at": now.isoformat(),
            }
            try:
                supabase.table("sofascore_teams").upsert(
                    team_data, on_conflict="id"
                ).execute()
            except Exception as e:
                print(f"    [ERROR] team {team_id}: {e}")
            time.sleep(0.1)

        # Sync jugadores por equipo (limitado a N equipos para rate limit)
        teams_by_id = {team.get("id"): team for team in teams}
        for team_id in team_ids[:10]:
            players_url = f"{session['base']}/sport/football/team/{team_id}/players"
            team_data = rate_limited_get(session, players_url)
            if not team_data:
                continue

            players = team_data.get("players", [])
            for player in players:
                pid = player.get("id")
                if not pid:
                    continue

                existing = supabase.table("sofascore_players") \
                    .select("id") \
                    .eq("id", pid) \
                    .execute()
                if existing.data:
                    continue

                player_data = {
                    "id": pid,
                    "name": player.get("name", ""),
                    "short_name": player.get("shortName", ""),
                    "club_id": team_id,
                    "club_name": team.get("name", ""),
                    "position": player.get("position", ""),
                    "age": player.get("age"),
                    "nationality": player.get("nationality", {}).get("name", ""),
                    "updated_at": now.isoformat(),
                }
                try:
                    supabase.table("sofascore_players").upsert(
                        player_data, on_conflict="id"
                    ).execute()
                    supabase.table("players").upsert({
                        "sofascore_player_id": pid,
                        "name": player.get("name", ""),
                        "short_name": player.get("shortName", ""),
                        "position": _resolve_position({"position": player.get("position", "")}),
                        "club_id": team_id,
                        "club_name": (teams_by_id.get(team_id) or {}).get("name", ""),
                        "is_active": True,
                        "updated_at": now.isoformat(),
                    }, on_conflict="sofascore_player_id").execute()
                except Exception as e:
                    print(f"    [ERROR] player {pid}: {e}")
                time.sleep(0.1)

        sync_images(supabase, session, team_ids[:5])

    print("  [OK] Weekly sync completado")


def sync_images(supabase, session, team_ids):
    """Descarga fotos de jugadores y escudos de equipos."""
    for team_id in team_ids:
        # Escudo del equipo
        team_resp = supabase.table("imagenes_equipos") \
            .select("team_id") \
            .eq("team_id", team_id) \
            .execute()
        if not team_resp.data:
            logo_url = f"https://api.sofascore.com/api/v1/team/{team_id}/logo"
            try:
                resp = requests.get(logo_url, headers=session["headers"], timeout=15)
                if resp.status_code == 200:
                    supabase.table("imagenes_equipos").upsert({
                        "team_id": team_id,
                        "image_url": logo_url,
                        "image_path": f"teams/{team_id}.png",
                    }, on_conflict="team_id").execute()
            except Exception as e:
                print(f"    [ERROR] team logo {team_id}: {e}")

        # Fotos de jugadores
        players_resp = supabase.table("sofascore_players") \
            .select("id") \
            .eq("club_id", team_id) \
            .execute()
        player_map = _resolve_internal_player_ids(
            supabase, [row["id"] for row in (players_resp.data or [])]
        )
        for p in players_resp.data:
            sofascore_player_id = p["id"]
            pid = player_map.get(sofascore_player_id)
            if pid is None:
                continue
            img_resp = supabase.table("imagenes_jugadores") \
                .select("player_id") \
                .eq("player_id", pid) \
                .execute()
            if img_resp.data:
                continue
            photo_url = f"https://api.sofascore.com/api/v1/player/{sofascore_player_id}/photo"
            try:
                resp = requests.get(photo_url, headers=session["headers"], timeout=15)
                if resp.status_code == 200:
                    supabase.table("imagenes_jugadores").upsert({
                        "player_id": pid,
                        "image_url": photo_url,
                        "image_path": f"players/{pid}.png",
                    }, on_conflict="player_id").execute()
            except Exception as e:
                print(f"    [ERROR] player photo {pid}: {e}")
            time.sleep(0.05)


def nightly_full_sync(supabase, session):
    """NIGHTLY: verifica stats faltantes, limpieza de datos."""
    if GURUTZE_DISABLE_NIGHTLY:
        print("[INFO] Nightly sync deshabilitado")
        return
    print("  [NIGHTLY] Sincronizacion nocturna...")
    now = datetime.datetime.now(datetime.UTC) if hasattr(datetime, 'UTC') else datetime.datetime.utcnow()
    since = (now - datetime.timedelta(hours=48)).strftime("%Y-%m-%dT%H:%M:%SZ")

    resp = supabase.table("sofascore_match_events") \
        .select("id, evento_id, temporada_id, matchday, status, home_goals, away_goals") \
        .in_("status", ["FINISHED", "Finished"]) \
        .gte("fecha", since) \
        .execute()

    if resp.data:
        for match in resp.data:
            event_id = match["evento_id"]
            match_id = match["id"]
            stats_resp = supabase.table("jugador_stats") \
                .select("player_id", count="exact") \
                .eq("match_id", match_id) \
                .execute()
            if stats_resp.count == 0:
                print(f"  [RETRY] match {match_id}: reintentando stats")
                stats = fetch_player_stats_for_match(supabase, session, event_id)
                _apply_match_context(stats, match)
                player_map = _resolve_internal_player_ids(supabase, stats.keys())
                for pid, ps in stats.items():
                    internal_player_id = player_map.get(pid)
                    if internal_player_id is None:
                        print(f"    [WARN] player {pid}: no existe en players; se omite")
                        continue
                    ps["match_id"] = match_id
                    ps["player_id"] = internal_player_id
                    pos = _resolve_position(ps)
                    fantasy = calculate_fantasy_points(ps, pos)
                    rec = _build_stats_record(
                        ps, pos, fantasy, now,
                        temporada_id=match.get("temporada_id"),
                        matchday=match.get("matchday"),
                    )
                    try:
                        supabase.table("jugador_stats").upsert(
                            rec, on_conflict="player_id,match_id"
                        ).execute()
                    except Exception as e:
                        print(f"    [ERROR] player {pid}: {e}")
    print("  [OK] Nightly full sync completado")


# =====================================================================
# MAIN
# =====================================================================

def main():
    import argparse

    parser = argparse.ArgumentParser(description="Auto-sync de SoFascore -> Supabase")
    parser.add_argument("--mode", choices=["live", "weekly", "schedule", "nightly", "all"],
                        default="all", help="Modo de sincronizacion")
    args = parser.parse_args()

    print("=" * 60)
    print(f"AUTO-SYNC - Modo: {args.mode.upper()}")
    now_utc = datetime.datetime.now(datetime.UTC) if hasattr(datetime, 'UTC') else datetime.datetime.utcnow()
    print(f"Timestamp: {now_utc.isoformat()}")
    print("=" * 60)

    print("\n[1] Conectando a Supabase...")
    try:
        supabase = get_supabase_client()
        print(f"  [OK] Conectado a {SUPABASE_URL[:50]}...")
    except Exception as e:
        print(f"  [ERROR] No se pudo conectar a Supabase: {e}")
        sys.exit(1)

    print("\n[2] Inicializando cliente de SoFascore...")
    session = get_sofascore_session()
    if session:
        print(f"  [OK] Cliente SoFascore listo (tipo: {session['type']})")
    else:
        print("  [WARN] Sin cliente SoFascore")

    if args.mode in ("live", "all"):
        print("\n[3] Modo: Live Scoring")
        if session:
            live_scoring_sync(supabase, session)
        else:
            print("  [SKIP] Sin session de SoFascore")

    if args.mode in ("schedule", "all"):
        print("\n[4] Modo: Schedule Sync")
        if session:
            schedule_sync(supabase, session)
        else:
            print("  [SKIP] Sin session de SoFascore")

    if args.mode in ("weekly", "all"):
        print("\n[5] Modo: Weekly Sync")
        if session:
            weekly_sync(supabase, session)
        else:
            print("  [SKIP] Sin session de SoFascore")

    if args.mode in ("nightly", "all"):
        print("\n[6] Modo: Nightly Full Sync")
        if session:
            nightly_full_sync(supabase, session)
        else:
            print("  [SKIP] Sin session de SoFascore")

    print("\n" + "=" * 60)
    print("[DONE] Auto-sync completado")
    print("=" * 60)


if __name__ == "__main__":
    main()
