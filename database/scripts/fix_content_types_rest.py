"""Corregir content-type re-subiendo con headers correctos via REST."""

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

import requests
BUCKET = "images"
BASE = f"{SUPABASE_URL}/storage/v1/object/{BUCKET}"
HEADERS = {
    "apikey": SUPABASE_SERVICE_ROLE_KEY,
    "Authorization": f"Bearer {SUPABASE_SERVICE_ROLE_KEY}",
}

def main():
    print("== Fix content types via REST ==")
    base = Path(__file__).resolve().parent.parent / "assets" / "images"
    ok = err = 0
    for f in (base / "equipos").glob("*.png"):
        path = f"teams/{int(f.stem)}.png"
        try:
            r = requests.put(f"{BASE}/{path}", data=f.read_bytes(), headers={**HEADERS, "Content-Type": "image/png", "x-upsert": "true"}, timeout=30)
            if r.status_code in (200, 204): ok += 1
            else:
                err += 1
                print(f"ERR {path} {r.status_code}")
        except Exception as e:
            err += 1
            print(f"ERR {path}: {e}")

    for f in (base / "jugadores").glob("*.webp"):
        path = f"players/{int(f.stem)}.webp"
        try:
            r = requests.put(f"{BASE}/{path}", data=f.read_bytes(), headers={**HEADERS, "Content-Type": "image/webp", "x-upsert": "true"}, timeout=30)
            if r.status_code in (200, 204): ok += 1
            else:
                err += 1
                print(f"ERR {path} {r.status_code}")
        except Exception as e:
            err += 1
            print(f"ERR {path}: {e}")

    print(f"OK: {ok} err: {err}")

if __name__ == "__main__":
    main()