"""Game matching and the auto-linker (M5 extension, decisions 1a, 2b, 3a).

Kalshi and Polymarket payloads were recorded from the public APIs on
2026-12-09 and trimmed (tests/fixtures/kalshi/events_KXNFLGAME.json,
tests/fixtures/polymarket/search_bulls_magic.json,
tests/fixtures/polymarket/search_patriots_vikings.json). Every database is
temporary; no test makes a network call.

Run from backend/:  python -m unittest discover -s tests
"""

import json
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from app.models.market import OutcomeMarket, OutcomeSide, QuestionRef
from app.models.venue import LinkGroupCreate, LinkTarget, SuggestedPair, Suggestion, VenueQuote
from app.services.autolink import AutoLinker, enabled, quote_fits
from app.services.game_matching import (
    GameMatch,
    GameMatcher,
    kalshi_game_market,
    parse_game,
    polymarket_moneyline,
    strictly_near,
)
from app.services.links import LinkStore
from app.services.teams import TEAMS, team_by_name, team_in_text

FIXTURES = Path(__file__).parent / "fixtures"


def load(path: str) -> Any:
    return json.loads((FIXTURES / path).read_text())


def at(text: str) -> datetime:
    return datetime.fromisoformat(text.replace("Z", "+00:00"))


def game(question: str, labels: tuple[str, str], kickoff: str, competition: str = "NFL", id_: str = "60001") -> OutcomeMarket:
    return OutcomeMarket(
        id=id_,
        name="template:sportsMatch",
        question=question,
        description="",
        event_at=at(kickoff),
        resolves_by=at(kickoff) + timedelta(days=90),
        competition=competition,
        sides=[OutcomeSide(index=0, label=labels[0], coin="#0"), OutcomeSide(index=1, label=labels[1], coin="#1")],
    )


def quote(external_id: str, closes: str, status: str = "active", venue: str = "kalshi") -> VenueQuote:
    return VenueQuote(
        venue=venue,  # type: ignore[arg-type]
        external_id=external_id,
        title=external_id,
        side_label="Yes",
        bid=0.4,
        ask=0.42,
        price=0.41,
        status=status,
        closes_at=at(closes),
        rules="",
        fetched_at=datetime.now(timezone.utc),
    )


class TeamsTest(unittest.TestCase):
    def test_every_name_is_unique_per_league(self) -> None:
        for league in ("NFL", "NBA"):
            teams = [t for t in TEAMS if t.league == league]
            self.assertEqual(len({t.name for t in teams}), len(teams))
            self.assertEqual(len({t.kalshi for t in teams}), len(teams))
        self.assertEqual(len([t for t in TEAMS if t.league == "NFL"]), 32)
        self.assertEqual(len([t for t in TEAMS if t.league == "NBA"]), 30)

    def test_text_matching(self) -> None:
        niners = team_by_name("NFL", "San Francisco 49ers")
        assert niners is not None
        self.assertTrue(team_in_text(niners, "Will the San Francisco 49ers win Super Bowl 2027?"))
        self.assertFalse(team_in_text(niners, "Will San Francisco host the draft?"))


class GameMatchingTest(unittest.TestCase):
    def test_parse_game(self) -> None:
        parsed = parse_game(game("NFL Regular Season: New England Patriots v Minnesota Vikings", ("NE", "MIN"), "2026-12-11T01:15:00Z"))
        assert parsed is not None
        self.assertEqual((parsed[0], parsed[1].kalshi, parsed[2].kalshi), ("NFL", "New England", "Minnesota"))
        self.assertIsNone(parse_game(game("NFL Regular Season: Springfield Atoms v Detroit Lions", ("SPR", "DET"), "2026-12-11T01:15:00Z")))
        self.assertIsNone(parse_game(game("BTC above 58000", ("Yes", "No"), "2026-12-11T01:15:00Z", competition="")))

    def test_kalshi_picks_our_first_team(self) -> None:
        events = load("kalshi/events_KXNFLGAME.json")["events"]
        rams, niners = team_by_name("NFL", "Los Angeles Rams"), team_by_name("NFL", "San Francisco 49ers")
        assert rams is not None and niners is not None
        raw = kalshi_game_market(events, niners, rams, at("2026-12-14T00:25:00Z"))
        assert raw is not None
        self.assertEqual(raw["yes_sub_title"], "San Francisco")
        # Same pairing, a week out: not the same game.
        self.assertIsNone(kalshi_game_market(events, niners, rams, at("2026-12-21T00:25:00Z")))

    def test_kalshi_tells_the_los_angeles_teams_apart(self) -> None:
        events = load("kalshi/events_KXNFLGAME.json")["events"]
        chargers, niners = team_by_name("NFL", "Los Angeles Chargers"), team_by_name("NFL", "San Francisco 49ers")
        assert chargers is not None and niners is not None
        raw = kalshi_game_market(events, chargers, niners, at("2026-12-14T00:25:00Z"))
        # The Rams play the 49ers that day; the Chargers don't.
        self.assertTrue(raw is None or raw["yes_sub_title"] == "Los Angeles C")
        if raw is not None:
            self.assertNotIn("LAR", raw["ticker"])

    def test_polymarket_in_either_side_order(self) -> None:
        events = load("polymarket/search_bulls_magic.json")["events"]
        bulls, magic = team_by_name("NBA", "Chicago Bulls"), team_by_name("NBA", "Orlando Magic")
        assert bulls is not None and magic is not None
        kickoff = at("2026-12-11T00:00:00Z")
        found = polymarket_moneyline(events, "NBA", bulls, magic, kickoff)
        assert found is not None
        raw, flipped = found
        self.assertEqual(raw["events"], [{"slug": "nba-chi-orl-2026-12-10"}])
        self.assertFalse(flipped)
        # Hyperliquid lists Orlando first ("Orlando Magic v Chicago Bulls",
        # live on 2026-12-09): Polymarket's first outcome is Chicago, so
        # the same market matches flipped.
        found = polymarket_moneyline(events, "NBA", magic, bulls, kickoff)
        assert found is not None
        self.assertEqual((found[0]["id"], found[1]), (raw["id"], True))
        # The closed January game never matches, in either order.
        self.assertIsNone(polymarket_moneyline(events, "NBA", magic, bulls, at("2026-01-03T01:00:00Z")))
        self.assertIsNone(polymarket_moneyline(events, "NBA", bulls, magic, at("2026-01-03T01:00:00Z")))

    def test_polymarket_nfl_game_is_flipped(self) -> None:
        # Hyperliquid: "New England Patriots v Minnesota Vikings" (NE, MIN);
        # Polymarket: "Vikings vs. Patriots", outcomes ["Vikings", "Patriots"].
        events = load("polymarket/search_patriots_vikings.json")["events"]
        patriots, vikings = team_by_name("NFL", "New England Patriots"), team_by_name("NFL", "Minnesota Vikings")
        assert patriots is not None and vikings is not None
        found = polymarket_moneyline(events, "NFL", patriots, vikings, at("2026-12-11T01:15:00Z"))
        assert found is not None
        raw, flipped = found
        self.assertEqual((raw["id"], flipped), ("7364484", True))
        # Other teams never match.
        bulls = team_by_name("NBA", "Chicago Bulls")
        assert bulls is not None
        self.assertIsNone(polymarket_moneyline(events, "NFL", patriots, bulls, at("2026-12-11T01:15:00Z")))

    def test_missing_time_never_counts_as_near(self) -> None:
        self.assertFalse(strictly_near(None, at("2026-12-11T00:00:00Z")))
        self.assertFalse(strictly_near("2026-12-11T00:00:00Z", None))
        self.assertFalse(strictly_near("not a time", at("2026-12-11T00:00:00Z")))
        self.assertTrue(strictly_near("2026-12-11 00:00:00+00", at("2026-12-11T03:00:00Z")))


class QuoteFitsTest(unittest.TestCase):
    member = game("NFL Regular Season: A v B", ("A", "B"), "2026-12-13T21:00:00Z")

    def test_open_and_same_day(self) -> None:
        self.assertIsNone(quote_fits(quote("K", "2026-12-14T00:00:00Z"), self.member))

    def test_refusals(self) -> None:
        self.assertIsNotNone(quote_fits(quote("K", "2026-12-14T00:00:00Z", status="finalized"), self.member))
        self.assertIsNotNone(quote_fits(quote("K", "2027-02-14T23:30:00Z"), self.member))
        no_time = quote("K", "2026-12-14T00:00:00Z").model_copy(update={"closes_at": None})
        self.assertIsNotNone(quote_fits(no_time, self.member))


class FakeSuggestions:
    def __init__(self, suggestions: list[Suggestion]) -> None:
        self.suggestions = suggestions

    async def find(self, members: list[OutcomeMarket]) -> list[Suggestion]:
        return self.suggestions


class FakeGames:
    def __init__(self, quotes: dict[tuple[str, str], VenueQuote | GameMatch]) -> None:
        self.quotes = quotes

    async def find(self, market: OutcomeMarket, venue: str) -> GameMatch | None:
        found = self.quotes.get((market.id, venue))
        return GameMatch(found) if isinstance(found, VenueQuote) else found


class FakePolymarket:
    """Answers GameMatcher's search with a recorded Gamma response."""

    def __init__(self, fixture: str) -> None:
        self.events = load(fixture)["events"]
        self.queries: list[str] = []

    async def search_events(self, query: str) -> list[dict[str, Any]]:
        self.queries.append(query)
        return self.events


def football(kickoff: str = "2026-12-10T17:45:00Z") -> list[OutcomeMarket]:
    title = "UEFA Europa League Matchday 6: Anderlecht v TSG Hoffenheim"
    members = []
    for i, label in enumerate(["Anderlecht", "Draw", "TSG Hoffenheim", "Fallback"]):
        members.append(OutcomeMarket(
            id=str(70000 + i),
            name="template:sportsMatch",
            question=f"{title}: {label}",
            description="",
            event_at=at(kickoff),
            resolves_by=at(kickoff) + timedelta(days=7),
            sides=[OutcomeSide(index=0, label="Yes", coin="#0"), OutcomeSide(index=1, label="No", coin="#1")],
            parent=QuestionRef(id="7", title=title, role="fallback" if label == "Fallback" else "named", outcome_label=label),
        ))
    return members


def suggestion(members: list[OutcomeMarket], count: int = 3, closes: str = "2026-12-10T20:45:00Z") -> Suggestion:
    named = [m for m in members if m.parent and m.parent.role == "named"][:count]
    pairs = [
        SuggestedPair(market_id=m.id, outcome_label=m.parent.outcome_label or "", quote=quote(f"KXUEL-{m.id}", closes))  # type: ignore[union-attr]
        for m in named
    ]
    return Suggestion(venue="kalshi", event_title="Anderlecht vs Hoffenheim", pairs=pairs, unmatched=["Fallback"], rules="")


class AutoLinkerTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self.dir = tempfile.TemporaryDirectory()
        self.store = LinkStore(Path(self.dir.name) / "links.sqlite")
        self.store.initialize()

    def tearDown(self) -> None:
        self.dir.cleanup()

    def linker(self, markets: list[OutcomeMarket], suggestions: list[Suggestion] = [], quotes: dict | None = None) -> AutoLinker:
        async def live() -> list[OutcomeMarket]:
            return markets

        return AutoLinker(self.store, FakeSuggestions(suggestions), FakeGames(quotes or {}), live)  # type: ignore[arg-type]

    async def test_links_a_whole_football_match_as_auto_comparable(self) -> None:
        members = football()
        planned = await self.linker(members, [suggestion(members)]).run_once()
        self.assertEqual(len(planned), 1)
        links = self.store.all_links()
        self.assertEqual(len(links), 3)
        self.assertTrue(all(l.source == "auto" and l.match_level == "comparable" for l in links))
        self.assertEqual(links[0].note, "Matched automatically on teams and kickoff (Dec 10, 17:45 UTC). Rules not reviewed.")

    async def test_dry_run_writes_nothing(self) -> None:
        members = football()
        planned = await self.linker(members, [suggestion(members)]).run_once(dry_run=True)
        self.assertEqual(len(planned), 1)
        self.assertEqual(self.store.all_links(), [])

    async def test_partial_match_is_left_for_a_person(self) -> None:
        members = football()
        self.assertEqual(await self.linker(members, [suggestion(members, count=2)]).run_once(), [])

    async def test_far_close_time_is_refused(self) -> None:
        members = football()
        self.assertEqual(await self.linker(members, [suggestion(members, closes="2027-05-30T00:00:00Z")]).run_once(), [])

    async def test_already_linked_venue_is_skipped(self) -> None:
        members = football()
        self.store.create_group(LinkGroupCreate(
            venue="kalshi", match_level="identical", links=[LinkTarget(market_id=members[0].id, external_id="KX-OTHER")]
        ))
        self.assertEqual(await self.linker(members, [suggestion(members)]).run_once(), [])

    async def test_a_rejected_pair_never_comes_back(self) -> None:
        market = game("NFL Regular Season: San Francisco 49ers v Los Angeles Rams", ("SF", "LAR"), "2026-12-14T00:25:00Z")
        quotes = {(market.id, "kalshi"): quote("KXNFLGAME-26DEC13LARSF-SF", "2026-12-14T00:25:00Z")}
        await self.linker([market], quotes=quotes).run_once()
        [link] = self.store.all_links()
        self.store.delete(link.id)
        self.assertEqual(await self.linker([market], quotes=quotes).run_once(), [])
        self.assertEqual(self.store.all_links(), [])

    async def test_flipped_polymarket_game_is_saved_flipped(self) -> None:
        market = game("NFL Regular Season: New England Patriots v Minnesota Vikings", ("NE", "MIN"), "2026-12-11T01:15:00Z")
        matcher = GameMatcher(FakePolymarket("polymarket/search_patriots_vikings.json"), None)  # type: ignore[arg-type]
        match = await matcher.find(market, "polymarket")
        assert match is not None
        self.assertTrue(match.flipped)
        # Priced on the Patriots, Polymarket's second outcome: its book
        # mirrors the Vikings' 0.68 bid / 0.69 ask.
        q = match.quote
        self.assertEqual((q.external_id, q.side_label, q.bid, q.ask, q.price), ("7364484", "Patriots", 0.31, 0.32, 0.315))
        self.assertEqual(q.url, "https://polymarket.com/event/nfl-min-ne-2026-12-11/nfl-min-ne-2026-12-11")

        planned = await self.linker([market], quotes={(market.id, "polymarket"): match}).run_once()
        self.assertEqual([[l.flipped for l in g.links] for g in planned], [[True]])
        [link] = self.store.all_links()
        self.assertEqual((link.venue, link.external_id, link.flipped, link.source), ("polymarket", "7364484", True, "auto"))

    async def test_kalshi_game_is_never_flipped(self) -> None:
        market = game("NFL Regular Season: San Francisco 49ers v Los Angeles Rams", ("SF", "LAR"), "2026-12-14T00:25:00Z")
        quotes = {(market.id, "kalshi"): quote("KXNFLGAME-26DEC13LARSF-SF", "2026-12-14T00:25:00Z")}
        await self.linker([market], quotes=quotes).run_once()
        [link] = self.store.all_links()
        self.assertFalse(link.flipped)

    async def test_off_unless_turned_on(self) -> None:
        import os

        before = os.environ.pop("CROSS_AUTO_LINK", None)
        try:
            self.assertFalse(enabled())
            os.environ["CROSS_AUTO_LINK"] = "1"
            self.assertTrue(enabled())
        finally:
            os.environ.pop("CROSS_AUTO_LINK", None)
            if before is not None:
                os.environ["CROSS_AUTO_LINK"] = before


if __name__ == "__main__":
    unittest.main()
