"""GET /sparklines (M2b): downsampled 7-day series from our own recordings.

Every test uses a temporary SQLite file, never backend/data, and no test
makes a network call: the endpoint tests put a fake snapshot in place, so
get_snapshot never asks Hyperliquid.

Run from backend/:  python -m unittest discover -s tests
"""

import tempfile
import time
import unittest
from contextlib import closing
from pathlib import Path

from fastapi.testclient import TestClient

from app import main
from app.services.history import HistoryStore, build_sparklines, downsample_last

HOUR = 3600
# A 48-hour window cut into 48 points makes every bucket exactly one hour.
SINCE, UNTIL, POINTS = 0, 48 * HOUR, 48


class TempStore:
    """A HistoryStore on a throwaway file, with a helper to add recordings."""

    def __init__(self) -> None:
        self._dir = tempfile.TemporaryDirectory()
        self.store = HistoryStore(Path(self._dir.name) / "history.sqlite3")
        self.store.initialize()

    def add(self, market_id: str, rows: list[tuple[int, float | None, str | None]]) -> None:
        """Record (observed_at, price, quality) rows for one market."""
        with closing(self.store._connect()) as connection, connection:
            connection.execute(
                "INSERT OR IGNORE INTO markets (id, title, name, description, venue,"
                " first_seen, last_seen) VALUES (?, '', '', '', '', '', '')",
                (market_id,),
            )
            connection.executemany(
                "INSERT INTO observations (market_id, observed_at, price, quality)"
                " VALUES (?, ?, ?, ?)",
                [(market_id, t, price, quality) for t, price, quality in rows],
            )

    def close(self) -> None:
        self._dir.cleanup()


class DownsampleTests(unittest.TestCase):
    def test_keeps_last_price_per_bucket_with_its_own_time(self) -> None:
        rows = [(0, 0.10), (300, 0.11), (3300, 0.12), (HOUR, 0.20), (HOUR + 600, 0.21)]
        self.assertEqual(
            downsample_last(rows, SINCE, UNTIL, POINTS),
            [(3300, 0.12), (HOUR + 600, 0.21)],
        )

    def test_gaps_stay_gaps(self) -> None:
        # Hours 0 and 5 recorded, hours 1-4 empty: two points, nothing in between.
        rows = [(100, 0.30), (5 * HOUR + 100, 0.40)]
        self.assertEqual(downsample_last(rows, SINCE, UNTIL, POINTS), rows)

    def test_at_most_points_buckets_and_edges(self) -> None:
        rows = [(t, 0.5) for t in range(SINCE, UNTIL + 1, 300)]
        thinned = downsample_last(rows, SINCE, UNTIL, POINTS)
        self.assertEqual(len(thinned), POINTS)
        # A sample exactly at `until` lands in the last bucket and wins it.
        self.assertEqual(thinned[-1][0], UNTIL)

    def test_samples_outside_window_ignored(self) -> None:
        rows = [(-300, 0.9), (100, 0.3), (HOUR + 100, 0.4), (UNTIL + 300, 0.9)]
        self.assertEqual(
            downsample_last(rows, SINCE, UNTIL, POINTS), [(100, 0.3), (HOUR + 100, 0.4)]
        )

    def test_build_omits_markets_with_fewer_than_two_points(self) -> None:
        rows = [
            ("1", 100, 0.1),
            ("1", HOUR + 100, 0.2),
            ("2", 100, 0.5),  # one recording
            ("3", 100, 0.6),  # two recordings, but in the same bucket
            ("3", 200, 0.7),
        ]
        self.assertEqual(
            build_sparklines(rows, SINCE, UNTIL, POINTS),
            {"1": [(100, 0.1), (HOUR + 100, 0.2)]},
        )


class RecentPricesTests(unittest.TestCase):
    def setUp(self) -> None:
        self.db = TempStore()

    def tearDown(self) -> None:
        self.db.close()

    def test_skips_unusable_rows(self) -> None:
        self.db.add(
            "7",
            [
                (100, 0.10, "tight"),
                (200, 0.99, "unreliable"),  # placeholder mid
                (300, 0.98, None),  # book not checked yet
                (400, None, "tight"),  # no price
                (500, 0.15, "wide"),
            ],
        )
        self.assertEqual(
            self.db.store.recent_prices(["7"], 0), [("7", 100, 0.10), ("7", 500, 0.15)]
        )

    def test_only_asked_markets_since_cutoff_in_order(self) -> None:
        self.db.add("8", [(HOUR, 0.2, "tight"), (100, 0.1, "tight")])
        self.db.add("9", [(50, 0.5, "tight"), (HOUR, 0.6, "tight")])
        self.db.add("10", [(HOUR, 0.9, "tight")])
        self.assertEqual(
            self.db.store.recent_prices(["9", "8"], 60),
            [("8", 100, 0.1), ("8", HOUR, 0.2), ("9", HOUR, 0.6)],
        )

    def test_no_ids_no_query(self) -> None:
        self.assertEqual(self.db.store.recent_prices([], 0), [])


class FakeSnapshot:
    """Just what /sparklines reads from a snapshot: the live market ids."""

    def __init__(self, live_ids: list[str]) -> None:
        self.raw_by_id = {market_id: {} for market_id in live_ids}

    def is_fresh(self) -> bool:
        return True


class EndpointTests(unittest.TestCase):
    """The route itself, against a temp database and a fake snapshot.

    TestClient used without `with` skips the app's lifespan, so no
    background task or Hyperliquid client is started.
    """

    def setUp(self) -> None:
        self.db = TempStore()
        main.app.state.history_store = self.db.store
        main.app.state.snapshot = FakeSnapshot(["11", "12", "13"])
        main.app.state.sparklines = {}
        self.client = TestClient(main.app)
        now = int(time.time())
        self.now = now
        self.db.add("11", [(now - 2 * 86400, 0.25, "tight"), (now - 600, 0.30, "wide")])
        self.db.add("12", [(now - 600, 0.50, "tight")])  # live, one recording
        self.db.add("13", [(now - 8 * 86400, 0.1, "tight"), (now - 600, 0.2, "tight")])
        self.db.add("99", [(now - 86400, 0.7, "tight"), (now - 600, 0.8, "tight")])  # settled

    def tearDown(self) -> None:
        self.db.close()

    def test_contract(self) -> None:
        response = self.client.get("/sparklines", params={"range": "7d"})
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(set(body), {"range", "points", "fetchedAt", "series"})
        self.assertEqual(body["range"], "7d")
        self.assertEqual(body["points"], 48)
        self.assertTrue(body["fetchedAt"].endswith("Z"))
        self.assertEqual(
            body["series"],
            {"11": [[self.now - 2 * 86400, 0.25], [self.now - 600, 0.30]]},
        )

    def test_non_live_and_out_of_window_excluded(self) -> None:
        series = self.client.get("/sparklines").json()["series"]
        self.assertNotIn("99", series)  # not in the snapshot
        self.assertNotIn("12", series)  # fewer than 2 points
        self.assertNotIn("13", series)  # older point is outside 7 days

    def test_other_ranges_rejected(self) -> None:
        for value in ("1d", "1w", "30d", ""):
            self.assertEqual(
                self.client.get("/sparklines", params={"range": value}).status_code, 422
            )

    def test_response_cached(self) -> None:
        first = self.client.get("/sparklines").json()
        self.db.add("12", [(self.now - HOUR * 5, 0.45, "tight")])
        self.assertEqual(self.client.get("/sparklines").json(), first)
        main.app.state.sparklines = {}
        self.assertIn("12", self.client.get("/sparklines").json()["series"])


if __name__ == "__main__":
    unittest.main()
