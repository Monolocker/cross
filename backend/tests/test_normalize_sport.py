"""sport / competition on GET /markets items (M2d), from Hyperliquid's spec.

The raw outcomes and questions below copy the descriptions of real live
markets on 2026-12-04 (ids 53181, 1488 and 56922), trimmed to the keys
that matter. No test makes a network call.

Run from backend/:  python -m unittest discover -s tests
"""

import unittest
from typing import Any

from app.services.normalize import MarketData, normalize_markets

SIDES = [{"name": "Yes"}, {"name": "No"}]


def outcome(outcome_id: int, name: str, description: str) -> dict[str, Any]:
    return {
        "outcome": outcome_id,
        "name": name,
        "description": description,
        "sideSpecs": SIDES,
    }


def by_id(meta: dict[str, Any]) -> dict[str, Any]:
    return {m.id: m for m in normalize_markets(MarketData(meta=meta))}


class SportFieldTests(unittest.TestCase):
    def test_sport_from_outcome_own_spec(self) -> None:
        # Market 53181: a contest winner carries sport/competition itself.
        markets = by_id({"outcomes": [outcome(
            53181,
            "template:sportsContestWinner",
            "sport:Football|competition:NFL|participant:Kansas City Chiefs"
            "|time:20261207-0120",
        )]})
        market = markets["53181"]
        self.assertEqual(market.sport, "Football")
        self.assertEqual(market.competition, "NFL")
        dumped = market.model_dump(by_alias=True)
        self.assertEqual(dumped["sport"], "Football")
        self.assertEqual(dumped["competition"], "NFL")

    def test_sport_inherited_from_question_spec(self) -> None:
        # Market 1488 (Buffalo Bills) and 56922 (FC Barcelona): the outcome
        # names only its participant; the question carries the sport.
        meta = {
            "outcomes": [
                outcome(1488, "participant:Buffalo Bills", "participant:Buffalo Bills"),
                outcome(56922, "participant:FC Barcelona", "participant:FC Barcelona"),
            ],
            "questions": [
                {
                    "question": 100,
                    "name": "template:tournamentWinner",
                    "description": "sport:football|competition: USA National Football"
                    " League (NFL) |season:2027",
                    "namedOutcomes": [1488],
                    "fallbackOutcome": None,
                },
                {
                    "question": 200,
                    "name": "template:tournamentWinner",
                    "description": "sport:Soccer|competition:Spanish La Liga",
                    "namedOutcomes": [56922],
                    "fallbackOutcome": None,
                },
            ],
        }
        markets = by_id(meta)
        # Casing passed through as written; whitespace trimmed.
        self.assertEqual(markets["1488"].sport, "football")
        self.assertEqual(
            markets["1488"].competition, "USA National Football League (NFL)"
        )
        self.assertEqual(markets["56922"].sport, "Soccer")
        self.assertEqual(markets["56922"].competition, "Spanish La Liga")

    def test_outcome_spec_wins_over_question_spec(self) -> None:
        meta = {
            "outcomes": [outcome(7, "participant:Team A", "competition:CS2: PGL Major Singapore S3")],
            "questions": [{
                "question": 1,
                "name": "q",
                "description": "sport:eSports|competition:CS2",
                "namedOutcomes": [7],
            }],
        }
        market = by_id(meta)["7"]
        self.assertEqual(market.sport, "eSports")
        self.assertEqual(market.competition, "CS2: PGL Major Singapore S3")

    def test_none_for_price_market(self) -> None:
        markets = by_id({"outcomes": [outcome(
            9, "template:binaryPrice", "perp:BTC|threshold:100000|time:20261231-0000",
        )]})
        market = markets["9"]
        self.assertEqual(market.underlying, "BTC")
        self.assertIsNone(market.sport)
        self.assertIsNone(market.competition)

    def test_empty_value_is_none(self) -> None:
        market = by_id({"outcomes": [outcome(5, "x", "sport: |competition:")]})["5"]
        self.assertIsNone(market.sport)
        self.assertIsNone(market.competition)


if __name__ == "__main__":
    unittest.main()
