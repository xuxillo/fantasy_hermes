"""Poblar datos de LaLiga 26/27 desde tunjayoff/sofascore_scraper -> Supabase.

Este script lee el catálogo local del scraper y sube a Supabase dos tablas:
  - sofascore_teams   : equipos (id, nombre, short_name, slug)
  - sofascore_match_events : calendario de partidos de LaLiga 26/27 (evento_id, home/away, goles, estado)

El script usa `on_conflict=id` / `on_conflict=evento_id` por lo que es seguro re-ejecutarlo (idempotente).

Requisitos:
  - python -m pip install -e _ssc_ref
  - variable SOFASCORE_DATA_DIR en database/scripts/.env (ya corregida a _ssc_ref\data)
  - SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env
"""
from __future__ import annotations

import os
from pathlib import Path

from supabase import create_client
from sofascore_scraper.services.query import EventFilter, QueryService
from sofascore_scraper.store import open_store

# ---- leer database/scripts/.env ----
_env_file = Path(__file__).resolve().parent / ".env"
if _env_file.exists():
    for _line in _env_file.read_text(encoding="utf-8").splitlines():
        _line = _line.strip()
        if _line and not _line.startswith("#") and "=" in _line:
            _k, _v = _line.split("=", 1)
            os.environ.setdefault(_k.strip(), _v.strip().strip('"').strip("'"))

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY")
SUPABASE_SERVICE_ROLE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
DATA_DIR = Path(os.environ.get("SOFASCORE_DATA_DIR", Path(__file__).resolve().parent / "data"))

if not SUPABASE_URL or not SUPABASE_KEY:
    print("❌ Faltan SUPABASE_URL o SUPABASE_KEY en el .env")
    raise SystemExit(1)

supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY or SUPABASE_KEY)
store = open_store(DATA_DIR)
query = QueryService(store)

SOFASCORE_TORNEO_ID = 8      # LaLiga
SOFASCORE_SEASON_ID = 97268  # LaLiga 26/27


def _upsert(table_name: str, row: dict, on_conflict: str):
    return supabase.table(table_name).upsert(row, on_conflict=on_conflict).execute()


def main() -> None:
    print(f"== Poblar LaLiga {SOFASCORE_TORNEO_ID} (season {SOFASCORE_SEASON_ID}) desde scraper ==")
    print(f"  Data dir: {DATA_DIR}")
    print(f"  Data dir exists: {DATA_DIR.exists()}")

    # --- 1) Eventos / partidos de la temporada ---
    events = query.events(
        EventFilter(
            tournament_ids=(SOFASCORE_TORNEO_ID,),
            season_ids=(SOFASCORE_SEASON_ID,),
        ),
        limit=500,
    ).items

    print(f"  Eventos encontrados para temporada {SOFASCORE_SEASON_ID}: {len(events)}")

    # --- 2) Recolectar participantes (equipos) ---
    all_teams = {}
    for ev in events:
        for side in (getattr(ev.participants, "home", None), getattr(ev.participants, "away", None)):
            pid = int(getattr(side, "id", 0) or 0)
            if not pid:
                continue
            name = getattr(side, "name", "") or ""
            tp = getattr(side, "type", "") or ""
            # Guardar solo equipos (si type no dice "player")
            if not str(tp).lower().endswith("team") and tp != "player":
                if pid not in all_teams:
                    all_teams[pid] = {
                        "id": pid,
                        "name": name,
                        "short_name": name,
                        "slug": str(pid),
                    }

    # --- 3) Upsert de equipos ---
    print(f"  Equipos a insertar: {len(all_teams)}")
    if all_teams:
        team_rows = [
            {"id": t["id"], "name": t["name"], "short_name": t["short_name"], "slug": t["slug"]}
            for t in all_teams.values()
        ]
        supabase.table("sofascore_teams").upsert(team_rows, on_conflict="id").execute()
        print(f"  OK Equipo(s) upserted: {len(team_rows)}")

    # --- 4) Construir filas de partidos ---
    event_rows = []
    for ev in events:
        fid = int(getattr(ev, "id", 0) or 0)
        if not fid:
            continue
        home = getattr(ev.participants, "home", None)
        away = getattr(ev.participants, "away", None)
        home_id = int(getattr(home, "id", 0) or 0)
        away_id = int(getattr(away, "id", 0) or 0)
        home_goals = int(getattr(ev.score, "home", 0) or 0) if hasattr(ev, "score") else 0
        away_goals = int(getattr(ev.score, "away", 0) or 0) if hasattr(ev, "score") else 0
        event_rows.append({
            "evento_id": fid,
            "temporada_id": SOFASCORE_SEASON_ID,
            "matchday": "N/A",
            "home_team_id": home_id,
            "away_team_id": away_id,
            "home_goals": home_goals,
            "away_goals": away_goals,
            "status": "not_started",
            "stats_sync_status": "pending",
        })

    # --- 5) Upsert de partidos ---
    if event_rows:
        supabase.table("sofascore_match_events").upsert(event_rows, on_conflict="evento_id").execute()
        print(f"  OK Evento(s) upserted: {len(event_rows)}")

    print("Población desde scraper completada (equipos/partidos).")


if __name__ == "__main__":
    main()