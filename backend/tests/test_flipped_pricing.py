"""Flipped links: a venue market listing the two sides the other way round.

A Polymarket game moneyline lists the away team first; Hyperliquid lists
the home team first (side 0). A flipped link prices our side 0 on the
venue market's SECOND outcome, in quotes and in execution estimates.
The Polymarket market is the recorded Patriots v Vikings moneyline
(tests/fixtures/polymarket/search_patriots_vikings.json, 2026-12-09).

Run from backend/:  python -m unittest discover -s tests
"""

import json
import unittest
from pathlib import Path
from typing import Any

from app.models.venue import flipped_quote
from app.services.kalshi import kalshi_levels, kalshi_quote
from app.services.polymarket import NoSideToken, polymarket_quote, side_token_id

FIXTURES = Path(__file__).parent / "fixtures"


def moneyline() -> dict[str, Any]:
    events = json.loads((FIXTURES / "polymarket/search_patriots_vikings.json").read_text())["events"]
    return next(m for e in events for m in e["markets"] if m["id"] == "7364484")


def tokens(raw: dict[str, Any]) -> list[str]:
    return json.loads(raw["clobTokenIds"])


class PolymarketQuoteTest(unittest.TestCase):
    def test_unflipped_prices_the_first_outcome(self) -> None:
        q = polymarket_quote(moneyline())
        self.assertEqual((q.side_label, q.bid, q.ask, q.price), ("Vikings", 0.68, 0.69, 0.685))

    def test_flipped_prices_the_second_outcome(self) -> None:
        q = polymarket_quote(moneyline(), flipped=True)
        # The Patriots token mirrors the Vikings book: ask 1 - 0.68, bid
        # 1 - 0.69; the price is Polymarket's own figure for the Patriots.
        self.assertEqual((q.side_label, q.bid, q.ask, q.price), ("Patriots", 0.31, 0.32, 0.315))
        # Everything else is the same market.
        plain = polymarket_quote(moneyline())
        self.assertEqual((q.external_id, q.title, q.url, q.closes_at), (plain.external_id, plain.title, plain.url, plain.closes_at))


class KalshiQuoteTest(unittest.TestCase):
    raw = {
        "ticker": "KXNFLGAME-26DEC13LARSF-SF",
        "title": "Los Angeles R at San Francisco Winner?",
        "yes_sub_title": "San Francisco",
        "yes_bid_dollars": "0.5500",
        "yes_bid_size_fp": "120.00",
        "yes_ask_dollars": "0.5700",
        "yes_ask_size_fp": "80.00",
        "last_price_dollars": "0.5600",
        "status": "active",
    }

    def test_flipped_prices_no(self) -> None:
        yes, no = kalshi_quote(self.raw), kalshi_quote(self.raw, flipped=True)
        self.assertEqual((yes.side_label, yes.bid, yes.ask, yes.price), ("Yes", 0.55, 0.57, 0.56))
        self.assertEqual((no.side_label, no.bid, no.ask, no.price), ("No", 0.43, 0.45, 0.44))

    def test_flipped_book_reads_the_other_side(self) -> None:
        book = {"yes_dollars": [["0.55", "120"]], "no_dollars": [["0.43", "80"]]}
        # kalshi_execution walks side ^ flipped: our side 0 on a flipped
        # link is Kalshi's No.
        self.assertEqual(kalshi_levels(book, 0 ^ 1), ([(0.45, 120.0)], [(0.43, 80.0)]))


class FlippedQuoteTest(unittest.TestCase):
    def test_missing_prices_stay_missing(self) -> None:
        q = polymarket_quote({**moneyline(), "bestBid": None, "bestAsk": None, "outcomePrices": None})
        flipped = flipped_quote(q, "Patriots")
        self.assertEqual((flipped.bid, flipped.ask, flipped.price), (None, None, None))


class SideTokenTest(unittest.TestCase):
    def test_side_zero_reads_our_outcome(self) -> None:
        raw = moneyline()
        first, second = tokens(raw)
        self.assertEqual(side_token_id(raw, 0, flipped=False, match_level="comparable"), first)
        self.assertEqual(side_token_id(raw, 0, flipped=True, match_level="comparable"), second)

    def test_no_side_on_named_outcomes_needs_an_identical_link(self) -> None:
        raw = moneyline()
        first, second = tokens(raw)
        for flipped in (False, True):
            with self.assertRaises(NoSideToken):
                side_token_id(raw, 1, flipped=flipped, match_level="comparable")
        self.assertEqual(side_token_id(raw, 1, flipped=True, match_level="identical"), first)
        self.assertEqual(side_token_id(raw, 1, flipped=False, match_level="identical"), second)

    def test_missing_tokens(self) -> None:
        raw = {**moneyline(), "clobTokenIds": "[]"}
        self.assertIsNone(side_token_id(raw, 0, flipped=True, match_level="identical"))
        with self.assertRaises(NoSideToken):
            side_token_id(raw, 1, flipped=False, match_level="identical")


if __name__ == "__main__":
    unittest.main()
