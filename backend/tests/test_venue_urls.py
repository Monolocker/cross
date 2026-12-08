"""Venue page addresses on quotes (M5, decision 3b).

Run from backend/:  python -m unittest discover -s tests
"""

import json
import unittest
from pathlib import Path

from app.services.kalshi import kalshi_quote, kalshi_url
from app.services.polymarket import polymarket_quote, polymarket_url

FIXTURES = Path(__file__).parent / "fixtures" / "kalshi"


class PolymarketUrlTest(unittest.TestCase):
    def test_event_page_with_market_slug(self) -> None:
        raw = {"slug": "will-psg-win", "events": [{"slug": "ligue-1-tfc-psg"}]}
        self.assertEqual(polymarket_url(raw), "https://polymarket.com/event/ligue-1-tfc-psg/will-psg-win")

    def test_market_path_without_an_event(self) -> None:
        self.assertEqual(polymarket_url({"slug": "will-psg-win"}), "https://polymarket.com/market/will-psg-win")
        self.assertEqual(polymarket_url({"slug": "will-psg-win", "events": []}), "https://polymarket.com/market/will-psg-win")

    def test_none_without_a_slug(self) -> None:
        self.assertIsNone(polymarket_url({}))
        self.assertIsNone(polymarket_url({"slug": ""}))

    def test_quote_carries_it(self) -> None:
        quote = polymarket_quote({"id": "1", "question": "Q", "slug": "q", "outcomes": '["Yes", "No"]'})
        self.assertEqual(quote.url, "https://polymarket.com/market/q")
        self.assertEqual(quote.model_dump(by_alias=True)["url"], "https://polymarket.com/market/q")


class PolymarketOddSlugTest(unittest.TestCase):
    def test_odd_slugs_stay_one_path_segment(self) -> None:
        self.assertEqual(
            polymarket_url({"slug": "a b?x=1", "events": [{"slug": "../ev#t"}]}),
            "https://polymarket.com/event/..%2Fev%23t/a%20b%3Fx%3D1",
        )


class KalshiUrlTest(unittest.TestCase):
    def test_series_and_event_from_the_event_ticker(self) -> None:
        self.assertEqual(
            kalshi_url({"event_ticker": "KXLIGUE1GAME-26DEC04TFCPSG"}),
            "https://kalshi.com/markets/kxligue1game/kxligue1game/kxligue1game-26dec04tfcpsg",
        )

    def test_prefers_a_series_ticker_when_sent(self) -> None:
        self.assertEqual(
            kalshi_url({"event_ticker": "KXFED-26DEC", "series_ticker": "KXFED"}),
            "https://kalshi.com/markets/kxfed/kxfed/kxfed-26dec",
        )

    def test_none_without_an_event_ticker(self) -> None:
        self.assertIsNone(kalshi_url({}))

    def test_odd_tickers_stay_one_path_segment(self) -> None:
        url = kalshi_url({"event_ticker": "KX/A?b#c", "series_ticker": 7})
        self.assertEqual(url, "https://kalshi.com/markets/kx%2Fa%3Fb%23c/kx%2Fa%3Fb%23c/kx%2Fa%3Fb%23c")

    def test_recorded_market(self) -> None:
        events = json.loads((FIXTURES / "events_KXLIGUE1GAME.json").read_text())
        market = events["events"][0]["markets"][0]
        quote = kalshi_quote(market)
        self.assertIsNotNone(quote.url)
        assert quote.url is not None
        self.assertTrue(quote.url.startswith("https://kalshi.com/markets/kxligue1game/kxligue1game/kxligue1game-"))


if __name__ == "__main__":
    unittest.main()
