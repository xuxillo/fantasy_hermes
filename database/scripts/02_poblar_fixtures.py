"""Poblar fixtures de LaLiga temporada 2026/2027 desde Free API Live Football Data."""

from __future__ import annotations

import os
import sys
from pathlib import Path
import requests

_SCRIPT_ENV = Path(__file__).resolve().parent / ".env"
if _SCRIPT_ENV.exists():
    for _line in _SCRIPT_ENV.read_text(encoding="utf-8").splitlines():
        _line = _line.strip()
        if _line and not _line.startswith("#") and "=" in _line:
            _key, _value = _line.split("=", 1)
            os.environ.setdefault(_key.strip(), _value.strip().strip('"').strip("'"))

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY")
API_FOOTBALL_KEY = os.environ.get("API_FOOTBALL_KEY")
API_FOOTBALL_HOST = os.environ.get("API_FOOTBALL_HOST", "free-api-live-football-data.p.rapidapi.com")
API_FOOTBALL_BASE = os.environ.get("API_FOOTBALL_BASE", "https://free-api-live-football-data.p.rapidapi.com")
API_FOOTBALL_LEAGUE_ID = int(os.environ.get("API_FOOTBALL_LEAGUE_ID", "87"))
API_FOOTBALL_SEASON = os.environ.get("API_FOOTBALL_SEASON", "2026/2027")

if not all([SUPABASE_URL, SUPABASE_KEY, API_FOOTBALL_KEY]):
    print("Faltan variables de entorno: SUPABASE_URL, SUPABASE_KEY, API_FOOTBALL_KEY")
    sys.exit(1)

from supabase import create_client  # type: ignore
supabase = create_client(SUPABASE_URL, SUPABASE_KEY)


def fetch_json(path: str, params: dict) -> dict:
    headers = {"x-rapidapi-key": API_FOOTBALL_KEY, "x-rapidapi-host": API_FOOTBALL_HOST}
    url = f"{API_FOOTBALL_BASE.rstrip('/')}{path}"
    resp = requests.get(url, params=params, headers=headers, timeout=30)
    resp.raise_for_status()
    return resp.json()


def main():
    print(f"== Poblar fixtures LaLiga temporada {API_FOOTBALL_SEASON} ==")
    fixtures = fetch_json("/football-get-all-matches-by-league", {"leagueid": API_FOOTBALL_LEAGUE_ID, "season": API_FOOTBALL_SEASON})
    matches = fixtures.get("response", {}).get("matches", [])
    print(f"Partidos recibidos: {len(matches)}")
    for fx in matches:
        fid = fx.get("id", "N/A")
        match = {
            "evento_id": fid,
            "temporada_id": API_FOOTBALL_SEASON,
            "matchday": fx.get("league", {}).get("round", "N/A"),
            "fecha": fx.get("status", {}).get("utcTime", "N/A"),
            "home_team_id": fx.get("home", {}).get("id", "N/A"),
            "away_team_id": fx.get("away", {}).get("id", "N/A"),
            "home_goals": fx.get("home", {}).get("score", 0),
            "away_goals": fx.get("away", {}).get("score", 0),
            "status": fx.get("status", {}).get("long", "N/A"),
            "stats_sync_status": "pending"
        }
        supabase.table("sofascore_match_events").upsert(match, on_conflict="evento_id").execute()
    print("Fixtures guardados.")


if __name__ == "__main__":
    main()