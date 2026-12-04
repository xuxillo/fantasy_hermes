"""Acceso común a Supabase y utilidades pequeñas del backend.

El esquema SQL vive en ``database/``. Este módulo no crea tablas ni mantiene
una base local de respaldo.
"""
from __future__ import annotations

import hashlib
import hmac
import secrets
import string
from contextlib import contextmanager
from datetime import datetime, timezone

from supabase_wrapper import SupabaseConnection


def init_db() -> bool:
    """Comprueba que Supabase acepta una conexión.

    Las migraciones se ejecutan de forma explícita desde `database/`, nunca al
    arrancar el servidor.
    """
    connection = SupabaseConnection()
    connection.close()
    return True


def get_conn() -> SupabaseConnection:
    """Devuelve una conexión PostgreSQL a Supabase."""
    return SupabaseConnection()


@contextmanager
def transaction():
    """Abre una transacción y hace commit o rollback de forma explícita."""
    connection = get_conn()
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def hash_password(password: str) -> str:
    """Genera un hash PBKDF2 con sal aleatoria."""
    if not password:
        raise ValueError("La contraseña no puede estar vacía")
    iterations = 310_000
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, iterations)
    return f"pbkdf2_sha256${iterations}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Comprueba hashes nuevos y permite validar el SHA256 antiguo una vez."""
    if not password or not stored_hash:
        return False

    if stored_hash.startswith("pbkdf2_sha256$"):
        try:
            _, raw_iterations, salt_hex, digest_hex = stored_hash.split("$", 3)
            expected = hashlib.pbkdf2_hmac(
                "sha256", password.encode(), bytes.fromhex(salt_hex), int(raw_iterations)
            ).hex()
            return hmac.compare_digest(expected, digest_hex)
        except (TypeError, ValueError):
            return False

    # Compatibilidad temporal para cuentas creadas por el prototipo antiguo.
    legacy = hashlib.sha256(password.encode()).hexdigest()
    return hmac.compare_digest(legacy, stored_hash)


def needs_rehash(password_hash: str = "") -> bool:
    """Indica si una cuenta aún usa el SHA256 histórico sin sal."""
    return bool(password_hash) and not password_hash.startswith("pbkdf2_sha256$")


def generate_invite_code() -> str:
    """Genera un código de invitación corto y no predecible."""
    alphabet = string.ascii_uppercase + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(8))


def now_iso() -> str:
    """Devuelve una fecha UTC en formato ISO-8601."""
    return datetime.now(timezone.utc).isoformat()
