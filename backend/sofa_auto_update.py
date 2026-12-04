"""Stub de compatibilidad: sofa_auto_update.

El cierre automático de jornadas se desactiva en producción
con GURUTZE_DISABLE_AUTO_CLOSE=1. Solo el import es necesario
para que el ASGI app arranque sin ImportError.
"""
import os

DISABLED = os.environ.get("GURUTZE_DISABLE_AUTO_CLOSE", "1") == "1"
_in_progress = False
ultimo = {"ejecutada": False, "error": "sincronizador antiguo desactivado"}


def ejecutar(*args, **kwargs):
    """Compatibilidad temporal: el sincronizador real es ``auto_sync.py``."""
    return {
        "ejecutada": False,
        "estadisticas": {"descargados": 0, "pendientes": 0},
        "duracion_s": 0,
        "error": "usar auto_sync.py; este módulo antiguo está desactivado",
    }


def ejecutar_imagenes(*args, **kwargs):
    """No-op."""
    return 0


def siguiente_espera(base_seconds):
    """Mantiene el intervalo base sin activar el motor antiguo."""
    return base_seconds


def estado():
    """Estado visible para las rutas antiguas de administración."""
    return {"activo": False, "motor": "auto_sync.py", "ultimo": ultimo}
