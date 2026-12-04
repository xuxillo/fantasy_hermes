"""Configuración de conexión a Supabase y API-Football para los scripts de población."""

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

SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "")
API_FOOTBALL_KEY = os.environ.get("API_FOOTBALL_KEY", "")
API_FOOTBALL_HOST = os.environ.get("API_FOOTBALL_HOST", "free-api-live-football-data.p.rapidapi.com")
API_FOOTBALL_BASE = os.environ.get("API_FOOTBALL_BASE", "https://free-api-live-football-data.p.rapidapi.com")
API_FOOTBALL_LEAGUE_ID = int(os.environ.get("API_FOOTBALL_LEAGUE_ID", "87"))
API_FOOTBALL_SEASON = os.environ.get("API_FOOTBALL_SEASON", "2025/2026")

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