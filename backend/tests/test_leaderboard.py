"""Rank movement on the leaderboard (M7)."""

import unittest
from datetime import datetime, timezone

from app.models.leaderboard import LeaderboardRow
from app.services.leaderboard import WindowResult, build_leaderboard, ranks_by_address


def row(address: str, net: float) -> LeaderboardRow:
    return LeaderboardRow(
        address=address, net_pnl=net, gross_pnl=net, trading_pnl=net, settlement_pnl=0,
        conversion_pnl=0, fees=0, volume=0, markets=1, wins=0, losses=0,
    )


class RanksByAddressTest(unittest.TestCase):
    def test_best_first_ties_by_address(self) -> None:
        ranks = ranks_by_address([("0xc", 5.0), ("0xb", 10.0), ("0xa", 5.0)])
        self.assertEqual(ranks, {"0xb": 1, "0xa": 2, "0xc": 3})

    def test_empty(self) -> None:
        self.assertEqual(ranks_by_address([]), {})


class BuildLeaderboardTest(unittest.TestCase):
    def test_rows_carry_previous_rank(self) -> None:
        result = WindowResult(
            generated_at=datetime(2026, 12, 4, tzinfo=timezone.utc),
            window_start=None,
            traders_known=3,
            traders_pending=0,
            traders_complete=3,
            rows=[row("0xa", 30), row("0xb", 20), row("0xc", 10)],
            previous_ranks={"0xa": 2, "0xb": 1},
            movement_since=1_764_720_000_000,
        )
        board = build_leaderboard(result, "7d", 10)
        self.assertEqual([r.previous_rank for r in board.rows], [2, 1, None])
        self.assertIsNotNone(board.movement_since)
        dumped = board.model_dump(by_alias=True)
        self.assertEqual(dumped["rows"][0]["previousRank"], 2)
        self.assertIn("movementSince", dumped)


if __name__ == "__main__":
    unittest.main()
