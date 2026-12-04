"""Reestructurar imágenes y actualizar image_path en Supabase para formato /sofa/imagenes/."""

import os
import shutil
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

# Rutas
SRC_IMAGES = Path(r"C:\Users\juana\Desktop\app fantasy\fantasy nemo\database\assets\images")
DST_BASE = Path(r"C:\Users\juana\Desktop\app fantasy\fantasy nemo\backend\output\26-27")

# Crear estructura: backend/output/26-27/imagenes/jugadores/ y imagenes/equipos/
DST_JUG = DST_BASE / "imagenes" / "jugadores"
DST_EQ = DST_BASE / "imagenes" / "equipos"
DST_JUG.mkdir(parents=True, exist_ok=True)
DST_EQ.mkdir(parents=True, exist_ok=True)

# Copiar jugadores: database/assets/images/jugadores/12345.webp -> backend/output/26-27/imagenes/jugadores/12345.webp
copiado_jug = 0
for src in (SRC_IMAGES / "jugadores").glob("*.webp"):
    dst = DST_JUG / src.name
    shutil.copy2(src, dst)
    copiado_jug += 1

# Copiar equipos: database/assets/images/equipos/2814.png -> backend/output/26-27/imagenes/equipos/2814.png
copiado_eq = 0
for src in (SRC_IMAGES / "equipos").glob("*.png"):
    dst = DST_EQ / src.name
    shutil.copy2(src, dst)
    copiado_eq += 1

print(f"Copiadas {copiado_jug} fotos de jugadores a {DST_JUG}")
print(f"Copiados {copiado_eq} escudos de equipos a {DST_EQ}")

# Actualizar image_path en Supabase para jugadores (543 rows)
print("\nActualizando image_path en imagenes_jugadores...")
# Obtener todos los player_ids y rutas actuales
rows = supabase.table("imagenes_jugadores").select("player_id, image_path").execute()
for r in rows.data:
    pid = r["player_id"]
    # La nueva ruta debe ser: imagenes/jugadores/<pid>.webp
    nueva_ruta = f"imagenes/jugadores/{pid}.webp"
    try:
        supabase.table("imagenes_jugadores").upsert({
            "player_id": pid,
            "image_path": nueva_ruta,
        }, on_conflict="player_id").execute()
        print(f"  OK player {pid}: {nueva_ruta}")
    except Exception as e:
        print(f"  ERR player {pid}: {e}")

# Actualizar image_path en Supabase para equipos (20 rows)
print("\nActualizando image_path en imagenes_equipos...")
rows_eq = supabase.table("imagenes_equipos").select("team_id, image_path").execute()
for r in rows_eq.data:
    tid = r["team_id"]
    nueva_ruta = f"imagenes/equipos/{tid}.png"
    try:
        supabase.table("imagenes_equipos").upsert({
            "team_id": tid,
            "image_path": nueva_ruta,
        }, on_conflict="team_id").execute()
        print(f"  OK team {tid}: {nueva_ruta}")
    except Exception as e:
        print(f"  ERR team {tid}: {e}")

print(f"\n=== LISTO ===")
print(f"Estructura de archivos:")
print(f"  Jugadores: {list(DST_JUG.glob('*.webp'))[:3]}... (+{len(list(DST_JUG.glob('*.webp')))} total)")
print(f"  Equipos: {list(DST_EQ.glob('*.png'))[:3]}... (+{len(list(DST_EQ.glob('*.png')))} total)")
print(f"URLs generadas serán: /sofa/imagenes/jugadores/<id>.webp y /sofa/imagenes/equipos/<id>.png")