"""Venue-only participants (M5 extension, decision 5a).

Kalshi's KXSB-27 and Polymarket's "Pro Football: 2027 Champion" events
were recorded from the public APIs on 2026-12-09 and trimmed. The
Hyperliquid question is the real one: six named teams plus a fallback.

Run from backend/:  python -m unittest discover -s tests
"""

import json
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from app.models.market import OutcomeMarket, OutcomeSide, QuestionRef
from app.models.venue import ElsewhereEntry, VenueLink
from app.services.kalshi import kalshi_quote
from app.services.polymarket import polymarket_quote
from app.services.venue_outcomes import VenueOutcomeFinder, question_league

FIXTURES = Path(__file__).parent / "fixtures"
TITLE = "2027 USA National Football League (NFL) winner"
NAMED = ["Buffalo Bills", "Baltimore Ravens", "Kansas City Chiefs", "Dallas Cowboys", "Seattle Seahawks", "Los Angeles Rams"]


def load(path: str) -> Any:
    return json.loads((FIXTURES / path).read_text())


def members() -> list[OutcomeMarket]:
    out = []
    for i, label in enumerate(NAMED + ["Fallback"]):
        out.append(OutcomeMarket(
            id=str(1488 + i),
            name="template:question",
            question=f"{TITLE}: {label}",
            description="",
            resolves_by=datetime(2027, 2, 21, 12, tzinfo=timezone.utc),
            sides=[OutcomeSide(index=0, label="Yes", coin="#0"), OutcomeSide(index=1, label="No", coin="#1")],
            parent=QuestionRef(id="80", title=TITLE, role="fallback" if label == "Fallback" else "named", outcome_label=label),
        ))
    return out


class FakeKalshi:
    async def fetch_market(self, ticker: str) -> dict[str, Any] | None:
        return next((m for m in load("kalshi/event_KXSB-27.json")["event"]["markets"] if m["ticker"] == ticker), None)

    async def fetch_event(self, event_ticker: str) -> list[dict[str, Any]]:
        return load("kalshi/event_KXSB-27.json")["event"]["markets"] if event_ticker == "KXSB-27" else []


class FakePolymarket:
    async def fetch_event_of_market(self, market_id: str) -> dict[str, Any] | None:
        return load("polymarket/event_super_bowl_2027.json")


def entry(venue: str, external_id: str, source: str = "person", market_id: str = "1488") -> ElsewhereEntry:
    if venue == "kalshi":
        raw = next(m for m in load("kalshi/event_KXSB-27.json")["event"]["markets"] if m["ticker"] == external_id)
        quote = kalshi_quote(raw)
    else:
        raw = next(m for m in load("polymarket/event_super_bowl_2027.json")["markets"] if m["id"] == external_id)
        quote = polymarket_quote(raw)
    link = VenueLink(
        id=1, market_id=market_id, venue=venue, external_id=external_id,  # type: ignore[arg-type]
        match_level="comparable", note="n", created_at=datetime.now(timezone.utc), source=source,  # type: ignore[arg-type]
    )
    return ElsewhereEntry(link=link, quote=quote, error=None)


class VenueOutcomesTest(unittest.IsolatedAsyncioTestCase):
    async def find(self, entries: list[ElsewhereEntry]):
        return await VenueOutcomeFinder(FakePolymarket(), FakeKalshi()).find(members(), entries)  # type: ignore[arg-type]

    def test_league(self) -> None:
        self.assertEqual(question_league(TITLE), "NFL")
        self.assertEqual(question_league("2026/2027 NBA winner"), "NBA")
        self.assertIsNone(question_league("2026/2027 English Premier League winner"))

    async def test_both_venues_merge_and_ours_are_left_out(self) -> None:
        found = await self.find([entry("polymarket", "1357374"), entry("kalshi", "KXSB-27-BUF")])
        labels = [o.label for o in found]
        self.assertEqual(labels[:2], ["San Francisco 49ers", "Chicago Bears"])
        self.assertEqual([q.venue for q in found[0].quotes], ["polymarket", "kalshi"])
        for ours in NAMED:
            self.assertNotIn(ours, labels)
        # Kalshi's "Los Angeles C" is the Chargers (eliminated: finalized), never the Rams.
        self.assertNotIn("Los Angeles Chargers", labels)
        self.assertNotIn("Other", labels)
        self.assertNotIn("Arizona Cardinals", labels)  # closed on both venues

    async def test_unreviewed_link_from_another_season_brings_nothing(self) -> None:
        # Polymarket's market runs to Apr 1, 39 days past our resolve-by
        # date: inside the season window, so an automatic link counts.
        found = await self.find([entry("polymarket", "1357374", source="auto")])
        self.assertTrue(found and all(q.venue == "polymarket" for o in found for q in o.quotes))
        # The same market a year later is another season.
        far = entry("polymarket", "1357374", source="auto")
        assert far.quote is not None and far.quote.closes_at is not None
        far = far.model_copy(update={"quote": far.quote.model_copy(update={"closes_at": far.quote.closes_at + timedelta(days=365)})})
        self.assertEqual(await self.find([far]), [])
        # A person may link it anyway.
        person = far.model_copy(update={"link": far.link.model_copy(update={"source": "person"})})
        self.assertTrue(await self.find([person]))

    async def test_no_links_no_participants(self) -> None:
        self.assertEqual(await self.find([]), [])


if __name__ == "__main__":
    unittest.main()
