"""
API bypass iyileştirmelerinin birim testleri.
- Profil havuzu güncellemesi
- Header çeşitlendirme (Sec-Fetch-*, Accept-Language randomization)
- WarmableAsyncSession context manager uyumu
"""

import random
from unittest.mock import AsyncMock, patch

import pytest


# ---------- IMPERSONATE_PROFILES ----------

def test_supported_preferred_profiles_are_selected():
    """Los perfiles preferidos compatibles no requieren versiones concretas de Chrome."""
    from sofascore_scraper.client import profiles
    from sofascore_scraper.client.transport import IMPERSONATE_PROFILES
    preferred = profiles._supported(profiles.WANTED)
    if preferred:
        assert IMPERSONATE_PROFILES == preferred
    else:
        assert IMPERSONATE_PROFILES == (profiles._supported(profiles.LEGACY) or list(profiles.LEGACY))


def test_profiles_have_safari_when_a_preferred_safari_is_supported():
    """Conservar Safari cuando la biblioteca instalada ofrece un perfil preferido."""
    from sofascore_scraper.client import profiles
    from sofascore_scraper.client.transport import IMPERSONATE_PROFILES
    safari = [p for p in profiles._supported(profiles.WANTED) if p.startswith("safari")]
    if not safari:
        pytest.skip("La biblioteca instalada no ofrece perfiles Safari preferidos")
    assert set(safari) <= set(IMPERSONATE_PROFILES)


def test_profiles_are_not_empty():
    """Una instalacion con pocos perfiles disponibles sigue siendo utilizable."""
    from sofascore_scraper.client.transport import IMPERSONATE_PROFILES
    assert IMPERSONATE_PROFILES


# ---------- get_request_headers ----------

def test_headers_contain_sec_fetch():
    """Sec-Fetch-* header'ları modern tarayıcı davranışını taklit eder."""
    from sofascore_scraper.client.transport import get_request_headers
    headers = get_request_headers()
    assert "Sec-Fetch-Dest" in headers
    assert headers["Sec-Fetch-Dest"] == "empty"
    assert "Sec-Fetch-Mode" in headers
    assert headers["Sec-Fetch-Mode"] == "cors"
    assert "Sec-Fetch-Site" in headers
    assert headers["Sec-Fetch-Site"] == "same-origin"


def test_headers_always_have_dynamic_xhr():
    """X-Requested-With dinamik 6 karakterlik hex hash olmalıdır."""
    from sofascore_scraper.client.transport import get_request_headers, get_sofascore_hash
    h = get_sofascore_hash()
    assert len(h) == 6
    assert all(c in "0123456789abcdef" for c in h)
    headers = get_request_headers()
    assert headers.get("X-Requested-With") == h


def test_token_injected_into_headers():
    """SOFA_CAPTCHA_TOKEN ayarlandığında X-Captcha ve Cookie eklenmeli."""
    from unittest.mock import patch
    with patch.dict("os.environ", {"SOFASCORE_CLIENT__CAPTCHA_TOKEN": "mock_jwt_token_123"}):
        from sofascore_scraper.client.transport import get_request_headers
        headers = get_request_headers()
        assert headers.get("X-Captcha") == "mock_jwt_token_123"
        assert "sofa_captcha=mock_jwt_token_123" in headers.get("Cookie", "")


def test_accept_language_randomized():
    """Accept-Language header'ı her çağrıda sabit olmamalı (rastgeleleştirilmiş)."""
    from sofascore_scraper.client.transport import get_request_headers
    # 20 header seti oluştur, en az 2 farklı Accept-Language değeri görmemiz lazım
    random.seed(42)
    langs = {get_request_headers()["Accept-Language"] for _ in range(20)}
    assert len(langs) >= 2, f"Accept-Language çeşitlenmiyor: {langs}"


def test_cache_control_sometimes_present():
    """Cache-Control opsiyonel olarak eklenmeli (%50 olasılık)."""
    from sofascore_scraper.client.transport import get_request_headers
    random.seed(42)
    results = [("Cache-Control" in get_request_headers()) for _ in range(30)]
    # En az bir True ve en az bir False olmalı
    assert True in results, "Cache-Control hiç eklenmiyor"
    assert False in results, "Cache-Control her zaman ekleniyor (rastgelelik yok)"



# ---------- WarmableAsyncSession ----------

def test_warmable_session_is_context_manager():
    """create_session_async() sonucu async context manager olmalı."""
    from sofascore_scraper.client.transport import create_session_async
    session_cm = create_session_async()
    assert hasattr(session_cm, "__aenter__"), "async context manager değil"
    assert hasattr(session_cm, "__aexit__"), "async context manager değil"


@pytest.mark.asyncio
async def test_warmable_session_warmup_called():
    """Warm-up fonksiyonu session açılışında çağrılmalı."""
    with patch("sofascore_scraper.client.transport._warmup_session", new_callable=AsyncMock) as mock_warmup:
        from sofascore_scraper.client.transport import create_session_async
        async with create_session_async() as session:
            assert session is not None
        mock_warmup.assert_called_once()


@pytest.mark.asyncio
async def test_warmable_session_returns_async_session():
    """Context manager'dan dönen obje curl_cffi AsyncSession olmalı."""
    from curl_cffi.requests import AsyncSession
    with patch("sofascore_scraper.client.transport._warmup_session", new_callable=AsyncMock):
        from sofascore_scraper.client.transport import create_session_async
        async with create_session_async() as session:
            assert isinstance(session, AsyncSession)
