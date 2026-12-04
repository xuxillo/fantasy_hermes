"""Regresiones del refresco fantasy: datos corregidos sin cambios de marcador."""
import copy

import pytest
from characterization import WORLD, pin_default_settings
from fakes.sofascore import FakeSofaScore, SITE_ROOT
from sofascore_scraper.services.pipeline import FetchPipeline
from sofascore_scraper.services.planning import WorkItem, plan_items
from sofascore_scraper.services.query import RefreshPolicy
from sofascore_scraper.store import Ref, Scope, open_store

MID = 9100001
DETAILS = ("statistics", "lineups", "incidents")


def run(store, need="refresh", *, selection=None, items=None):
    work = items if items is not None else [WorkItem(Ref.event(MID), need, (), "football", "test")]
    return FetchPipeline(store, concurrency=1, selection=selection).run_sync(work)


@pytest.fixture
def world(tmp_path, monkeypatch):
    pin_default_settings(monkeypatch)
    monkeypatch.setenv("SOFASCORE_CLIENT__RETRIES", "1")
    fake = FakeSofaScore.from_file(WORLD)
    fake.add(f"/event/{MID}/lineups", {"home": {"players": [{"player": {"id": 101}, "statistics": {"minutesPlayed": 90, "goalAssist": 0}}]}, "away": {"players": []}})
    fake.add(f"/event/{MID}/incidents", {"incidents": [{"id": 1, "incidentType": "card", "incidentClass": "yellow"}]})
    with fake:
        store = open_store(tmp_path / "data")
        assert run(store, "full").ok == 1
        fake.reset_log()
        yield fake, store


def api(fake):
    return sorted(r.path for r in fake.requests if r.path != SITE_ROOT)


def correct(fake, store):
    new = {}
    for key in DETAILS:
        new[key] = copy.deepcopy(store.events.payload(MID, key))
    new["lineups"]["home"]["players"][0]["statistics"].update(minutesPlayed=91, goalAssist=1)
    new["incidents"]["incidents"].append({"id": 2, "incidentType": "card", "incidentClass": "red"})
    new["statistics"]["revision"] = "corrected"
    for key, body in new.items():
        fake.add(f"/event/{MID}/{key}", body)
    return new


def test_unchanged_score_refreshes_statistics_lineups_and_incidents(world):
    fake, store = world
    event = store.events.payload(MID)
    new = correct(fake, store)
    summary = run(store)
    assert summary.ok == 1 and summary.failed == 0
    assert store.events.payload(MID) == event
    assert summary.results[0].changed == {}
    for key in DETAILS:
        assert store.events.payload(MID, key) == new[key]
    assert api(fake) == sorted([f"/event/{MID}", *[f"/event/{MID}/{key}" for key in DETAILS]])
    assert len(list(store.events.states(Scope(event_ids=(MID,))))) == 1


def test_repeat_identical_details_does_not_duplicate_or_rewrite_payloads(world):
    fake, store = world
    correct(fake, store)
    first = run(store).results[0]
    assert first.ok and first.put.written
    fake.reset_log()
    second = run(store).results[0]
    assert second.ok and not second.put.written
    assert len(list(store.events.states(Scope(event_ids=(MID,))))) == 1
    assert store.changes.list(event_id=MID) == []


@pytest.mark.parametrize("failed_key", DETAILS)
def test_failed_detail_keeps_valid_copy_reports_failure_and_is_retried(world, failed_key):
    fake, store = world
    old = copy.deepcopy(store.events.payload(MID, failed_key))
    new = correct(fake, store)
    fake.fail(f"/event/{MID}/{failed_key}", 403, times=1)
    result = run(store)
    assert result.failed == 1 and result.ok == 0
    assert result.results[0].reason == "403"
    assert store.events.payload(MID, failed_key) == old
    items = plan_items(store, [MID], RefreshPolicy.current(), selection=None)
    assert len(items) == 1 and items[0].need == "refill"
    assert (failed_key, "") in items[0].slices
    fake.reset_log()
    retry = run(store, items=items)
    assert retry.ok == 1 and retry.failed == 0
    assert store.events.payload(MID, failed_key) == new[failed_key]
    assert api(fake) == sorted([f"/event/{MID}", f"/event/{MID}/{failed_key}"])


def test_refresh_respects_explicit_detail_selection(world):
    fake, store = world
    before = store.events.payload(MID, "lineups")
    new = correct(fake, store)
    assert run(store, selection=["incidents"]).ok == 1
    assert store.events.payload(MID, "lineups") == before
    assert store.events.payload(MID, "incidents") == new["incidents"]
    assert api(fake) == [f"/event/{MID}", f"/event/{MID}/incidents"]


def test_refresh_respects_configured_detail_selection(world, monkeypatch):
    from sofascore_scraper.services.planning import CONFIGURED
    fake, store = world
    monkeypatch.setenv("SOFASCORE_DEFAULTS__SLICES", '["incidents"]')
    assert run(store, selection=CONFIGURED).ok == 1
    assert api(fake) == [f"/event/{MID}", f"/event/{MID}/incidents"]


def test_failed_event_preserves_all_details_and_does_not_request_them(world):
    fake, store = world
    old = store.events.payloads(MID)
    fake.fail(f"/event/{MID}", 403, times=1)
    result = run(store)
    assert result.failed == 1
    assert store.events.payloads(MID) == old
    assert api(fake) == [f"/event/{MID}"]
