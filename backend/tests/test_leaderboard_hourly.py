"""Integration checks with disposable databases. No application lifespan."""

import asyncio
import sqlite3
import tempfile
import unittest
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch

from app import main
from app.services.leaderboard import WindowResult
from app.services.traders import TraderStore
from scripts.build_leaderboard import HOUR, build


def fill(t, pnl, side=0, direction="Sell", market=10):
    return dict(coin=f"#{market}{side}", time=t, dir=direction, closedPnl=pnl,
                px=0.25, sz=60, fee=0.125, feeToken="USDC")


class HourlyTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "test.sqlite3"
        self.store = TraderStore(self.path)
        self.store.initialize()
        self.store.record({"a": (4 * HOUR, 10), "b": (4 * HOUR, 2), "lagging": (4 * HOUR, 1)})
        self.store.mark_collected("a", 4 * HOUR, HOUR + 1)
        self.store.mark_collected("b", 4 * HOUR, 0)
        self.store.mark_collected("lagging", HOUR, 0)
        self.store.save_fills("a", [
            fill(HOUR, 100), fill(HOUR + 1, 5), fill(HOUR + 2, -2, 1),
            fill(2 * HOUR, -12, direction="Settlement"),
            fill(2 * HOUR + 1, 1, direction="Merge Outcome", market=12),
            fill(3 * HOUR, 0, direction="Buy", market=13),
        ])
        self.store.save_fills("b", [fill(2 * HOUR, 1), fill(3 * HOUR, 12)])
        self.store.save_fills("lagging", [fill(3 * HOUR, 40)])

    def results(self):
        return [
            (self.store.leaderboard(start, HOUR), self.store.leaderboard_net_until(start, end, HOUR))
            for start, end in [(None, 3 * HOUR + 1), (0, 3 * HOUR), (HOUR, 2 * HOUR),
                               (HOUR + 1, HOUR + 2), (HOUR + 2, 2 * HOUR + 1), (3 * HOUR, 4 * HOUR)]
        ]

    def test_exact_edges_both_sides_coverage_lag_and_direction(self):
        expected = self.results()
        build(self.path, batch=1)
        self.assertEqual(self.results(), expected)

    def test_duplicates_backfills_and_new_markets(self):
        build(self.path, batch=1)
        self.assertEqual(self.store.save_fills("a", [fill(HOUR + 1, 5)]), 0)
        additions = [fill(2 * HOUR + 3, 10), fill(2 * HOUR + 4, 5), fill(4 * HOUR, 17, market=14)]
        self.assertEqual(self.store.save_fills("a", additions), 3)
        self.assertEqual(self.store.save_fills("a", additions), 0)
        result = self.results()
        with closing(sqlite3.connect(self.path)) as db, db:
            db.execute("UPDATE leaderboard_state SET ready = 0")
        self.assertEqual(result, self.results())

    def test_interrupted_build_falls_back_and_restarts(self):
        expected = self.results()
        with patch("scripts.build_leaderboard.time.sleep", side_effect=InterruptedError):
            with self.assertRaises(InterruptedError):
                build(self.path, batch=1)
        self.assertEqual(self.results(), expected)
        build(self.path)
        self.assertEqual(self.results(), expected)

    def test_changes_behind_and_ahead_of_cursor(self):
        def concurrent_writes(_):
            self.store.save_fills("a", [fill(HOUR + 3, 4)])
            self.store.save_fills("b", [fill(3 * HOUR + 3, 4)])

        with patch("scripts.build_leaderboard.time.sleep", side_effect=concurrent_writes):
            build(self.path, batch=1)
        actual = self.results()
        with closing(sqlite3.connect(self.path)) as db, db:
            db.execute("UPDATE trader_fills SET fee = fee")
            self.assertEqual(db.execute("SELECT ready FROM leaderboard_state").fetchone(), (-1,))
        self.assertEqual(actual, self.results())


class LeaderboardCacheTests(unittest.IsolatedAsyncioTestCase):
    async def test_same_interval_shares_one_calculation_across_limits(self):
        result = WindowResult(datetime.now(timezone.utc), None, 1, 0, 1, [])
        with patch.dict(main.app.state._state, leaderboard={}, leaderboard_locks={}, trader_store=object()), \
             patch.object(main, "compute_window", return_value=result) as compute:
            await asyncio.gather(main.leaderboard("7d", 100), main.leaderboard("7d", 500))
            self.assertEqual(compute.call_count, 1)
            await main.leaderboard("24h", 100)
            self.assertEqual(compute.call_count, 2)
