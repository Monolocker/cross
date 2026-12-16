"""GET /markets/{id}/execution with the `side` parameter (M3b).

No test makes a network call: a fake snapshot, fake venue clients and a
fake link store are put on app.state, and TestClient is used without
`with`, so the app's lifespan (real clients, sweeper) never starts.

Run from backend/:  python -m unittest discover -s tests   (or pytest)
"""

import unittest
from datetime import datetime, timezone
from types import SimpleNamespace

from fastapi.testclient import TestClient

from app import main
from app.models.venue import VenueLink
from app.services.kalshi import kalshi_levels
from app.services.polymarket import is_yes_no_market, no_token_id, yes_token_id

MARKET_ID = "7"
NOW = datetime(2026, 12, 5, tzinfo=timezone.utc)


class FakeSnapshot:
    """Just what /execution reads: the market list and its raw entries."""

    def __init__(self) -> None:
        self.markets = [
            SimpleNamespace(
                id=MARKET_ID, question="Will the Bills win?", event_at=NOW, resolves_by=None
            )
        ]
        self.raw_by_id = {MARKET_ID: {"deployerFeeScale": "0"}}

    def is_fresh(self) -> bool:
        return True


def hl_level(price: float, size: float) -> dict:
    return {"px": str(price), "sz": str(size), "n": 1}


class FakeHyperliquid:
    """Side 0 (#70) and side 1 (#71) have clearly different books."""

    BOOKS = {
        "#70": {"bids": [hl_level(0.60, 1000)], "asks": [hl_level(0.62, 1000)]},
        "#71": {"bids": [hl_level(0.38, 1000)], "asks": [hl_level(0.40, 300), hl_level(0.42, 1000)]},
    }

    def __init__(self) -> None:
        self.coins: list[str] = []

    async def fetch_l2_book(self, coin: str) -> dict:
        self.coins.append(coin)
        book = self.BOOKS[coin]
        return {"coin": coin, "time": 1_764_892_800_000, "levels": [book["bids"], book["asks"]]}

    async def fetch_user_fees(self, address: str) -> dict:
        return {"userSpotCrossRate": "0.0007"}


class FakePolymarket:
    def __init__(self, markets: dict[str, dict]) -> None:
        self.markets = markets
        self.tokens: list[str] = []

    async def fetch_market(self, external_id: str) -> dict | None:
        return self.markets.get(external_id)

    async def fetch_book(self, token: str) -> dict:
        self.tokens.append(token)
        books = {
            "yes-tok": {"asks": [{"price": "0.63", "size": "1000"}],
                        "bids": [{"price": "0.61", "size": "1000"}]},
            "no-tok": {"asks": [{"price": "0.39", "size": "1000"}],
                       "bids": [{"price": "0.37", "size": "1000"}]},
        }
        return {**books[token], "timestamp": "1764892800000"}


class FakeKalshi:
    # Best LAST, as Kalshi sends them.
    BOOK = {
        "yes_dollars": [["0.55", "100"], ["0.58", "200"]],
        "no_dollars": [["0.36", "100"], ["0.40", "500"]],
    }

    async def fetch_market(self, ticker: str) -> dict | None:
        if ticker == "KXGONE-1":
            return None
        return {"ticker": ticker, "title": "Bills win", "status": "active"}

    async def fetch_orderbook(self, ticker: str) -> dict:
        return self.BOOK

    async def fetch_series_info(self, series_ticker: str) -> dict:
        return {"fee_type": "quadratic", "fee_multiplier": 1}


class FakeLinkStore:
    def __init__(self, links: list[VenueLink]) -> None:
        self.links = links

    def links_for_market(self, market_id: str) -> list[VenueLink]:
        return [link for link in self.links if link.market_id == market_id]


def link(link_id: int, venue: str, external_id: str, match_level: str) -> VenueLink:
    return VenueLink(id=link_id, market_id=MARKET_ID, venue=venue, external_id=external_id,
                     match_level=match_level, note="", created_at=NOW)


YES_NO_MARKET = {
    "question": "Will the Bills win?",
    "outcomes": '["Yes", "No"]',
    "clobTokenIds": '["yes-tok", "no-tok"]',
}
TEAMS_MARKET = {
    "question": "Bills vs. Chiefs",
    "outcomes": '["Bills", "Chiefs"]',
    "clobTokenIds": '["yes-tok", "no-tok"]',
}
ONE_TOKEN_MARKET = {
    "question": "Will the Bills win?",
    "outcomes": '["Yes", "No"]',
    "clobTokenIds": '["yes-tok"]',
}


class ExecutionSideTests(unittest.TestCase):
    def setUp(self) -> None:
        self.hl = FakeHyperliquid()
        self.poly = FakePolymarket({
            "pm-yesno": YES_NO_MARKET,
            "pm-teams": TEAMS_MARKET,
            "pm-onetoken": ONE_TOKEN_MARKET,
        })
        state = main.app.state
        state.snapshot = FakeSnapshot()
        state.hyperliquid = self.hl
        state.polymarket = self.poly
        state.kalshi = FakeKalshi()
        state.books = {}
        state.execution_cache = {}
        self.set_links([])
        self.client = TestClient(main.app)

    def set_links(self, links: list[VenueLink]) -> None:
        main.app.state.link_store = FakeLinkStore(links)

    def get(self, query: str) -> dict:
        response = self.client.get(f"/markets/{MARKET_ID}/execution?{query}")
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def row(self, body: dict, venue: str) -> dict:
        return next(v for v in body["venues"] if v["venue"] == venue)

    # --- Hyperliquid -------------------------------------------------

    def test_default_is_side_0_and_unchanged(self) -> None:
        body = self.get("size=500")
        self.assertEqual(body["side"], 0)
        self.assertEqual(list(body), ["marketId", "size", "side", "settlesAt", "assumptions", "venues"])
        self.assertEqual(body["assumptions"][0],
                         "Buying the outcome's Yes side by crossing the book now (taker orders).")
        self.assertEqual(self.hl.coins, ["#70"])
        hl = self.row(body, "hyperliquid")
        self.assertEqual(hl["bestAsk"], 0.62)
        self.assertEqual(hl["averagePrice"], 0.62)
        self.assertEqual(hl["filled"], 500)
        # Explicit side=0 is the same response.
        self.assertEqual(self.get("size=500&side=0"), body)

    def test_side_1_walks_the_side_1_book(self) -> None:
        body = self.get("size=500&side=1")
        self.assertEqual(body["side"], 1)
        self.assertEqual(body["assumptions"][0],
                         "Buying the outcome's No side by crossing the book now (taker orders).")
        self.assertEqual(self.hl.coins, ["#71"])
        hl = self.row(body, "hyperliquid")
        self.assertIsNone(hl["error"])
        self.assertEqual(hl["bestAsk"], 0.40)
        self.assertEqual(hl["mid"], 0.39)
        # 300 at 0.40 + 200 at 0.42
        self.assertAlmostEqual(hl["averagePrice"], (300 * 0.40 + 200 * 0.42) / 500)
        self.assertEqual(hl["feeNow"], 0)
        self.assertAlmostEqual(hl["feeIfWins"], 0.0007 * 500)

    def test_invalid_side_is_422(self) -> None:
        for side in ("2", "-1", "no"):
            response = self.client.get(f"/markets/{MARKET_ID}/execution?size=500&side={side}")
            self.assertEqual(response.status_code, 422, side)

    # --- Polymarket --------------------------------------------------

    def test_polymarket_side_0_uses_yes_token(self) -> None:
        self.set_links([link(1, "polymarket", "pm-teams", "comparable")])
        row = self.row(self.get("size=500"), "polymarket")
        self.assertIsNone(row["error"])
        self.assertEqual(row["bestAsk"], 0.63)
        self.assertEqual(self.poly.tokens, ["yes-tok"])

    def test_polymarket_side_1_uses_no_token(self) -> None:
        self.set_links([link(1, "polymarket", "pm-yesno", "comparable")])
        row = self.row(self.get("size=500&side=1"), "polymarket")
        self.assertIsNone(row["error"])
        self.assertEqual(row["bestAsk"], 0.39)
        self.assertEqual(row["mid"], 0.38)
        self.assertEqual(self.poly.tokens, ["no-tok"])

    def test_polymarket_side_1_identical_named_outcomes_is_priced(self) -> None:
        self.set_links([link(1, "polymarket", "pm-teams", "identical")])
        row = self.row(self.get("size=500&side=1"), "polymarket")
        self.assertIsNone(row["error"])
        self.assertEqual(row["bestAsk"], 0.39)

    def test_polymarket_side_1_comparable_named_outcomes_is_error_row(self) -> None:
        self.set_links([link(1, "polymarket", "pm-teams", "comparable")])
        body = self.get("size=500&side=1")
        row = self.row(body, "polymarket")
        self.assertEqual(row["error"], main.NO_SIDE_UNAVAILABLE)
        self.assertEqual(row["externalId"], "pm-teams")
        self.assertEqual(self.poly.tokens, [])  # never fetched a book
        self.assertIsNone(self.row(body, "hyperliquid")["error"])

    def set_game(self, flipped: bool) -> None:
        game = main.app.state.snapshot.markets[0]
        game.competition = "NFL"
        game.parent = None
        game.question = "NFL Regular Season: Philadelphia Eagles v Seattle Seahawks"
        game.sides = [SimpleNamespace(label="PHI"), SimpleNamespace(label="SEA")]
        self.poly.markets["pm-game"] = {
            **TEAMS_MARKET, "question": "Eagles vs. Seahawks", "sportsMarketType": "moneyline",
            "gameStartTime": NOW.isoformat(),
            "outcomes": ["Seahawks", "Eagles"] if flipped else ["Eagles", "Seahawks"],
        }
        pm = link(1, "polymarket", "pm-game", "comparable")
        pm.flipped = flipped
        pm.source = "auto"
        self.set_links([pm, link(2, "kalshi", "KXGAME-1", "comparable")])

    def test_team_switch_prices_both_tokens_on_the_same_links(self) -> None:
        for flipped in (True, False):
            with self.subTest(flipped=flipped):
                main.app.state.execution_cache = {}
                self.set_game(flipped)
                for side in (0, 1, 0):
                    result = self.get(f"size=500&side={side}")
                    self.assertEqual(len(result["venues"]), 3)
                    self.assertTrue(all(v["error"] is None for v in result["venues"]))
                    pm = self.row(result, "polymarket")
                    self.assertEqual(pm["externalId"], "pm-game")
                    self.assertEqual(pm["matchLevel"], "comparable")
                    self.assertEqual(pm["bestAsk"], 0.39 if side ^ flipped else 0.63)

    def test_unverified_opponent_is_never_priced(self) -> None:
        for change in (
            {"outcomes": ["Eagles", "Bills"]}, {"outcomes": ["Seahawks", "Eagles"]},
            {"gameStartTime": "2025-01-01T00:00:00Z"}, {"sportsMarketType": "spread"},
            {"clobTokenIds": ["yes-tok"]}, {"clobTokenIds": ["yes-tok", "yes-tok"]},
        ):
            with self.subTest(change=change):
                main.app.state.execution_cache = {}
                self.set_game(False)
                self.poly.markets["pm-game"].update(change)
                row = self.row(self.get("size=500&side=1"), "polymarket")
                self.assertEqual(row["error"], main.NO_SIDE_UNAVAILABLE)
                self.assertEqual(self.poly.tokens, [])

    def test_polymarket_side_1_missing_no_token_is_error_row(self) -> None:
        self.set_links([link(1, "polymarket", "pm-onetoken", "identical")])
        row = self.row(self.get("size=500&side=1"), "polymarket")
        self.assertEqual(row["error"], main.NO_SIDE_UNAVAILABLE)

    # --- Kalshi ------------------------------------------------------

    def test_kalshi_side_0_unchanged(self) -> None:
        self.set_links([link(2, "kalshi", "KXNFLGAME-26DEC07BUFKC-BUF", "identical")])
        row = self.row(self.get("size=100"), "kalshi")
        self.assertIsNone(row["error"])
        self.assertEqual(row["bestAsk"], 0.60)  # 1 - best No bid 0.40
        self.assertEqual(row["mid"], 0.59)  # best Yes bid 0.58

    def test_kalshi_side_1_uses_no_side(self) -> None:
        self.set_links([link(2, "kalshi", "KXNFLGAME-26DEC07BUFKC-BUF", "identical")])
        row = self.row(self.get("size=300&side=1"), "kalshi")
        self.assertIsNone(row["error"])
        self.assertEqual(row["bestAsk"], 0.42)  # 1 - best Yes bid 0.58
        self.assertAlmostEqual(row["mid"], 0.41)  # best No bid 0.40
        # 200 at 0.42 + 100 at 0.45
        self.assertAlmostEqual(row["averagePrice"], (200 * 0.42 + 100 * 0.45) / 300)

    def test_kalshi_side_1_failure_is_error_row(self) -> None:
        self.set_links([link(2, "kalshi", "KXGONE-1", "identical")])
        body = self.get("size=100&side=1")
        row = self.row(body, "kalshi")
        self.assertEqual(row["error"], "Market no longer listed on Kalshi")
        self.assertEqual(body["side"], 1)


class VenueHelperTests(unittest.TestCase):
    def test_kalshi_levels_sides(self) -> None:
        yes_asks, yes_bids = kalshi_levels(FakeKalshi.BOOK)
        self.assertEqual(yes_asks, [(0.6, 500), (0.64, 100)])
        self.assertEqual(yes_bids, [(0.58, 200), (0.55, 100)])
        no_asks, no_bids = kalshi_levels(FakeKalshi.BOOK, 1)
        self.assertEqual(no_asks, [(0.42, 200), (0.45, 100)])
        self.assertEqual(no_bids, [(0.40, 500), (0.36, 100)])

    def test_polymarket_tokens(self) -> None:
        self.assertEqual(yes_token_id(YES_NO_MARKET), "yes-tok")
        self.assertEqual(no_token_id(YES_NO_MARKET), "no-tok")
        self.assertIsNone(no_token_id(ONE_TOKEN_MARKET))
        self.assertTrue(is_yes_no_market(YES_NO_MARKET))
        self.assertFalse(is_yes_no_market(TEAMS_MARKET))


if __name__ == "__main__":
    unittest.main()
