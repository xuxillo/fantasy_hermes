"""Actualizar image_path de equipos al nuevo formato y verificar estado."""

import os
from pathlib import Path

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

from supabase import create_client  # type: ignore
supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

# Actualizar equipos (solo 20)
rows = supabase.table("imagenes_equipos").select("team_id").execute()
for r in rows.data:
    tid = r["team_id"]
    nueva = f"imagenes/equipos/{tid}.png"
    supabase.table("imagenes_equipos").upsert({
        "team_id": tid,
        "image_path": nueva,
    }, on_conflict="team_id").execute()
    print(f"OK team {tid}")

# Verificar jugadores: ¿cuántos aún tienen formato antiguo players/?
rows2 = supabase.table("imagenes_jugadores").select("player_id, image_path").execute()
old = [r for r in rows2.data if r["image_path"].startswith("players/")]
new = [r for r in rows2.data if r["image_path"].startswith("imagenes/")]
print(f"\nJugadores con formato antiguo (players/): {len(old)}")
print(f"Jugadores con formato nuevo (imagenes/): {len(new)}")

# Si hay antiguos, actualizarlos también
for r in old:
    pid = r["player_id"]
    nueva = f"imagenes/jugadores/{pid}.webp"
    supabase.table("imagenes_jugadores").upsert({
        "player_id": pid,
        "image_path": nueva,
    }, on_conflict="player_id").execute()
print(f"\nActualizados {len(old)} jugadores al nuevo formato")
print("TODO LISTO")