"""Season-winner questions on Polymarket and Kalshi (2026-12-10).

Kalshi's KXNBA / KXUCL events and Polymarket's "NBA Champion" / "UEFA
Champions League Champion" search results were recorded from the public
APIs on 2026-12-10 and trimmed to the fields Cross reads
(tests/fixtures/kalshi/events_KXNBA.json, events_KXUCL.json,
tests/fixtures/polymarket/search_nba_champion.json,
search_ucl_champion.json). The Hyperliquid questions are the real ones.
No test makes a network call; every database is temporary.

Run from backend/:  python -m unittest discover -s tests
"""

import json
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from app.models.market import OutcomeMarket, OutcomeSide, QuestionRef
from app.models.venue import ElsewhereEntry, LinkGroupCreate, LinkTarget, VenueLink
from app.services.autolink import AutoLinker
from app.services.futures_matching import (
    FuturesMatcher,
    competition_of,
    is_futures_question,
    min_pairs,
    pair_outcomes,
    polymarket_champion_title,
)
from app.services.kalshi import kalshi_quote
from app.services.links import LinkStore
from app.services.linking_rules import season_fits
from app.services.polymarket import polymarket_quote
from app.services.venue_outcomes import VenueOutcomeFinder

FIXTURES = Path(__file__).parent / "fixtures"

NBA = ("430", "2026/2027 NBA winner", datetime(2027, 6, 30, 23, 59, tzinfo=timezone.utc), [
    "San Antonio Spurs", "Oklahoma City Thunder", "Boston Celtics", "Minnesota Timberwolves",
    "Miami Heat", "Philadelphia 76ers", "New York Knicks", "Cleveland Cavaliers",
])
UCL = ("199", "2026/2027 UEFA Champions League winner", datetime(2027, 6, 12, 12, tzinfo=timezone.utc), [
    "Barcelona", "Arsenal", "Bayern Munich", "Real Madrid", "Manchester City", "Paris Saint-Germain",
])


def load(path: str) -> Any:
    return json.loads((FIXTURES / path).read_text())


def question(spec: tuple[str, str, datetime, list[str]], shift: timedelta = timedelta(0)) -> list[OutcomeMarket]:
    """The question's named outcomes plus its fallback, as Hyperliquid lists them."""
    qid, title, resolves_by, labels = spec
    out = []
    for i, label in enumerate([*labels, "Fallback"]):
        out.append(OutcomeMarket(
            id=f"{qid}{i:02d}",
            name="template:question",
            question=f"{title}: {label}",
            description="",
            resolves_by=resolves_by + shift,
            sides=[OutcomeSide(index=0, label="Yes", coin="#0"), OutcomeSide(index=1, label="No", coin="#1")],
            parent=QuestionRef(id=qid, title=title, role="fallback" if label == "Fallback" else "named", outcome_label=label),
        ))
    return out


def named(members: list[OutcomeMarket]) -> list[OutcomeMarket]:
    return [m for m in members if m.parent is not None and m.parent.role == "named"]


def kalshi_markets(series: str) -> list[dict[str, Any]]:
    return load(f"kalshi/events_{series}.json")["events"][0]["markets"]


def polymarket_event(fixture: str, title: str) -> dict[str, Any]:
    return next(e for e in load(fixture)["events"] if e["title"] == title)


class FakeKalshi:
    def __init__(self) -> None:
        self.events = {s: load(f"kalshi/events_{s}.json")["events"] for s in ("KXNBA", "KXUCL")}

    async def fetch_open_events(self, series: str) -> list[dict[str, Any]]:
        return self.events.get(series, [])

    async def fetch_market(self, ticker: str) -> dict[str, Any] | None:
        return next((m for evs in self.events.values() for e in evs for m in e["markets"] if m["ticker"] == ticker), None)

    async def fetch_event(self, event_ticker: str) -> list[dict[str, Any]]:
        return next((e["markets"] for evs in self.events.values() for e in evs if e["event_ticker"] == event_ticker), [])


class FakePolymarket:
    def __init__(self) -> None:
        self.searches = {
            "NBA Champion": load("polymarket/search_nba_champion.json")["events"],
            "UEFA Champions League Champion": load("polymarket/search_ucl_champion.json")["events"],
        }
        self.queries: list[str] = []

    async def search_events(self, query: str) -> list[dict[str, Any]]:
        self.queries.append(query)
        return self.searches.get(query, [])

    async def fetch_event_of_market(self, market_id: str) -> dict[str, Any] | None:
        for events in self.searches.values():
            for event in events:
                if any(m["id"] == market_id for m in event["markets"]):
                    return event
        return None


def matcher() -> FuturesMatcher:
    return FuturesMatcher(FakePolymarket(), FakeKalshi())  # type: ignore[arg-type]


class RulesTest(unittest.TestCase):
    def test_competitions(self) -> None:
        self.assertEqual(getattr(competition_of("2027 USA National Football League (NFL) winner"), "key", None), "NFL")
        self.assertEqual(getattr(competition_of("2026/2027 NBA winner"), "key", None), "NBA")
        self.assertEqual(getattr(competition_of("2026/2027 English Premier League winner"), "key", None), "EPL")
        self.assertEqual(getattr(competition_of("2026/2027 UEFA Champions League winner"), "key", None), "UCL")
        self.assertIsNone(competition_of("Federal Open Market Committee January 2027 rate decision"))

    def test_futures_questions(self) -> None:
        self.assertTrue(is_futures_question("2026/2027 NBA winner"))
        self.assertFalse(is_futures_question("English Premier League Matchday 15: Arsenal v Bournemouth AFC"))
        self.assertFalse(is_futures_question("BTC price range at Dec 11, 2026 06:00 UTC"))

    def test_polymarket_champion_titles(self) -> None:
        nba = competition_of("2026/2027 NBA winner")
        ucl = competition_of("2026/2027 UEFA Champions League winner")
        nfl = competition_of("2027 USA National Football League (NFL) winner")
        assert nba is not None and ucl is not None and nfl is not None
        self.assertTrue(polymarket_champion_title("NBA: 2027 Champion", nba))
        self.assertFalse(polymarket_champion_title("NBA: 2027 Eastern Conference Champion", nba))
        self.assertTrue(polymarket_champion_title("UEFA Champions League: 2027 Champion", ucl))
        self.assertFalse(polymarket_champion_title("UEFA Champions League: 2027 2nd Place", ucl))
        self.assertFalse(polymarket_champion_title("2025-26 Basketball Champions League: Winner", ucl))
        self.assertTrue(polymarket_champion_title("Pro Football: 2027 Champion", nfl))
        self.assertFalse(polymarket_champion_title("Pro Football: 2027 Champion Winning Conference", nfl))

    def test_season_window(self) -> None:
        ours = datetime(2027, 2, 21, 12, tzinfo=timezone.utc)
        self.assertTrue(season_fits(None, ours, datetime(2027, 4, 1, 3, 59, tzinfo=timezone.utc)))
        self.assertFalse(season_fits(None, ours, datetime(2028, 4, 1, tzinfo=timezone.utc)))
        self.assertFalse(season_fits(None, None, ours))

    def test_min_pairs(self) -> None:
        self.assertEqual([min_pairs(n) for n in (1, 2, 3, 6, 8)], [1, 2, 2, 3, 4])


class PairingTest(unittest.TestCase):
    def test_nba_on_kalshi_uses_the_team_table(self) -> None:
        paired = pair_outcomes("kalshi", "NBA", NBA[3], kalshi_markets("KXNBA"))
        self.assertEqual(paired["Minnesota Timberwolves"]["ticker"], "KXNBA-27-MIN")
        self.assertEqual(paired["New York Knicks"]["ticker"], "KXNBA-27-NYK")
        self.assertEqual(len(paired), 8)
        # "Los Angeles" alone names neither team.
        both = pair_outcomes("kalshi", "NBA", ["Los Angeles Clippers", "Los Angeles Lakers"], kalshi_markets("KXNBA"))
        self.assertEqual((both["Los Angeles Clippers"]["ticker"], both["Los Angeles Lakers"]["ticker"]), ("KXNBA-27-LAC", "KXNBA-27-LAL"))

    def test_soccer_names_strictly(self) -> None:
        markets = polymarket_event("polymarket/search_ucl_champion.json", "UEFA Champions League: 2027 Champion")["markets"]
        paired = pair_outcomes("polymarket", None, ["Manchester City", "Manchester United", "Paris Saint-Germain"], markets)
        self.assertEqual(paired["Manchester City"]["groupItemTitle"], "Manchester City")
        self.assertEqual(paired["Manchester United"]["groupItemTitle"], "Manchester United")
        # Kalshi writes "PSG": the alias table.
        kalshi = pair_outcomes("kalshi", None, ["Paris Saint-Germain", "Bayern Munich"], kalshi_markets("KXUCL"))
        self.assertEqual(kalshi["Paris Saint-Germain"]["ticker"], "KXUCL-27-PSG")
        self.assertEqual(kalshi["Bayern Munich"]["ticker"], "KXUCL-27-BMU")

    def test_an_ambiguous_name_pairs_with_nothing(self) -> None:
        markets = [{"groupItemTitle": "Manchester City"}, {"groupItemTitle": "Manchester United"}]
        self.assertEqual(pair_outcomes("polymarket", None, ["Manchester"], markets), {})


class MatcherTest(unittest.IsolatedAsyncioTestCase):
    async def test_finds_the_champion_event_on_each_venue(self) -> None:
        members = named(question(NBA))
        for venue in ("polymarket", "kalshi"):
            match = await matcher().find(members, venue)  # type: ignore[arg-type]
            assert match is not None
            self.assertEqual(len(match.pairs), 8, venue)
            self.assertFalse(match.unfit)
        ucl = await matcher().find(named(question(UCL)), "polymarket")
        assert ucl is not None
        # Not "2nd Place" or "Home country of champion", which list the same clubs.
        self.assertEqual(ucl.event_title, "UEFA Champions League: 2027 Champion")
        self.assertEqual(len(ucl.pairs), 6)

    async def test_another_season_is_not_a_match(self) -> None:
        self.assertIsNone(await matcher().find(named(question(NBA, shift=timedelta(days=365))), "kalshi"))

    async def test_an_existing_link_picks_the_event(self) -> None:
        match = await matcher().find(named(question(NBA)), "kalshi", anchor="KXNBA-27-SAS")
        assert match is not None
        self.assertEqual(match.event_title, "KXNBA-27")
        self.assertEqual(len(match.pairs), 8)


class AutoLinkFuturesTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self.folder = tempfile.TemporaryDirectory()
        self.store = LinkStore(Path(self.folder.name) / "links.sqlite3")
        self.store.initialize()
        self.members = question(NBA)

    def tearDown(self) -> None:
        self.folder.cleanup()

    def linker(self) -> AutoLinker:
        async def live() -> list[OutcomeMarket]:
            return self.members

        class NoSuggestions:
            async def find(self, members: list[OutcomeMarket]) -> list[Any]:
                return []

        class NoGames:
            async def find(self, market: OutcomeMarket, venue: str) -> None:
                return None

        return AutoLinker(self.store, NoSuggestions(), NoGames(), live, matcher())  # type: ignore[arg-type]

    async def test_links_every_named_team_on_both_venues(self) -> None:
        await self.linker().run_once()
        links = self.store.all_links()
        self.assertEqual(len(links), 16)
        self.assertTrue(all(l.source == "auto" and l.match_level == "comparable" and not l.flipped for l in links))
        fallback = self.members[-1].id
        self.assertFalse(any(l.market_id == fallback for l in links))
        spurs = {l.venue: l.external_id for l in links if l.market_id == self.members[0].id}
        self.assertEqual(spurs, {"kalshi": "KXNBA-27-SAS", "polymarket": "2243324"})
        self.assertIn("NBA: 2027 Champion", next(l.note for l in links if l.venue == "polymarket"))
        # A second run finds nothing left to do.
        self.assertEqual(await self.linker().run_once(), [])

    async def test_fills_in_around_a_person_link_and_respects_rejections(self) -> None:
        spurs, thunder = self.members[0], self.members[1]
        self.store.create_group(LinkGroupCreate(
            venue="kalshi", match_level="identical", note="checked",
            links=[LinkTarget(market_id=spurs.id, external_id="KXNBA-27-SAS")],
        ))
        # A person removed an automatic Thunder link: rejected for good.
        removed = self.store.create_group(
            LinkGroupCreate(venue="kalshi", match_level="comparable", note="auto", links=[LinkTarget(market_id=thunder.id, external_id="KXNBA-27-OKC")]),
            "auto",
        )
        self.store.delete(removed[0].id)
        await self.linker().run_once()
        kalshi = {l.market_id: l for l in self.store.all_links() if l.venue == "kalshi"}
        self.assertEqual(kalshi[spurs.id].source, "person")
        self.assertNotIn(thunder.id, kalshi)
        self.assertEqual(len(kalshi), 7)


class VenueOnlyTest(unittest.IsolatedAsyncioTestCase):
    async def test_soccer_field_after_auto_links(self) -> None:
        members = question(UCL)
        event = polymarket_event("polymarket/search_ucl_champion.json", "UEFA Champions League: 2027 Champion")
        city = next(m for m in event["markets"] if m["groupItemTitle"] == "Manchester City")
        link = VenueLink(
            id=1, market_id=members[4].id, venue="polymarket", external_id=city["id"], match_level="comparable",
            note="auto", created_at=datetime.now(timezone.utc), source="auto",
        )
        entry = ElsewhereEntry(link=link, quote=polymarket_quote(city), error=None)
        found = await VenueOutcomeFinder(FakePolymarket(), FakeKalshi()).find(members, [entry])  # type: ignore[arg-type]
        labels = {o.label for o in found}
        # Manchester United isn't on Hyperliquid's list; City, Arsenal... are.
        self.assertIn("Manchester United", labels)
        self.assertFalse(labels & set(UCL[3]))
        self.assertTrue(all(o.quotes[0].venue == "polymarket" for o in found))

    async def test_nba_field_on_kalshi(self) -> None:
        members = question(NBA)
        raw = next(m for m in kalshi_markets("KXNBA") if m["ticker"] == "KXNBA-27-SAS")
        link = VenueLink(
            id=1, market_id=members[0].id, venue="kalshi", external_id="KXNBA-27-SAS", match_level="comparable",
            note="auto", created_at=datetime.now(timezone.utc), source="auto",
        )
        found = await VenueOutcomeFinder(FakePolymarket(), FakeKalshi()).find(
            members, [ElsewhereEntry(link=link, quote=kalshi_quote(raw), error=None)]  # type: ignore[arg-type]
        )
        labels = {o.label for o in found}
        self.assertEqual(len(labels), 30 - 8)
        self.assertIn("Los Angeles Lakers", labels)
        self.assertNotIn("Boston Celtics", labels)


if __name__ == "__main__":
    unittest.main()
