"""Importa el catálogo descargado antiguamente a fantasy_final.

Lee únicamente la base local de SofaScore. No toca SQLite ni escribe en
public: todas las escrituras van al esquema fantasy_final mediante el cliente
configurado en el .env.
"""
from __future__ import annotations

import json
import os
import sqlite3
from pathlib import Path

from auto_sync import get_supabase_client, _resolve_position


ROOT = Path(__file__).resolve().parents[2]
SOFA_DB = Path(os.environ.get(
    "LEGACY_SOFA_DB",
    ROOT / "pruebas_sofascore" / "data" / "sofascore.db",
))
BATCH_SIZE = 200


def _rows(conn, table: str):
    columns = {
        row[1] for row in conn.execute(f'PRAGMA table_info("{table}")').fetchall()
    }
    if not columns:
        return [], set()
    return conn.execute(f'SELECT * FROM "{table}"').fetchall(), columns


def _value(row, columns, *names, default=None):
    for name in names:
        if name in columns:
            return row[name]
    return default


def _json(value):
    if isinstance(value, (dict, list)):
        return value
    if isinstance(value, str):
        try:
            return json.loads(value)
        except json.JSONDecodeError:
            return {"legacy_value": value}
    return value or {}


def _upsert_batches(client, table: str, rows: list[dict], conflict: str):
    saved = 0
    for start in range(0, len(rows), BATCH_SIZE):
        batch = rows[start:start + BATCH_SIZE]
        if not batch:
            continue
        response = client.table(table).upsert(batch, on_conflict=conflict).execute()
        saved += len(response.data or batch)
    return saved


def main():
    if not SOFA_DB.exists():
        raise FileNotFoundError(f"No existe la base descargada: {SOFA_DB}")

    conn = sqlite3.connect(str(SOFA_DB))
    conn.row_factory = sqlite3.Row
    client = get_supabase_client()
    print(f"[SOURCE] {SOFA_DB}")

    # 1) Equipos
    team_rows, team_columns = _rows(conn, "equipos")
    teams = []
    for row in team_rows:
        team_id = _value(row, team_columns, "id", "equipo_id")
        if not team_id:
            continue
        teams.append({
            "id": team_id,
            "name": _value(row, team_columns, "nombre", "name", default=""),
            "short_name": _value(row, team_columns, "nombre_corto", "short_name"),
            "slug": _value(row, team_columns, "slug"),
            "torneo_id": _value(row, team_columns, "torneo_id"),
            "categoria_id": _value(row, team_columns, "categoria_id"),
            "pais_alpha2": _value(row, team_columns, "pais_alpha2"),
            "raw": _json(_value(row, team_columns, "raw", default={})),
        })
    print(f"[TEAMS] { _upsert_batches(client, 'sofascore_teams', teams, 'id') } sincronizados")

    # 2) Jugadores externos + catálogo interno
    player_rows, player_columns = _rows(conn, "jugadores")
    external_players = []
    internal_players = []
    for row in player_rows:
        player_id = _value(row, player_columns, "id", "jugador_id")
        if not player_id:
            continue
        raw = _json(_value(row, player_columns, "raw", default={}))
        position = _resolve_position({
            "position": _value(row, player_columns, "position", "posicion", default="")
        })
        name = _value(row, player_columns, "nombre", "name", default="")
        short_name = _value(row, player_columns, "nombre_corto", "short_name")
        club_id = _value(row, player_columns, "equipo_id", "club_id")
        club_name = _value(row, player_columns, "equipo_nombre", "club_name")
        external_players.append({
            "id": player_id,
            "name": name,
            "short_name": short_name,
            "position": _value(row, player_columns, "position", "posicion"),
            "role": _value(row, player_columns, "role", "rol"),
            "club_id": club_id,
            "club_name": club_name,
            "raw": raw,
        })
        # El valor fantasy no se inventa desde el valor real de SofaScore.
        # Se inicializa a 0 hasta activar el motor económico diario.
        internal_players.append({
            "sofascore_player_id": player_id,
            "name": name,
            "short_name": short_name,
            "position": position,
            "role": _value(row, player_columns, "role", "rol"),
            "club_id": club_id,
            "club_name": club_name,
            "fantasy_market_value": 0,
            "is_active": True,
        })
    print(f"[SOFASCORE PLAYERS] { _upsert_batches(client, 'sofascore_players', external_players, 'id') } sincronizados")
    print(f"[GAME PLAYERS] { _upsert_batches(client, 'players', internal_players, 'sofascore_player_id') } sincronizados")

    # 3) Imágenes: la tabla nueva usa el id interno de players.
    mapping = {}
    for start in range(0, len(internal_players), BATCH_SIZE):
        ids = [p["sofascore_player_id"] for p in internal_players[start:start + BATCH_SIZE]]
        if not ids:
            continue
        response = client.table("players").select("id,sofascore_player_id").in_("sofascore_player_id", ids).execute()
        mapping.update({r["sofascore_player_id"]: r["id"] for r in (response.data or [])})

    image_rows, image_columns = _rows(conn, "imagenes_jugadores")
    player_images = []
    for row in image_rows:
        external_id = _value(row, image_columns, "jugador_id", "player_id")
        internal_id = mapping.get(external_id)
        if not internal_id:
            continue
        path = _value(row, image_columns, "ruta", "image_path", default="")
        player_images.append({"player_id": internal_id, "image_path": path})
    print(f"[PLAYER IMAGES] { _upsert_batches(client, 'imagenes_jugadores', player_images, 'player_id') } sincronizadas")

    team_image_rows, team_image_columns = _rows(conn, "imagenes_equipos")
    team_images = []
    for row in team_image_rows:
        team_id = _value(row, team_image_columns, "equipo_id", "team_id")
        if not team_id:
            continue
        team_images.append({
            "team_id": team_id,
            "image_path": _value(row, team_image_columns, "ruta", "image_path", default=""),
        })
    print(f"[TEAM IMAGES] { _upsert_batches(client, 'imagenes_equipos', team_images, 'team_id') } sincronizadas")

    conn.close()
    print("[OK] Catálogo legacy importado en fantasy_final")


if __name__ == "__main__":
    main()
