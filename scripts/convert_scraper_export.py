#!/usr/bin/env python3
"""
Convertidor de exportaciones del scraper SofaScore a formato JSON de Gurutze Fantasy.

Lee los archivos JSONL exportados por `ssc export --schema raw` y genera:
- data/sofascore/teams.json
- data/sofascore/players.json
- data/sofascore/fixtures.json
- data/sofascore/match_stats/*.json (estadísticas por partido)
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any, Dict, List, Set

EXPORT_DIR = Path("data/sofascore")
OUTPUT_DIR = Path("data/sofascore")


def load_jsonl(filepath: Path) -> List[Dict[str, Any]]:
    """Carga un archivo JSONL línea por línea."""
    if not filepath.exists():
        return []
    data = []
    with filepath.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                data.append(json.loads(line))
    return data


def save_json(data: Any, filepath: Path) -> bool:
    """Guarda JSON solo si el contenido cambió."""
    filepath.parent.mkdir(parents=True, exist_ok=True)
    new_content = json.dumps(data, ensure_ascii=False, indent=2, sort_keys=True)

    if filepath.exists():
        old_content = filepath.read_text(encoding="utf-8")
        if old_content == new_content:
            print(f"[SKIP] Sin cambios: {filepath}")
            return False

    filepath.write_text(new_content, encoding="utf-8")
    print(f"[OK] Guardado: {filepath}")
    return True


def convert_events_to_fixtures(events: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Convierte eventos del scraper (dataset events) a formato fixtures."""
    fixtures = []
    for e in events:
        home = e.get("participants", {}).get("home", {})
        away = e.get("participants", {}).get("away", {})
        score = e.get("score", {})
        status = e.get("status", {})

        fixtures.append({
            "evento_id": e.get("id"),
            "temporada_id": e.get("season_id"),
            "matchday": e.get("round", {}).get("number"),
            "fecha": e.get("start_utc"),
            "home_team_id": home.get("id"),
            "away_team_id": away.get("id"),
            "home_goals": score.get("home", 0),
            "away_goals": score.get("away", 0),
            "status": status.get("description", status.get("type", "SCHEDULED")),
        })
    return fixtures


def extract_teams_from_events(events: List[Dict[str, Any]]) -> Dict[int, Dict[str, Any]]:
    """Extrae equipos únicos de los eventos."""
    teams = {}
    for e in events:
        for side in ("home", "away"):
            team = e.get("participants", {}).get(side, {})
            tid = team.get("id")
            if tid and tid not in teams:
                teams[tid] = {
                    "id": tid,
                    "name": team.get("name", ""),
                    "short_name": team.get("name", "").split()[-1] if team.get("name") else "",
                    "slug": team.get("name", "").lower().replace(" ", "-") if team.get("name") else "",
                }
    return teams


def extract_players_from_lineups(raw_slices: List[Dict[str, Any]]) -> Dict[int, Dict[str, Any]]:
    """Extrae jugadores únicos de los slices de lineups (schema raw)."""
    players = {}

    for slice_data in raw_slices:
        if slice_data.get("key") != "lineups":
            continue

        payload = slice_data.get("payload")
        if not payload:
            continue

        for side in ("home", "away"):
            side_data = payload.get(side, {})
            for player_entry in side_data.get("players", []):
                player = player_entry.get("player", {})
                pid = player.get("id")
                if not pid:
                    continue

                if pid not in players:
                    players[pid] = {
                        "id": pid,
                        "name": player.get("name", ""),
                        "short_name": player.get("shortName", ""),
                        "position": player.get("position", ""),
                        "jersey_number": player_entry.get("jerseyNumber", ""),
                        "age": None,  # Se puede calcular de dateOfBirthTimestamp
                        "nationality": player.get("country", {}).get("name", "") if isinstance(player.get("country"), dict) else "",
                        "club_id": player_entry.get("teamId"),
                        "photo_url": f"https://api.sofascore.com/api/v1/player/{pid}/photo",
                        "sofascore_id": player.get("sofascoreId", ""),
                        "market_value": player.get("proposedMarketValueRaw", {}).get("value") if isinstance(player.get("proposedMarketValueRaw"), dict) else None,
                    }

    return players


def extract_match_stats_from_lineups(raw_slices: List[Dict[str, Any]]) -> Dict[int, Dict[str, Any]]:
    """Extrae estadísticas de jugadores por partido de los lineups."""
    match_stats = {}

    for slice_data in raw_slices:
        if slice_data.get("key") != "lineups":
            continue

        event_id = slice_data.get("event_id") or slice_data.get("owner_id")
        if not event_id:
            continue

        payload = slice_data.get("payload")
        if not payload:
            continue

        players_stats = {}
        for side in ("home", "away"):
            side_data = payload.get(side, {})
            for player_entry in side_data.get("players", []):
                player = player_entry.get("player", {})
                pid = player.get("id")
                if not pid:
                    continue

                stats = player_entry.get("statistics", {})

                def s(key, default=0):
                    v = stats.get(key, default)
                    return v if v is not None else default

                def s_any(*keys, default=0):
                    for k in keys:
                        if stats.get(k) is not None:
                            return stats[k]
                    return default

                players_stats[pid] = {
                    "player_id": pid,
                    "match_id": event_id,
                    "team_side": side,
                    "rating": stats.get("rating"),
                    "goals": s("goals"),
                    "assists": s_any("goalAssist", "assists"),
                    "yellow_cards": s_any("yellowCards", "yellowCard"),
                    "red_cards": s_any("redCards", "redCard"),
                    "minutes_played": s("minutesPlayed"),
                    "position": player.get("position", ""),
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
                    "raw_stats": stats,
                }

        if players_stats:
            match_stats[event_id] = players_stats

    return match_stats


def main() -> int:
    print("=" * 60)
    print("CONVERTIDOR SCRAPER -> GURUTZE FANTASY")
    print("=" * 60)

    # Archivos de entrada (exportados por ssc export --schema raw)
    events_file = EXPORT_DIR / "matches.jsonl"
    raw_slices_file = EXPORT_DIR / "raw_slices.jsonl"

    if not events_file.exists():
        print(f"[ERROR] No existe {events_file}")
        print("Ejecuta: ssc export --dataset events --tournament 8 --season 97268 --format jsonl --out data/sofascore/matches.jsonl")
        return 1

    if not raw_slices_file.exists():
        print(f"[ERROR] No existe {raw_slices_file}")
        print("Ejecuta: ssc export --dataset slices --tournament 8 --season 97268 --format jsonl --schema raw --out data/sofascore/raw_slices.jsonl")
        return 1

    print(f"[INFO] Leyendo {events_file}...")
    events = load_jsonl(events_file)
    print(f"[INFO] Eventos cargados: {len(events)}")

    # Filtrar solo temporada 97268 (LaLiga 26/27)
    events = [e for e in events if e.get("season_id") == 97268]
    print(f"[INFO] Partidos LaLiga 26/27: {len(events)}")

    print(f"[INFO] Leyendo {raw_slices_file}...")
    raw_slices = load_jsonl(raw_slices_file)
    print(f"[INFO] Slices crudos cargados: {len(raw_slices)}")

    changed = False

    # 1. Generar fixtures.json
    print("\n[INFO] Generando fixtures.json...")
    fixtures = convert_events_to_fixtures(events)
    changed |= save_json({"matches": fixtures, "count": len(fixtures)}, OUTPUT_DIR / "fixtures.json")

    # 2. Generar teams.json
    print("\n[INFO] Generando teams.json...")
    teams = extract_teams_from_events(events)
    changed |= save_json({"teams": list(teams.values()), "count": len(teams)}, OUTPUT_DIR / "teams.json")

    # 3. Generar players.json desde lineups
    print("\n[INFO] Generando players.json desde lineups...")
    players = extract_players_from_lineups(raw_slices)
    changed |= save_json({"players": list(players.values()), "count": len(players)}, OUTPUT_DIR / "players.json")

    # 4. Generar estadísticas por partido
    print("\n[INFO] Generando match_stats...")
    match_stats = extract_match_stats_from_lineups(raw_slices)
    stats_dir = OUTPUT_DIR / "match_stats"
    stats_dir.mkdir(parents=True, exist_ok=True)

    for event_id, stats in match_stats.items():
        changed |= save_json({"match_id": event_id, "player_stats": stats}, stats_dir / f"match_{event_id}_stats.json")

    print(f"[OK] Estadísticas generadas para {len(match_stats)} partidos")

    print("\n" + "=" * 60)
    print("CONVERSIÓN COMPLETADA")
    print(f"Archivos generados en: {OUTPUT_DIR.absolute()}")
    if changed:
        print("⚠️  HAY CAMBIOS - Los archivos se actualizaron")
    else:
        print("ℹ️  Sin cambios en los archivos")
    print("=" * 60)

    return 0


if __name__ == "__main__":
    sys.exit(main())