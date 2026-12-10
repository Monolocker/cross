"""The close-date check (M5 extension) and Kalshi's expected close time.

Run from backend/:  python -m unittest discover -s tests
"""

import json
import re
import unittest
from datetime import datetime
from pathlib import Path

from app.services.kalshi import closes_at, kalshi_quote
from app.services.linking_rules import CLOSE_GAP_DAYS, close_gap

LINKING_TS = Path(__file__).parents[2] / "frontend" / "src" / "components" / "links" / "linking.ts"
FIXTURES = Path(__file__).parent / "fixtures" / "kalshi"


def at(text: str) -> datetime:
    return datetime.fromisoformat(text.replace("Z", "+00:00"))


class SameNumbersAsFrontendTest(unittest.TestCase):
    def test_thresholds_match_linking_ts(self) -> None:
        source = LINKING_TS.read_text()
        match = re.search(r"CLOSE_GAP_DAYS = \{([^}]*)\}", source)
        assert match is not None, "CLOSE_GAP_DAYS not found in linking.ts"
        frontend = {k: int(v) for k, v in re.findall(r"(\w+): (\d+)", match.group(1))}
        self.assertEqual(frontend, CLOSE_GAP_DAYS)


class CloseGapTest(unittest.TestCase):
    event = at("2026-12-07T18:00:00Z")
    deadline = at("2027-03-07T18:00:00Z")

    def test_same_day_passes(self) -> None:
        self.assertIsNone(close_gap(self.event, self.deadline, at("2026-12-07T21:00:00Z")))

    def test_before_the_event(self) -> None:
        gap = close_gap(self.event, self.deadline, at("2026-12-04T18:00:00Z"))
        self.assertEqual((gap.relation, gap.days), ("before-event", 3))  # type: ignore[union-attr]

    def test_season_market_after_a_game(self) -> None:
        gap = close_gap(self.event, self.deadline, at("2027-02-14T23:30:00Z"))
        self.assertEqual(gap.relation, "after-event")  # type: ignore[union-attr]

    def test_after_the_deadline_without_an_event(self) -> None:
        gap = close_gap(None, self.deadline, at("2027-04-01T00:00:00Z"))
        self.assertEqual(gap.relation, "after-deadline")  # type: ignore[union-attr]
        self.assertIsNone(close_gap(None, self.deadline, at("2027-03-15T00:00:00Z")))

    def test_no_close_time(self) -> None:
        self.assertIsNone(close_gap(self.event, self.deadline, None))


class KalshiCloseTimeTest(unittest.TestCase):
    def test_expected_expiration_wins_over_the_backstop(self) -> None:
        raw = {"close_time": "2029-02-13T23:30:00Z", "expected_expiration_time": "2027-02-14T23:30:00Z"}
        self.assertEqual(closes_at(raw), at("2027-02-14T23:30:00Z"))

    def test_falls_back_to_close_time(self) -> None:
        self.assertEqual(closes_at({"close_time": "2029-02-13T23:30:00Z"}), at("2029-02-13T23:30:00Z"))
        self.assertIsNone(closes_at({}))

    def test_recorded_game_closes_at_the_final_whistle(self) -> None:
        events = json.loads((FIXTURES / "events_KXLIGUE1GAME.json").read_text())["events"]
        market = events[0]["markets"][0]
        self.assertEqual(kalshi_quote(market).closes_at, at(market["expected_expiration_time"]))


if __name__ == "__main__":
    unittest.main()
