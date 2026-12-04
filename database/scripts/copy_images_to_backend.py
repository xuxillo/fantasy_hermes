"""Copiar imágenes descargadas a backend/output/26-27/ (estructura teams/ y players/) para que /sofa/ las sirva local."""

import shutil
from pathlib import Path

# Origen: imágenes descargadas por el scraper
SRC = Path(r"C:\Users\juana\Desktop\app fantasy\fantasy nemo\database\assets\images")

# Destino: donde el backend FastAPI busca archivos para servir /sofa/
DST = Path(r"C:\Users\juana\Desktop\app fantasy\fantasy nemo\backend\output\26-27")

DST_EQUIPOS = DST / "teams"
DST_JUGADORES = DST / "players"

DST_EQUIPOS.mkdir(parents=True, exist_ok=True)
DST_JUGADORES.mkdir(parents=True, exist_ok=True)

# Copiar escudos: database/assets/images/equipos/2814.png -> backend/output/26-27/teams/2814.png
for src in (SRC / "equipos").glob("*.png"):
    dst = DST_EQUIPOS / src.name
    shutil.copy2(src, dst)
    print(f"Escudo: {src.name} -> teams/")

# Copiar fotos: database/assets/images/jugadores/12345.webp -> backend/output/26-27/players/12345.webp
for src in (SRC / "jugadores").glob("*.webp"):
    dst = DST_JUGADORES / src.name
    shutil.copy2(src, dst)
    print(f"Foto: {src.name} -> players/")

print(f"\nTotal escudos: {len(list(DST_EQUIPOS.glob('*.png')))}")
print(f"Total fotos: {len(list(DST_JUGADORES.glob('*.webp')))}")
print("¡Listo! El endpoint /sofa/ ahora servirá desde disco local.")