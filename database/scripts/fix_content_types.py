"""Corregir content-type de imagenes en Supabase Storage."""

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

BUCKET = "images"

def main():
    print("== Fix content types ==")
    ok = 0
    err = 0

    # teams
    import glob
    team_files = list((Path(__file__).resolve().parent.parent / "assets" / "images" / "equipos").glob("*.png"))
    for f in team_files:
        path = f"teams/{int(f.stem)}.png"
        try:
            supabase.storage.from_(BUCKET).update(path, {"contentType": "image/png"})
            ok += 1
        except Exception as e:
            err += 1
            print(f"ERR {path}: {e}")

    player_files = list((Path(__file__).resolve().parent.parent / "assets" / "images" / "jugadores").glob("*.webp"))
    for f in player_files:
        path = f"players/{int(f.stem)}.webp"
        try:
            supabase.storage.from_(BUCKET).update(path, {"contentType": "image/webp"})
            ok += 1
        except Exception as e:
            err += 1
            print(f"ERR {path}: {e}")

    print(f"OK: {ok} err: {err}")

if __name__ == "__main__":
    main()