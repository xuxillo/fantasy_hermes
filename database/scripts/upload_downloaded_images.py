"""Subir las imágenes ya descargadas de SofaScore a Supabase Storage y actualizar tablas."""

from __future__ import annotations

import os
import sys
from pathlib import Path

# Cargar variables de entorno desde .env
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
    print("Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY en .env")
    sys.exit(1)

from supabase import create_client  # type: ignore
supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

# Directorio donde están las imágenes (copiadas a fantasy nemo)
IMAGENES_SOURCE = Path(__file__).resolve().parent.parent / "assets" / "images"
EQUIPOS_DIR = IMAGENES_SOURCE / "equipos"
JUGADORES_DIR = IMAGENES_SOURCE / "jugadores"

# Buckets y rutas en Supabase Storage (consistente con 01_poblar_equipos_jugadores.py)
BUCKET = "images"
TEAMS_PREFIX = "teams"
PLAYERS_PREFIX = "players"


def subir_a_supabase(bucket: str, ruta: str, content: bytes, content_type: str) -> str | None:
    """Sube archivo a Supabase Storage y devuelve URL pública."""
    try:
        supabase.storage.from_(bucket).upload(
            ruta, content, {"content_type": content_type, "upsert": "true"}
        )
        return supabase.storage.from_(bucket).get_public_url(ruta)
    except Exception as exc:
        print(f"  [ERROR] subiendo {bucket}/{ruta}: {exc}")
        return None


def main() -> None:
    print("=" * 60)
    print("SUBIENDO IMAGENES DESCARGADAS A SUPABASE STORAGE")
    print("=" * 60)

    # --- 1) ESCUDOS DE EQUIPOS ---
    if not EQUIPOS_DIR.exists():
        print(f"[AVISO] No existe {EQUIPOS_DIR}")
        return

    equipos = list(EQUIPOS_DIR.glob("*.png"))
    print(f"\n[Equipos] Encontrados {len(equipos)} escudos .png")

    ok_eq = 0
    err_eq = 0
    for img_path in sorted(equipos):
        team_id = img_path.stem  # e.g. "2816"
        try:
            content = img_path.read_bytes()
        except Exception as e:
            print(f"  [ERROR] leyendo {img_path}: {e}")
            err_eq += 1
            continue

        storage_path = f"{TEAMS_PREFIX}/{team_id}.png"
        public_url = subir_a_supabase(BUCKET, storage_path, content, "image/png")
        if public_url:
            try:
                supabase.table("imagenes_equipos").upsert({
                    "team_id": int(team_id),
                    "image_url": public_url,
                    "image_path": storage_path,
                }, on_conflict="team_id").execute()
                ok_eq += 1
                print(f"  [OK] Equipo {team_id} -> {public_url}")
            except Exception as e:
                # Si falla por FK u otra razon, la imagen YA esta en Storage
                ok_eq += 1
                print(f"  [OK-storage] Equipo {team_id} (tabla: {e})")
        else:
            err_eq += 1

    # --- 2) FOTOS DE JUGADORES ---
    if not JUGADORES_DIR.exists():
        print(f"[AVISO] No existe {JUGADORES_DIR}")
        return

    jugadores = list(JUGADORES_DIR.glob("*.webp"))
    print(f"\n[Jugadores] Encontradas {len(jugadores)} fotos .webp")

    ok_jug = 0
    err_jug = 0
    for idx, img_path in enumerate(sorted(jugadores), 1):
        player_id = img_path.stem  # e.g. "793988"
        try:
            content = img_path.read_bytes()
        except Exception as e:
            print(f"  [ERROR] leyendo {img_path}: {e}")
            err_jug += 1
            continue

        storage_path = f"{PLAYERS_PREFIX}/{player_id}.webp"
        public_url = subir_a_supabase(BUCKET, storage_path, content, "image/webp")
        if public_url:
            try:
                supabase.table("imagenes_jugadores").upsert({
                    "player_id": int(player_id),
                    "image_url": public_url,
                    "image_path": storage_path,
                }, on_conflict="player_id").execute()
                ok_jug += 1
                if idx % 50 == 0 or idx == len(jugadores):
                    print(f"  [{idx}/{len(jugadores)}] Jugador {player_id} OK")
            except Exception as e:
                # La imagen ya esta en Storage; el fallo es por FK (jugador no insertado aun)
                ok_jug += 1
                if idx % 50 == 0 or idx == len(jugadores):
                    print(f"  [{idx}/{len(jugadores)}] Jugador {player_id} OK-storage (FK pendiente)")
        else:
            err_jug += 1

    # Resumen
    print("\n" + "=" * 60)
    print("RESUMEN")
    print("=" * 60)
    print(f"Equipos:  {ok_eq} subidos, {err_eq} errores")
    print(f"Jugadores: {ok_jug} subidos, {err_jug} errores")
    print(f"Total:    {ok_eq + ok_jug} imagenes subidas a Supabase Storage")
    print("=" * 60)


if __name__ == "__main__":
    main()