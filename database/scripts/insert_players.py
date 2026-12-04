"""Insertar jugadores mínimos en sofascore_players para resolver FK de imagenes_jugadores."""

import json
import sys
import os
from pathlib import Path

# Cargar credenciales desde .env
_ENV_FILE = Path(__file__).resolve().parent / ".env"
if _ENV_FILE.exists():
    for _line in _ENV_FILE.read_text(encoding="utf-8").splitlines():
        _line = _line.strip()
        if not _line or _line.startswith("#") or "=" not in _line:
            continue
        _key, _value = _line.split("=", 1)
        os.environ.setdefault(_key.strip(), _value.strip().strip('"').strip("'"))

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")

if not all([SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY]):
    print("Faltan credenciales de Supabase")
    sys.exit(1)

from supabase import create_client  # type: ignore
supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

DATA_FILE = Path(__file__).resolve().parent.parent.parent.parent / "pruebas_sofascore" / "output" / "26-27" / "lista_jugadores_por_club.json"

data = json.load(open(DATA_FILE, encoding="utf-8"))
players = []
seen_ids = set()
for team, info in data.items():
    for p in info["jugadores"]:
        pid = p["id"]
        if pid in seen_ids:
            continue
        seen_ids.add(pid)
        players.append({
            "id": pid,
            "name": p["nombre"],
            "short_name": p["nombre"],
            "position": None,
            "role": None,
            "club_id": info["id"],
            "club_name": team,
            "raw": {},
        })

print(f"Jugadores a insertar (unicos): {len(players)}")

# Insertar por lotes
BATCH = 100
ok = 0
for i in range(0, len(players), BATCH):
    batch = players[i:i+BATCH]
    try:
        supabase.table("sofascore_players").upsert(batch).execute()
        ok += len(batch)
        print(f"  [{min(i+BATCH, len(players))}/{len(players)}] OK")
    except Exception as e:
        print(f"  [{min(i+BATCH, len(players))}/{len(players)}] ERROR: {e}")

print(f"\nTotal insertados: {ok}/{len(players)}")