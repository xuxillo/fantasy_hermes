#!/usr/bin/env python3
"""
Descargador de datos de SofaScore para Gurutze Fantasy.

Descarga datos de LaLiga 26/27 (temporada 97268, torneo 8):
- Equipos (standings)
- Jugadores por equipo
- Calendario/partidos (fixtures)
- Estadísticas de jugadores por partido (para scoring fantasy)

Estrategia anti-bot:
1. curl_cffi con perfiles de navegador rotativos (Chrome, Safari, Edge)
2. Fallback a Playwright (Chromium headless) cuando Cloudflare challengea (403 + "challenge")
3. Warm-up visitando la web principal para obtener cookies de Cloudflare
4. Headers dinámicos: X-Requested-With hash 30-min, Accept-Language rotativo, Sec-Fetch-*

Uso:
    python scripts/download_sofascore_data.py --output-dir data/sofascore
    python scripts/download_sofascore_data.py --mode teams
    python scripts/download_sofascore_data.py --mode players
    python scripts/download_sofascore_data.py --mode fixtures
    python scripts/download_sofascore_data.py --mode stats --match-id 12345678
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import random
import sys
import time
from dataclasses import dataclass, asdict
from pathlib import Path
from typing import Any, Dict, List, Optional

# curl-cffi para TLS fingerprinting
from curl_cffi import requests as cffi_requests

# Playwright para resolver challenges de Cloudflare
try:
    from playwright.sync_api import sync_playwright
    PLAYWRIGHT_AVAILABLE = True
except ImportError:
    PLAYWRIGHT_AVAILABLE = False

# Constantes de LaLiga 26/27
SOFASCORE_API = "https://api.sofascore.com/api/v1"
TORNEO_ID = 8          # LaLiga
TEMPORADA_ID = 97268   # LaLiga 26/27

# Perfiles de impersonación curl_cffi (rotan para evitar bloqueo por perfil)
IMPERSONATE_PROFILES = [
    "chrome120", "chrome119", "chrome110",
    "safari15_5", "safari15_3",
    "edge101", "edge99",
]
MAX_PROFILE_SWAPS = 3

# Accept-Language pool
ACCEPT_LANGUAGES = [
    "es-ES,es;q=0.9,en;q=0.8",
    "en-US,en;q=0.9,es;q=0.8",
    "en-GB,en;q=0.9,es;q=0.7",
    "es-MX,es;q=0.9,en;q=0.8",
]

# Configuración de reintentos
MAX_RETRIES = 3
BASE_DELAY = 2.0
MAX_DELAY = 60.0
REQUEST_TIMEOUT = 30

# Browser-first mode duration after challenge (seconds)
BROWSER_FIRST_SECONDS = 600.0
_browser_first_until = 0.0


def get_sofascore_hash() -> str:
    """Hash dinámico de 30 minutos para header X-Requested-With."""
    bucket = str(int(time.time()) // 1800)
    return hashlib.sha256(bucket.encode("utf-8")).hexdigest()[:6]


def get_request_headers() -> Dict[str, str]:
    """Headers que imitan un navegador real."""
    headers = {
        "Accept": "application/json, text/plain, */*",
        "Accept-Language": random.choice(ACCEPT_LANGUAGES),
        "Referer": "https://www.sofascore.com/",
        "Origin": "https://www.sofascore.com",
        "X-Requested-With": get_sofascore_hash(),
        "Sec-Fetch-Dest": "empty",
        "Sec-Fetch-Mode": "cors",
        "Sec-Fetch-Site": "same-origin",
        "Cache-Control": "no-cache",
        "Pragma": "no-cache",
    }
    return headers


def is_challenged(response: Any) -> bool:
    """Detecta challenge de Cloudflare/Turnstile (403 con reason 'challenge' o 'Forbidden')."""
    text = getattr(response, "text", "")
    status = getattr(response, "status_code", None)
    if status != 403:
        return False
    # Cloudflare challenge puede venir como "challenge" o "Forbidden" en el JSON
    return "challenge" in text.lower() or "forbidden" in text.lower()


def browser_first_active() -> bool:
    return time.monotonic() < _browser_first_until


def mark_browser_first() -> None:
    global _browser_first_until
    _browser_first_until = time.monotonic() + BROWSER_FIRST_SECONDS
    print(f"[INFO] Modo browser-first activado por {int(BROWSER_FIRST_SECONDS)}s")


def sleep_with_jitter(min_sec: float, max_sec: float) -> None:
    """Espera aleatoria para simular comportamiento humano."""
    time.sleep(min_sec + random.uniform(0, max_sec))


class SofaScoreDownloader:
    """Cliente para descargar datos de SofaScore con anti-bot robusto."""

    def __init__(self, use_browser_fallback: bool = True):
        self.use_browser_fallback = use_browser_fallback and PLAYWRIGHT_AVAILABLE
        self.browser_context = None
        self._browser_playwright = None
        self.tried_profiles: List[str] = []
        self.current_profile_idx = 0

    def _get_next_profile(self) -> str:
        """Obtiene el siguiente perfil para rotar."""
        profile = IMPERSONATE_PROFILES[self.current_profile_idx % len(IMPERSONATE_PROFILES)]
        self.current_profile_idx += 1
        return profile

    def _reset_profile_rotation(self) -> None:
        self.current_profile_idx = 0
        self.tried_profiles = []

    def _warmup_browser(self) -> None:
        """Inicializa Playwright y visita la web principal para cookies Cloudflare."""
        if not self.use_browser_fallback or self.browser_context is not None:
            return

        print("[INFO] Iniciando Playwright (Chromium headless)...")
        self._browser_playwright = sync_playwright().start()
        browser = self._browser_playwright.chromium.launch(
            headless=True,
            args=[
                "--disable-blink-features=AutomationControlled",
                "--disable-dev-shm-usage",
                "--no-sandbox",
                "--disable-gpu",
            ]
        )
        self.browser_context = browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            locale="es-ES",
            timezone_id="Europe/Madrid",
        )
        page = self.browser_context.new_page()
        print("[INFO] Visitando sofascore.com para warm-up (cookies Cloudflare)...")
        page.goto("https://www.sofascore.com/", wait_until="domcontentloaded", timeout=60000)
        page.wait_for_timeout(2000)
        page.close()
        print("[INFO] Warm-up completado")

    def _fetch_via_browser(self, url: str) -> Optional[Dict[str, Any]]:
        """Fallback: usa Playwright para hacer la request (resuelve challenges)."""
        if not self.use_browser_fallback:
            return None

        self._warmup_browser()
        page = self.browser_context.new_page()
        try:
            print(f"[INFO] Browser fallback: GET {url}")
            # Navegar directamente a la URL de la API para que Cloudflare vea la navegación completa
            page.goto(url, wait_until="networkidle", timeout=REQUEST_TIMEOUT * 1000)
            # El contenido JSON está en el body del <pre> tag o directamente en el texto
            content = page.content()
            # Extraer JSON del HTML (SofaScore devuelve JSON envuelto en <pre> o texto plano)
            import re
            json_match = re.search(r'<pre[^>]*>(.*?)</pre>', content, re.DOTALL)
            if json_match:
                json_text = json_match.group(1)
            else:
                # Intentar encontrar JSON en el texto plano
                json_text = content.strip()
            
            # Parsear JSON
            data = json.loads(json_text)
            return data
        except Exception as e:
            print(f"[ERROR] Browser fallback error: {e}")
            return None
        finally:
            page.close()

    def _make_request(self, url: str) -> Optional[Dict[str, Any]]:
        """Hace request con curl_cffi, rotando perfiles y usando browser fallback."""
        full_url = url if url.startswith("http") else f"{SOFASCORE_API}{url}"

        # Browser-first mode: ir directo a Playwright
        if browser_first_active():
            print(f"[INFO] Browser-first mode activo: {full_url}")
            data = self._fetch_via_browser(full_url)
            if data is not None:
                sleep_with_jitter(1.0, 3.0)
                return data
            # Si browser falla, intenta curl abajo

        last_exception = None
        for attempt in range(MAX_RETRIES):
            profile = self._get_next_profile()
            self.tried_profiles.append(profile)

            try:
                headers = get_request_headers()
                print(f"[DEBUG] Attempt {attempt+1}/{MAX_RETRIES} profile={profile}: {full_url}")

                response = cffi_requests.get(
                    full_url,
                    headers=headers,
                    timeout=REQUEST_TIMEOUT,
                    impersonate=profile,
                )

                # Challenge detectado -> rotar perfil
                if is_challenged(response):
                    print(f"[WARN] Challenge detectado con profile={profile}")
                    if len(self.tried_profiles) < MAX_PROFILE_SWAPS:
                        continue  # probar siguiente perfil
                    # Demasiados swaps -> browser fallback
                    print("[INFO] Demasiados profile swaps, activando browser fallback...")
                    mark_browser_first()
                    data = self._fetch_via_browser(full_url)
                    if data is not None:
                        return data
                    # Browser falló, seguir reintentando con curl
                    self._reset_profile_rotation()
                    continue

                # Rate limit
                if response.status_code in (429, 503):
                    wait = min(MAX_DELAY, BASE_DELAY * (2 ** attempt) + random.uniform(0, 5))
                    print(f"[WARN] Rate limited ({response.status_code}), esperando {wait:.1f}s...")
                    time.sleep(wait)
                    continue

                # Forbidden sin challenge - después de varios intentos, usar browser fallback
                if response.status_code == 403:
                    print(f"[WARN] 403 Forbidden (attempt {attempt+1}/{MAX_RETRIES}, profile={profile})")
                    # Si ya probamos varios perfiles, activar browser fallback
                    if len(self.tried_profiles) >= MAX_PROFILE_SWAPS:
                        print("[INFO] Múltiples 403s, activando browser fallback...")
                        mark_browser_first()
                        data = self._fetch_via_browser(full_url)
                        if data is not None:
                            return data
                        self._reset_profile_rotation()
                    wait = min(MAX_DELAY, 10 * (2 ** attempt))
                    print(f"[WARN] Esperando {wait:.1f}s antes de reintentar...")
                    time.sleep(wait)
                    continue

                # Not found
                if response.status_code == 404:
                    print(f"[INFO] 404 Not Found: {full_url}")
                    return None

                # Otros errores HTTP
                if response.status_code >= 400:
                    if attempt == MAX_RETRIES - 1:
                        raise RuntimeError(f"HTTP {response.status_code}: {response.reason}")
                    time.sleep(BASE_DELAY * (2 ** attempt))
                    continue

                # Éxito
                data = response.json()
                sleep_with_jitter(0.5, 2.0)
                return data

            except Exception as e:
                last_exception = e
                if "curl: (7)" in str(e) or "Failed to connect" in str(e):
                    print(f"[ERROR] Error de conexión/proxy: {e}")
                else:
                    print(f"[ERROR] Request error: {e}")
                if attempt == MAX_RETRIES - 1:
                    break
                time.sleep(BASE_DELAY * (2 ** attempt))

        # Todos los intentos fallaron
        if last_exception:
            raise last_exception
        return None

    def close(self) -> None:
        """Cierra recursos de Playwright."""
        if self.browser_context:
            self.browser_context.close()
            self.browser_context = None
        if self._browser_playwright:
            self._browser_playwright.stop()
            self._browser_playwright = None

    # ===== Endpoints de datos =====

    def get_standings(self) -> Optional[Dict[str, Any]]:
        """Clasificación de LaLiga 26/27 (incluye equipos participantes)."""
        url = f"/sport/football/standings-round/{TEMPORADA_ID}/round/1"
        return self._make_request(url)

    def get_team_players(self, team_id: int) -> Optional[Dict[str, Any]]:
        """Jugadores de un equipo."""
        url = f"/sport/football/team/{team_id}/players"
        return self._make_request(url)

    def get_match_lineups(self, match_id: int) -> Optional[Dict[str, Any]]:
        """Alineaciones y estadísticas de jugadores de un partido."""
        url = f"/event/{match_id}/lineups"
        return self._make_request(url)

    def get_season_schedule(self, season_id: int, round_num: int) -> Optional[Dict[str, Any]]:
        """Partidos de una jornada específica."""
        url = f"/sport/football/standings-round/{season_id}/round/{round_num}"
        return self._make_request(url)

    def get_tournament_seasons(self, tournament_id: int) -> Optional[Dict[str, Any]]:
        """Temporadas de un torneo."""
        url = f"/unique-tournament/{tournament_id}/seasons"
        return self._make_request(url)


def save_json(data: Any, filepath: Path) -> bool:
    """Guarda JSON solo si el contenido cambió."""
    filepath.parent.mkdir(parents=True, exist_ok=True)
    new_content = json.dumps(data, ensure_ascii=False, indent=2, sort_keys=True)

    if filepath.exists():
        old_content = filepath.read_text(encoding="utf-8")
        if old_content == new_content:
            print(f"[SKIP] Sin cambios: {filepath}")
            return False

    filepath.write_text(new_content, encoding="utf-8")
    print(f"[OK] Guardado: {filepath}")
    return True


def download_teams(downloader: SofaScoreDownloader, output_dir: Path) -> bool:
    """Descarga equipos de LaLiga 26/27."""
    print("\n=== DESCARGANDO EQUIPOS ===")
    data = downloader.get_standings()
    if not data:
        print("[ERROR] No se pudo obtener clasificación")
        return False

    teams = []
    for block in data.get("standings", []) or []:
        for row in block.get("rows", []) if isinstance(block, dict) else []:
            team = row.get("team")
            if isinstance(team, dict):
                teams.append({
                    "id": team.get("id"),
                    "name": team.get("name", ""),
                    "short_name": team.get("shortName", ""),
                    "slug": team.get("slug", ""),
                    "crest_url": f"https://api.sofascore.com/api/v1/team/{team.get('id')}/logo",
                })

    return save_json({"teams": teams, "count": len(teams)}, output_dir / "teams.json")


def download_players(downloader: SofaScoreDownloader, output_dir: Path) -> bool:
    """Descarga jugadores de todos los equipos de LaLiga."""
    print("\n=== DESCARGANDO JUGADORES ===")

    # Primero obtener equipos
    teams_file = output_dir / "teams.json"
    if not teams_file.exists():
        print("[ERROR] Falta teams.json, ejecuta --mode teams primero")
        return False

    teams_data = json.loads(teams_file.read_text(encoding="utf-8"))
    teams = teams_data.get("teams", [])

    all_players = []
    for team in teams:
        team_id = team.get("id")
        team_name = team.get("name", "")
        print(f"  [INFO] Equipo: {team_name} (id={team_id})")

        data = downloader.get_team_players(team_id)
        if not data:
            print(f"  [WARN] Sin datos para {team_name}")
            continue

        players = data.get("players", [])
        for p in players:
            all_players.append({
                "id": p.get("id"),
                "name": p.get("name", ""),
                "short_name": p.get("shortName", ""),
                "position": p.get("position", ""),
                "age": p.get("age"),
                "nationality": p.get("nationality", {}).get("name", "") if isinstance(p.get("nationality"), dict) else "",
                "club_id": team_id,
                "club_name": team_name,
                "photo_url": f"https://api.sofascore.com/api/v1/player/{p.get('id')}/photo",
            })
        sleep_with_jitter(0.3, 1.0)

    return save_json({"players": all_players, "count": len(all_players)}, output_dir / "players.json")


def download_fixtures(downloader: SofaScoreDownloader, output_dir: Path) -> bool:
    """Descarga calendario completo de LaLiga 26/27 (38 jornadas)."""
    print("\n=== DESCARGANDO CALENDARIO (FIXTURES) ===")

    all_matches = []
    for round_num in range(1, 39):
        print(f"  [INFO] Jornada {round_num}/38")
        data = downloader.get_season_schedule(TEMPORADA_ID, round_num)
        if not data:
            print(f"  [WARN] Sin datos para jornada {round_num}")
            continue

        matches = data.get("matches", data.get("events", []))
        for match in matches:
            match_id = match.get("id") or match.get("evento_id")
            if not match_id:
                continue

            home = match.get("home", {})
            away = match.get("away", {})
            home_score = match.get("homeScore", {}).get("current", 0) if isinstance(match.get("homeScore"), dict) else 0
            away_score = match.get("awayScore", {}).get("current", 0) if isinstance(match.get("awayScore"), dict) else 0

            all_matches.append({
                "evento_id": match_id,
                "temporada_id": TEMPORADA_ID,
                "matchday": round_num,
                "fecha": match.get("startTimestamp") or match.get("fecha", ""),
                "home_team_id": home.get("id") if isinstance(home, dict) else None,
                "away_team_id": away.get("id") if isinstance(away, dict) else None,
                "home_goals": home_score,
                "away_goals": away_score,
                "status": match.get("status", {}).get("description", "SCHEDULED") if isinstance(match.get("status"), dict) else match.get("status", "SCHEDULED"),
            })
        sleep_with_jitter(0.5, 1.5)

    return save_json({"matches": all_matches, "count": len(all_matches)}, output_dir / "fixtures.json")


def download_match_stats(downloader: SofaScoreDownloader, output_dir: Path, match_id: int) -> bool:
    """Descarga estadísticas de jugadores de un partido específico."""
    print(f"\n=== DESCARGANDO STATS PARTIDO {match_id} ===")
    data = downloader.get_match_lineups(match_id)
    if not data:
        print("[ERROR] No se pudieron obtener alineaciones")
        return False

    player_stats = {}
    for side in ("home", "away"):
        team_data = data.get(side, {})
        for player in team_data.get("players", []) or []:
            pid = player.get("player", {}).get("id") or player.get("playerId")
            if not pid:
                continue

            stats = player.get("statistics") or {}

            def s(key, default=0):
                v = stats.get(key, default)
                return v if v is not None else default

            def s_any(*keys, default=0):
                for k in keys:
                    if stats.get(k) is not None:
                        return stats[k]
                return default

            player_stats[pid] = {
                "player_id": pid,
                "match_id": match_id,
                "team_side": side,
                "rating": s("rating"),
                "goals": s("goals"),
                "assists": s_any("goalAssist", "assists"),
                "yellow_cards": s_any("yellowCards", "yellowCard"),
                "red_cards": s_any("redCards", "redCard"),
                "minutes_played": s("minutesPlayed"),
                "position": player.get("position") or stats.get("position", ""),
                "shots_on_target": s_any("onTargetScoringAttempt", "shotsOnTarget"),
                "key_passes": s_any("keyPass", "keyPasses"),
                "tackles_won": s_any("wonTackle", "tacklesWon"),
                "interceptions": s("interceptionWon"),
                "clearances": s("totalClearance"),
                "saves": s("saves"),
                "aerials_won": s_any("aerialWon", "aerialsWon"),
                "dribbles_completed": s_any("dribbleWon", "dribblesCompleted"),
                "ball_recovery": s("ballRecovery"),
                "penalties_saved": s("penaltiesSaved"),
                "own_goals": s("ownGoals"),
                "fouls_committed": s_any("fouls", "foulsCommitted"),
                "fouls_suffered": s_any("wasFouled", "foulsSuffered"),
                "blocked_scoring_attempt": s("blockedScoringAttempt"),
                "raw_stats": stats,
            }

    return save_json({"match_id": match_id, "player_stats": player_stats}, output_dir / f"match_{match_id}_stats.json")


def main() -> int:
    parser = argparse.ArgumentParser(description="Descargador de datos SofaScore para Gurutze Fantasy")
    parser.add_argument("--output-dir", default="data/sofascore", help="Directorio de salida para JSONs")
    parser.add_argument("--mode", choices=["all", "teams", "players", "fixtures", "stats"],
                        default="all", help="Qué descargar")
    parser.add_argument("--match-id", type=int, help="ID de partido para mode=stats")
    parser.add_argument("--no-browser", action="store_true", help="Desactivar fallback Playwright")
    args = parser.parse_args()

    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    print("=" * 60)
    print("SOFASCORE DATA DOWNLOADER - Gurutze Fantasy")
    print(f"Output: {output_dir.absolute()}")
    print(f"Mode: {args.mode}")
    print("=" * 60)

    downloader = SofaScoreDownloader(use_browser_fallback=not args.no_browser)

    try:
        changed = False

        if args.mode in ("all", "teams"):
            changed |= download_teams(downloader, output_dir)

        if args.mode in ("all", "players"):
            changed |= download_players(downloader, output_dir)

        if args.mode in ("all", "fixtures"):
            changed |= download_fixtures(downloader, output_dir)

        if args.mode == "stats":
            if not args.match_id:
                print("[ERROR] --match-id requerido para mode=stats")
                return 1
            changed |= download_match_stats(downloader, output_dir, args.match_id)

        if args.mode == "all":
            print("\n=== DESCARGA COMPLETA FINALIZADA ===")
        else:
            print(f"\n=== MODO {args.mode.upper()} FINALIZADO ===")

        if changed:
            print("[INFO] Hay archivos nuevos/modificados")
        else:
            print("[INFO] Sin cambios en archivos")

        return 0

    except KeyboardInterrupt:
        print("\n[INTERRUPT] Cancelado por usuario")
        return 130
    except Exception as e:
        print(f"\n[ERROR] {e}")
        import traceback
        traceback.print_exc()
        return 1
    finally:
        downloader.close()


if __name__ == "__main__":
    sys.exit(main())