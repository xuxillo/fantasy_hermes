#!/usr/bin/env python3
"""
Sincroniza JSONs de data/sofascore/ → Supabase.

Lee:
- data/sofascore/teams.json → sofascore_teams
- data/sofascore/players.json → sofascore_players
- data/sofascore/fixtures.json → sofascore_match_events
- data/sofascore/match_stats/*.json → sofascore_match_events (stats)
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path
from typing import Any

from supabase import create_client

DATA_DIR = Path("data/sofascore")

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    print("❌ Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en env")
    sys.exit(1)

supabase = create_client(SUPABASE_URL, SUPABASE_KEY).schema("fantasy_final")


def upsert(table: str, rows: list[dict], on_conflict: str) -> int:
    """Hace upsert en lote y devuelve filas afectadas."""
    if not rows:
        return 0
    try:
        result = supabase.table(table).upsert(rows, on_conflict=on_conflict).execute()
        return len(result.data) if result.data else 0
    except Exception as e:
        print(f"❌ Error upsert {table}: {e}")
        return 0


def sync_teams() -> int:
    """Teams → sofascore_teams."""
    file = DATA_DIR / "teams.json"
    if not file.exists():
        print("⚠️ teams.json no existe")
        return 0
    data = json.loads(file.read_text(encoding="utf-8"))
    teams = data.get("teams", [])
    rows = [{
        "id": t["id"],
        "name": t["name"],
        "short_name": t.get("short_name", ""),
        "slug": t.get("slug", ""),
    } for t in teams]
    count = upsert("sofascore_teams", rows, on_conflict="id")
    print(f"✅ sofascore_teams: {count} filas")
    return count


def sync_players() -> int:
    """Players → sofascore_players."""
    file = DATA_DIR / "players.json"
    if not file.exists():
        print("⚠️ players.json no existe")
        return 0
    data = json.loads(file.read_text(encoding="utf-8"))
    players = data.get("players", [])
    rows = [{
        "id": p["id"],
        "name": p["name"],
        "short_name": p.get("short_name", ""),
        "position": p.get("position", ""),
        "age": p.get("age"),
        "nationality": p.get("nationality", ""),
        "club_id": p.get("club_id"),
        "club_name": p.get("club_name", ""),
        "photo_url": p.get("photo_url", ""),
        "sofascore_id": p.get("sofascore_id", ""),
        "market_value": p.get("market_value"),
    } for p in players]
    count = upsert("sofascore_players", rows, on_conflict="id")
    print(f"✅ sofascore_players: {count} filas")
    return count


def sync_fixtures() -> int:
    """Fixtures → sofascore_match_events."""
    file = DATA_DIR / "fixtures.json"
    if not file.exists():
        print("⚠️ fixtures.json no existe")
        return 0
    data = json.loads(file.read_text(encoding="utf-8"))
    matches = data.get("matches", [])
    rows = [{
        "evento_id": m["evento_id"],
        "temporada_id": m["temporada_id"],
        "matchday": m.get("matchday"),
        "fecha": m.get("fecha"),
        "home_team_id": m.get("home_team_id"),
        "away_team_id": m.get("away_team_id"),
        "home_goals": m.get("home_goals", 0),
        "away_goals": m.get("away_goals", 0),
        "status": m.get("status", "SCHEDULED"),
        "stats_sync_status": "pending",
    } for m in matches]
    count = upsert("sofascore_match_events", rows, on_conflict="evento_id")
    print(f"✅ sofascore_match_events: {count} filas")
    return count


def sync_match_stats() -> int:
    """Match stats → actualiza sofascore_match_events con stats_json."""
    stats_dir = DATA_DIR / "match_stats"
    if not stats_dir.exists():
        print("⚠️ match_stats/ no existe")
        return 0

    count = 0
    for file in stats_dir.glob("match_*_stats.json"):
        try:
            data = json.loads(file.read_text(encoding="utf-8"))
            match_id = data["match_id"]
            player_stats = data["player_stats"]

            # Actualizar el partido con las stats en una columna JSON
            result = supabase.table("sofascore_match_events").update({
                "stats_json": player_stats,
                "stats_sync_status": "synced",
            }).eq("evento_id", match_id).execute()

            if result.data:
                count += 1
        except Exception as e:
            print(f"❌ Error {file.name}: {e}")

    print(f"✅ match_stats actualizados: {count} partidos")
    return count


def main() -> int:
    print("=" * 60)
    print("SYNC GITHUB JSON → SUPABASE")
    print("=" * 60)

    total = 0
    total += sync_teams()
    total += sync_players()
    total += sync_fixtures()
    total += sync_match_stats()

    print("=" * 60)
    print(f"🎉 SINCRONIZACIÓN COMPLETA: {total} filas totales afectadas")
    print("=" * 60)
    return 0


if __name__ == "__main__":
    sys.exit(main())