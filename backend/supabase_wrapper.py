"""Acceso temporal compatible con las consultas heredadas del backend.

La copia nueva no permite volver silenciosamente a SQLite. Mientras se migra
el código de servicios, este adaptador ofrece una conexión PostgreSQL real a
Supabase y convierte únicamente los parámetros ``?`` heredados a ``%s``.
"""
import os
import sys
from pathlib import Path
from urllib.parse import urlparse


_ENV_FILE = Path(__file__).resolve().parent / ".env"
if _ENV_FILE.exists():
    for _line in _ENV_FILE.read_text(encoding="utf-8").splitlines():
        _line = _line.strip()
        if not _line or _line.startswith("#") or "=" not in _line:
            continue
        _key, _value = _line.split("=", 1)
        os.environ.setdefault(_key.strip(), _value.strip().strip('"').strip("'"))


def is_supabase() -> bool:
    """Indica si existe configuración suficiente para usar Supabase."""
    return bool(
        os.environ.get("SUPABASE_URL")
        and os.environ.get("SUPABASE_KEY")
        and os.environ.get("DB_PASSWORD")
    )


def _get_pg_connection():
    """Creates a PostgreSQL connection using Supabase Connection Pooler first
    (recommended for PythonAnywhere / serverless environments), then falls back
    to direct connection.
    """
    import psycopg2

    url = os.environ.get("SUPABASE_URL", "")
    password = os.environ.get("DB_PASSWORD", "")
    if not url or not password:
        raise RuntimeError(
            "Faltan SUPABASE_URL y/o DB_PASSWORD; el backend final no usa SQLite como respaldo."
        )

    configured_host = os.environ.get("SUPABASE_DB_HOST", "").strip()
    configured_port = os.environ.get("SUPABASE_DB_PORT", "6543").strip()
    dbname = os.environ.get("SUPABASE_DB_NAME", "postgres")
    user = os.environ.get("SUPABASE_DB_USER", "postgres")
    schema = os.environ.get("SUPABASE_DB_SCHEMA", "fantasy_final")
    connect_timeout = int(os.environ.get("SUPABASE_DB_CONNECT_TIMEOUT", "10"))

    # Si hay host y puerto configurados explícitamente, usarlos directamente
    if configured_host:
        return psycopg2.connect(
            host=configured_host,
            port=int(configured_port),
            dbname=dbname,
            user=user,
            password=password,
            connect_timeout=connect_timeout,
            options=f"-c search_path={schema}",
        )

    # Si no hay host configurado, parsear project_ref desde la URL
    hostname = urlparse(url).hostname or ""
    project_ref = hostname.split(".", 1)[0]
    if not project_ref:
        raise RuntimeError("SUPABASE_URL no contiene un proyecto válido")

    # 1) INTENTAR POOLER PRIMERO (más estable en PythonAnywhere)
    pooler_hosts = [
        "aws-0-eu-west-1.pooler.supabase.com",
        "aws-0-us-east-1.pooler.supabase.com",
    ]
    for pooler_host in pooler_hosts:
        try:
            conn = psycopg2.connect(
                host=pooler_host,
                port=6543,
                dbname=dbname,
                user=user,
                password=password,
                connect_timeout=connect_timeout,
                options=f"-c search_path={schema}",
            )
            print(f"[SUPABASE] Conectado vía Pooler: {pooler_host}:6543", file=sys.stderr)
            return conn
        except Exception as e:
            print(f"[SUPABASE] Pooler {pooler_host} no disponible: {e}", file=sys.stderr)

    # 2) FALLBACK: Intentar conexión directa
    direct_hosts = [f"db.{project_ref}.supabase.co", f"{project_ref}.supabase.co"]
    for direct_host in direct_hosts:
        try:
            conn = psycopg2.connect(
                host=direct_host,
                port=5432,
                dbname=dbname,
                user=user,
                password=password,
                connect_timeout=5,
                options=f"-c search_path={schema}",
            )
            print(f"[SUPABASE] Conectado directo: {direct_host}:5432", file=sys.stderr)
            return conn
        except Exception as e:
            print(f"[SUPABASE] Directo {direct_host} no disponible: {e}", file=sys.stderr)

    raise RuntimeError(
        "No se pudo conectar a Supabase ni por Pooler ni directo. "
        "Verifica SUPABASE_URL, DB_PASSWORD y que las IPs de PythonAnywhere "
        "estén permitidas en Supabase → Settings → Database → Connection Pooling."
    )


class SupabaseCursor:
    """Pequeña compatibilidad para el código SQL heredado."""

    def __init__(self, pg_cursor):
        self._cur = pg_cursor

    def execute(self, sql: str, params: tuple = ()):
        sql = sql.replace("?", "%s")
        self._cur.execute(sql, params)
        return self

    def fetchone(self):
        row = self._cur.fetchone()
        if row is None:
            return None
        if self._cur.description:
            cols = [d[0] for d in self._cur.description]
            return dict(zip(cols, row))
        return row

    def fetchall(self):
        rows = self._cur.fetchall()
        if not rows:
            return []
        if self._cur.description:
            cols = [d[0] for d in self._cur.description]
            return [dict(zip(cols, r)) for r in rows]
        return rows

    def __iter__(self):
        return iter(self.fetchall())

    @property
    def lastrowid(self):
        """Compatibilidad temporal con inserts heredados de SQLite."""
        cursor = self._cur.connection.cursor()
        try:
            cursor.execute("SELECT LASTVAL() AS id")
            row = cursor.fetchone()
            return row[0] if row else None
        finally:
            cursor.close()

    @property
    def rowcount(self):
        return self._cur.rowcount


class SupabaseConnection:
    """Conexión PostgreSQL real; nunca crea una base local alternativa."""

    def __init__(self, db_path: str = None):
        self._pg = _get_pg_connection()

    def execute(self, sql: str, params: tuple = ()):
        return SupabaseCursor(self._pg.cursor()).execute(sql, params)

    def executemany(self, sql: str, param_sets):
        """Ejecuta varias filas usando la misma transacción PostgreSQL."""
        cursor = self._pg.cursor()
        try:
            cursor.executemany(sql.replace("?", "%s"), param_sets)
            return SupabaseCursor(cursor)
        except Exception:
            cursor.close()
            raise

    def commit(self):
        self._pg.commit()

    def rollback(self):
        self._pg.rollback()

    def close(self):
        self._pg.close()

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.close()

    @property
    def row_factory(self):
        return None

    @row_factory.setter
    def row_factory(self, value):
        pass
