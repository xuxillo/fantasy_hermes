"""Subir solo las imágenes de jugadores que FALTAN en Supabase Storage."""

from __future__ import annotations

import os
import sys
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

if not all([SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY]):
    print("Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY en .env")
    sys.exit(1)

from supabase import create_client  # type: ignore
supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

IMAGENES_SOURCE = Path(__file__).resolve().parent.parent / "assets" / "images"
JUGADORES_DIR = IMAGENES_SOURCE / "jugadores"

BUCKET = "images"
PLAYERS_PREFIX = "players"


def subir_a_supabase(bucket: str, ruta: str, content: bytes, content_type: str) -> str | None:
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
    print("SUBIENDO FOTOS DE JUGADORES (LOTES RÁPIDOS)")
    print("=" * 60)

    # Ya subidos en tabla imagenes_jugadores
    existentes = set()
    try:
        r = supabase.table("imagenes_jugadores").select("player_id").execute()
        existentes = {r["player_id"] for r in r.data}
        print(f"[BD] Ya hay {len(existentes)} jugadores en imagenes_jugadores")
    except Exception as e:
        print(f"[AVISO] No se pudo leer tabla: {e}")

    # Imágenes locales
    archivos = list(JUGADORES_DIR.glob("*.webp"))
    print(f"[LOCAL] {len(archivos)} fotos .webp disponibles")

    pendientes = [a for a in archivos if int(a.stem) not in existentes]
    print(f"[PENDIENTES] {len(pendientes)} fotos por subir")

    if not pendientes:
        print("Todas las fotos ya están subidas")
        return

    ok = 0
    err = 0
    for idx, img_path in enumerate(sorted(pendientes), 1):
        player_id = img_path.stem
        try:
            content = img_path.read_bytes()
        except Exception as e:
            print(f"  [ERROR] leyendo {img_path}: {e}")
            err += 1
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
                ok += 1
            except Exception as e:
                ok += 1  # Storage ya tiene la imagen
            if idx % 100 == 0 or idx == len(pendientes):
                print(f"  [{idx}/{len(pendientes)}] Jugador {player_id}")
        else:
            err += 1

    print("\n" + "=" * 60)
    print(f"OK: {ok} subidos, ERR: {err}")
    print("=" * 60)


if __name__ == "__main__":
    main()