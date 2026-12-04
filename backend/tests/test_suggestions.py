"""Kalshi half of the suggestion finder, against recorded Kalshi payloads.

Fixtures in tests/fixtures/kalshi were recorded on 2026-12-04 from
Kalshi's public API (GET /series, GET /events?series_ticker=...&status=
open&with_nested_markets=true), trimmed to a few events per series. The
Hyperliquid question titles and kickoff times are the real ones from that
day. No test makes a network call.

Run from backend/:  python -m unittest discover -s tests
"""

import json
import unittest
from datetime import datetime
from pathlib import Path
from typing import Any

from app.models.market import OutcomeMarket, OutcomeSide, QuestionRef
from app.services.suggestions import (
    SuggestionFinder,
    competition_key,
    kalshi_team_market,
    team_present,
)

FIXTURES = Path(__file__).parent / "fixtures" / "kalshi"


def load(name: str) -> Any:
    return json.loads((FIXTURES / name).read_text())


class FakeKalshi:
    """Serves the recorded payloads and remembers which series were asked for."""

    def __init__(self) -> None:
        self.series_calls = 0
        self.event_calls: list[str] = []

    async def fetch_series(self) -> list[dict[str, Any]]:
        self.series_calls += 1
        return load("series_football_subset.json")["series"]

    async def fetch_open_events(self, series_ticker: str) -> list[dict[str, Any]]:
        self.event_calls.append(series_ticker)
        path = FIXTURES / f"events_{series_ticker}.json"
        return json.loads(path.read_text())["events"] if path.exists() else []


class NoPolymarket:
    async def search_events(self, query: str) -> list[dict[str, Any]]:
        return []


def question(title: str, kickoff: str, labels: list[str]) -> list[OutcomeMarket]:
    """A Hyperliquid football question's members: named outcomes + fallback."""
    members = []
    for i, label in enumerate(labels + ["Fallback"]):
        members.append(OutcomeMarket(
            id=str(1000 + i),
            name="template:sportsMatch",
            question=f"{title}: {label}",
            description="",
            event_at=datetime.fromisoformat(kickoff.replace("Z", "+00:00")),
            sides=[OutcomeSide(index=0, label="Yes", coin="#0"), OutcomeSide(index=1, label="No", coin="#1")],
            parent=QuestionRef(
                id="1", title=title, role="fallback" if label == "Fallback" else "named", outcome_label=label
            ),
        ))
    return members


class KalshiSuggestionTests(unittest.IsolatedAsyncioTestCase):
    async def kalshi(self, title: str, kickoff: str, labels: list[str]):
        self.client = FakeKalshi()
        finder = SuggestionFinder(NoPolymarket(), self.client)  # type: ignore[arg-type]
        found = await finder.find(question(title, kickoff, labels))
        return next((s for s in found if s.venue == "kalshi"), None)

    def assert_pairs(self, suggestion, expected: dict[str, str]) -> None:
        self.assertIsNotNone(suggestion)
        got = {p.outcome_label: p.quote.external_id for p in suggestion.pairs}
        self.assertEqual(got, expected)
        self.assertEqual(suggestion.unmatched, ["Fallback"])

    # One test per Hyperliquid league; question ids as on 2026-12-04.

    async def test_premier_league_767(self):
        s = await self.kalshi(
            "English Premier League Matchday 14: Tottenham Hotspur v Arsenal",
            "2026-12-06T16:30:00Z", ["Tottenham Hotspur", "Arsenal", "Draw"],
        )
        self.assertEqual(s.event_title, "Tottenham vs Arsenal")
        self.assert_pairs(s, {
            "Tottenham Hotspur": "KXEPLGAME-26DEC06TOTARS-TOT",
            "Arsenal": "KXEPLGAME-26DEC06TOTARS-ARS",
            "Draw": "KXEPLGAME-26DEC06TOTARS-TIE",
        })
        self.assertEqual(self.client.event_calls, ["KXEPLGAME"])

    async def test_serie_a_777(self):
        s = await self.kalshi(
            "Italian Serie A Matchday 14: Juventus v Udinese",
            "2026-12-06T17:00:00Z", ["Juventus", "Udinese", "Draw"],
        )
        # Not "Juventus vs Monza" (Dec 14): the date window still applies.
        self.assertEqual(s.event_title, "Juventus vs Udinese")
        self.assert_pairs(s, {
            "Juventus": "KXSERIEAGAME-26DEC06JUVUDI-JUV",
            "Udinese": "KXSERIEAGAME-26DEC06JUVUDI-UDI",
            "Draw": "KXSERIEAGAME-26DEC06JUVUDI-TIE",
        })
        self.assertEqual(self.client.event_calls, ["KXSERIEAGAME"])

    async def test_bundesliga_754(self):
        s = await self.kalshi(
            "Bundesliga Matchday 12: Schalke 04 v Borussia Dortmund",
            "2026-12-06T14:30:00Z", ["Borussia Dortmund", "Schalke 04", "Draw"],
        )
        self.assertEqual(s.event_title, "Schalke vs Dortmund")
        self.assert_pairs(s, {
            "Borussia Dortmund": "KXBUNDESLIGAGAME-26DEC06SCHBVB-BVB",
            "Schalke 04": "KXBUNDESLIGAGAME-26DEC06SCHBVB-SCH",
            "Draw": "KXBUNDESLIGAGAME-26DEC06SCHBVB-TIE",
        })
        self.assertEqual(self.client.event_calls, ["KXBUNDESLIGAGAME"])

    async def test_ligue_1_750_psg_alias(self):
        s = await self.kalshi(
            "French Ligue 1 Matchday 13: Toulouse FC v Paris Saint Germain",
            "2026-12-04T19:45:00Z", ["Draw", "Paris Saint Germain", "Toulouse FC"],
        )
        self.assertEqual(s.event_title, "Toulouse vs PSG")
        self.assert_pairs(s, {
            "Paris Saint Germain": "KXLIGUE1GAME-26DEC04TFCPSG-PSG",
            "Toulouse FC": "KXLIGUE1GAME-26DEC04TFCPSG-TFC",
            "Draw": "KXLIGUE1GAME-26DEC04TFCPSG-TIE",
        })
        self.assertEqual(self.client.event_calls, ["KXLIGUE1GAME"])

    async def test_la_liga_769_bilbao_alias(self):
        s = await self.kalshi(
            "Spanish La Liga Matchday 15: Athletic Club v Real Madrid",
            "2026-12-06T15:15:00Z", ["Draw", "Athletic Club", "Real Madrid"],
        )
        self.assertEqual(s.event_title, "Bilbao vs Real Madrid")
        self.assert_pairs(s, {
            "Athletic Club": "KXLALIGAGAME-26DEC06ATHRMA-ATH",
            "Real Madrid": "KXLALIGAGAME-26DEC06ATHRMA-RMA",
            "Draw": "KXLALIGAGAME-26DEC06ATHRMA-TIE",
        })
        self.assertEqual(self.client.event_calls, ["KXLALIGAGAME"])

    async def test_champions_league(self):
        s = await self.kalshi(
            "UEFA Champions League Matchday 6: AEK Athens v Galatasaray",
            "2026-12-08T20:00:00Z", ["AEK Athens", "Galatasaray", "Draw"],
        )
        self.assert_pairs(s, {
            "AEK Athens": "KXUCLGAME-26DEC08AEKGAL-AEK",
            "Galatasaray": "KXUCLGAME-26DEC08AEKGAL-GAL",
            "Draw": "KXUCLGAME-26DEC08AEKGAL-TIE",
        })
        self.assertEqual(self.client.event_calls, ["KXUCLGAME"])

    async def test_known_competition_skips_series_list(self):
        await self.kalshi(
            "Italian Serie A Matchday 14: Juventus v Udinese",
            "2026-12-06T17:00:00Z", ["Juventus", "Udinese", "Draw"],
        )
        self.assertEqual(self.client.series_calls, 0)

    # Wrong-sport traps.

    async def test_basketball_serie_a_is_never_searched(self):
        # Kalshi's basketball "Italy Serie A Game" has "Scaligera Basket
        # Verona vs Napoli Basket" on Dec 6; a football Verona v Napoli on
        # the same day must not be matched to it.
        s = await self.kalshi(
            "Italian Serie A Matchday 14: Hellas Verona v Napoli",
            "2026-12-06T11:00:00Z", ["Hellas Verona", "Napoli", "Draw"],
        )
        self.assertIsNone(s)
        self.assertEqual(self.client.event_calls, ["KXSERIEAGAME"])

    async def test_fallback_skips_basketball_series(self):
        # An unknown competition name that shares two words with the
        # basketball series' title still never reaches it.
        s = await self.kalshi(
            "Italy Serie A Matchday 14: Hellas Verona v Napoli",
            "2026-12-06T11:00:00Z", ["Hellas Verona", "Napoli", "Draw"],
        )
        self.assertIsNone(s)
        self.assertNotIn("KXBBSERIEAGAME", self.client.event_calls)

    async def test_fallback_finds_unmapped_competition(self):
        s = await self.kalshi(
            "Turkish Super Lig Matchday 15: Basaksehir v Fenerbahce",
            "2026-12-05T16:00:00Z", ["Basaksehir", "Fenerbahce", "Draw"],
        )
        self.assertEqual(self.client.series_calls, 1)
        self.assertEqual(self.client.event_calls, ["KXSUPERLIGGAME"])
        self.assert_pairs(s, {
            "Basaksehir": "KXSUPERLIGGAME-26DEC05BASFEN-BAS",
            "Fenerbahce": "KXSUPERLIGGAME-26DEC05BASFEN-FEN",
            "Draw": "KXSUPERLIGGAME-26DEC05BASFEN-TIE",
        })

    async def test_other_kickoff_is_not_the_same_match(self):
        s = await self.kalshi(
            "Italian Serie A Matchday 14: Juventus v Udinese",
            "2026-12-20T17:00:00Z", ["Juventus", "Udinese", "Draw"],
        )
        self.assertIsNone(s)


class HelperTests(unittest.TestCase):
    def test_competition_key(self):
        self.assertEqual(competition_key("Italian  Serie A"), "italian serie a")
        self.assertEqual(competition_key("French Ligue 1"), "french ligue 1")

    def test_aliases(self):
        self.assertTrue(team_present("Toulouse vs PSG", "Paris Saint-Germain FC"))
        self.assertTrue(team_present("Bilbao vs Real Madrid", "Athletic Club"))
        self.assertTrue(team_present("Leverkusen vs M´gladbach", "Borussia Monchengladbach"))
        self.assertFalse(team_present("Toulouse vs PSG", "Paris FC"))

    def test_team_market_prefers_unambiguous_name(self):
        derby = [{"yes_sub_title": "Milan"}, {"yes_sub_title": "Inter"}, {"yes_sub_title": "Tie"}]
        self.assertEqual(kalshi_team_market(derby, "Inter Milan", ["AC Milan"])["yes_sub_title"], "Inter")
        self.assertEqual(kalshi_team_market(derby, "AC Milan", ["Inter Milan"])["yes_sub_title"], "Milan")
        manchester = [
            {"yes_sub_title": "Manchester City"}, {"yes_sub_title": "Manchester United"}, {"yes_sub_title": "Tie"},
        ]
        self.assertEqual(
            kalshi_team_market(manchester, "Manchester United", ["Manchester City"])["yes_sub_title"],
            "Manchester United",
        )


if __name__ == "__main__":
    unittest.main()
