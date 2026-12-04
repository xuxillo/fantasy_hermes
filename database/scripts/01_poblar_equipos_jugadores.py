"""Poblar equipos, jugadores y fotos desde Free API Live Football Data."""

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


def fetch_bytes(url: str):
    try:
        resp = requests.get(url, timeout=30)
        if resp.status_code == 200:
            return resp.content
    except Exception:
        pass
    return None


def upload_photo(bucket: str, path: str, content: bytes, content_type: str):
    try:
        supabase.storage.from_(bucket).upload(path, content, {"content_type": content_type, "upsert": "true"})
        return supabase.storage.from_(bucket).get_public_url(path)
    except Exception as exc:
        print(f"  [ERROR] subiendo {bucket}/{path}: {exc}")
        return None


def main():
    print("== 1) Equipos de LaLiga temporada 2026/2027 ==")
    standing = fetch_json("/football-get-standing-all", {"leagueid": API_FOOTBALL_LEAGUE_ID})
    teams = standing.get("response", {}).get("standing", [])
    if not teams:
        print("No se han encontrado equipos. ¿League/season correctos?")
        return

    for t in teams:
        tid = t["id"]
        name = t.get("name", "")
        short = t.get("shortName") or name
        slug = t.get("pageUrl", "").split("/")[-1] or str(tid)
        supabase.table("sofascore_teams").upsert({"id": tid, "name": name, "short_name": short, "slug": slug, "raw": t}, on_conflict="id").execute()
        logo = fetch_bytes(f"https://media.fotmob.com/image_resources/logo/teamlogo/{tid}_large.png")
        if logo:
            url = upload_photo("images", f"teams/{tid}.png", logo, "image/png")
            if url:
                supabase.table("imagenes_equipos").upsert({"team_id": tid, "image_url": url, "image_path": f"teams/{tid}.png"}, on_conflict="team_id").execute()
        print(f"  Equipo {tid}: {name} OK")

    print(f"\n== 2) Jugadores de {len(teams)} equipos ==")
    for t in teams:
        tid = t["id"]
        roster = fetch_json("/football-get-list-player", {"teamid": tid})
        squad = roster.get("response", {}).get("list", {}).get("squad", [])
        if not squad:
            print(f"  Equipo {tid} sin jugadores")
            continue
        for group in squad:
            for m in group.get("members", []):
                pid = m.get("id")
                if not pid:
                    continue
                name = m.get("name", "")
                supabase.table("sofascore_players").upsert({"id": pid, "name": name, "short_name": name, "position": None, "role": None, "club_id": tid, "club_name": t.get("name", ""), "raw": m}, on_conflict="id").execute()
                jpg = fetch_bytes(f"https://media.fotmob.com/image_resources/playerimage/{pid}.png")
                if jpg:
                    url = upload_photo("images", f"players/{pid}.png", jpg, "image/png")
                    if url:
                        supabase.table("imagenes_jugadores").upsert({"player_id": pid, "image_url": url, "image_path": f"players/{pid}.png"}, on_conflict="player_id").execute()
                print(f"  Jugador {pid}: {name}")


if __name__ == "__main__":
    main()