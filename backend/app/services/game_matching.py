"""NFL and NBA game matching on Kalshi and Polymarket (M5 extension, 2b).

A Hyperliquid game is ONE binary market: "NFL Regular Season: Atlanta
Falcons v Detroit Lions" with sides ATL (0) and DET (1), in the
question's order. The backend prices side 0 against the venue market's
FIRST outcome, so a match must put Hyperliquid's first team there:

  - Kalshi lists one market per team (yes_sub_title "Atlanta"): the one
    whose Yes is our first team always fits.
  - Polymarket lists one moneyline market with both teams as outcomes
    (["Vikings", "Patriots"], away team first, while Hyperliquid puts the
    home team first). When its first outcome is our first team it fits
    as is; when the order is the other way round it fits as a FLIPPED
    link (VenueLink.flipped): our side 0 is priced on its second outcome.

Observed live on 2026-12-09: Kalshi series KXNFLGAME / KXNBAGAME, events
"Minnesota vs New England" with expected_expiration_time at the game;
Polymarket events "nfl-min-ne-2026-12-11" / "nba-chi-orl-2026-12-10"
holding a market with sportsMarketType "moneyline".

Unlike suggestions, nothing here passes on missing data: no start time,
no match. These results are saved without a person looking first.
"""

import logging
import re
import time
from dataclasses import dataclass
from datetime import datetime
from typing import Any

from app.models.market import OutcomeMarket
from app.models.venue import Venue, VenueQuote
from app.services.kalshi import KalshiClient, kalshi_quote
from app.services.polymarket import PolymarketClient, _decode_list, polymarket_quote
from app.services.suggestions import SAME_MATCH_WINDOW
from app.services.teams import Team, is_kalshi_name, is_nickname, team_by_name

logger = logging.getLogger(__name__)

KALSHI_GAME_SERIES = {"NFL": "KXNFLGAME", "NBA": "KXNBAGAME"}
# Open events of a series, reused for one auto-link run and a bit more.
KALSHI_EVENTS_TTL_SECONDS = 600


def parse_game(market: OutcomeMarket) -> tuple[str, Team, Team] | None:
    """(league, first team, second team) for a Hyperliquid NFL/NBA game,
    or None for anything else (or a team missing from the table)."""
    league = market.competition
    if league not in KALSHI_GAME_SERIES or market.parent is not None or len(market.sides) != 2:
        return None
    _, sep, teams = market.question.partition(": ")
    if not sep or " v " not in teams:
        return None
    first_name, second_name = (t.strip() for t in teams.split(" v ", 1))
    first, second = team_by_name(league, first_name), team_by_name(league, second_name)
    if first is None or second is None:
        return None
    return league, first, second


def strictly_near(value: Any, target: datetime | None) -> bool:
    """Within SAME_MATCH_WINDOW of `target`; False when either is missing."""
    if target is None or not value:
        return False
    try:
        when = datetime.fromisoformat(str(value).replace(" ", "T").replace("Z", "+00:00"))
    except ValueError:
        return False
    if when.tzinfo is None:
        return False
    return abs(when - target) <= SAME_MATCH_WINDOW


def kalshi_game_market(
    events: list[dict[str, Any]], first: Team, second: Team, kickoff: datetime | None
) -> dict[str, Any] | None:
    """The Kalshi market whose Yes is `first`, in the event with both teams
    near kickoff."""
    for event in events:
        markets = [m for m in event.get("markets") or [] if isinstance(m, dict)]
        ours = next((m for m in markets if is_kalshi_name(first, m.get("yes_sub_title"))), None)
        theirs = next((m for m in markets if is_kalshi_name(second, m.get("yes_sub_title"))), None)
        if ours is None or theirs is None:
            continue
        when = ours.get("occurrence_datetime") or ours.get("expected_expiration_time")
        if strictly_near(when, kickoff):
            return ours
    return None


def moneyline_orientation(
    market: dict[str, Any], first: Team, second: Team, kickoff: datetime | None
) -> bool | None:
    """False for our team order, True for reversed, None for a different game."""
    if market.get("sportsMarketType") != "moneyline" or market.get("closed"):
        return None
    outcomes = [str(o).strip() for o in _decode_list(market.get("outcomes"))]
    if len(outcomes) != 2 or not strictly_near(market.get("gameStartTime") or market.get("endDate"), kickoff):
        return None
    if is_nickname(first, outcomes[0]) and is_nickname(second, outcomes[1]):
        return False
    if is_nickname(second, outcomes[0]) and is_nickname(first, outcomes[1]):
        return True
    return None


def polymarket_moneyline(
    events: list[dict[str, Any]], league: str, first: Team, second: Team, kickoff: datetime | None
) -> tuple[dict[str, Any], bool] | None:
    """The open moneyline market between `first` and `second`, and whether
    its outcomes are in the other order (flipped: `first` is its second
    outcome)."""
    prefix = f"{league.lower()}-"
    for event in events:
        if event.get("closed") or not str(event.get("slug", "")).startswith(prefix):
            continue
        for market in event.get("markets") or []:
            if not isinstance(market, dict):
                continue
            flipped = moneyline_orientation(market, first, second, kickoff)
            if flipped is None:
                continue
            # The quote's URL needs the event's slug; search nests the
            # market inside its event without repeating it.
            return {**market, "events": market.get("events") or [{"slug": event.get("slug")}]}, flipped
    return None


@dataclass(frozen=True)
class GameMatch:
    """A venue market for one Hyperliquid game. The quote is already
    priced on the outcome paired with our side 0 (our first team)."""

    quote: VenueQuote
    flipped: bool = False


class GameMatcher:
    def __init__(self, polymarket: PolymarketClient, kalshi: KalshiClient) -> None:
        self._polymarket = polymarket
        self._kalshi = kalshi
        self._kalshi_events: dict[str, tuple[float, list[dict[str, Any]]]] = {}

    async def find(self, market: OutcomeMarket, venue: Venue) -> GameMatch | None:
        """The venue market for a Hyperliquid game, or None."""
        game = parse_game(market)
        if game is None:
            return None
        league, first, second = game
        if venue == "kalshi":
            events = await self._open_kalshi_events(KALSHI_GAME_SERIES[league])
            raw = kalshi_game_market(events, first, second, market.event_at)
            return GameMatch(kalshi_quote(raw)) if raw is not None else None
        query = f"{first.nicknames[0]} {second.nicknames[0]}"
        events = await self._polymarket.search_events(query)
        found = polymarket_moneyline(events, league, first, second, market.event_at)
        if found is None:
            return None
        raw, flipped = found
        return GameMatch(polymarket_quote(raw, flipped), flipped)

    async def _open_kalshi_events(self, series: str) -> list[dict[str, Any]]:
        cached = self._kalshi_events.get(series)
        if cached is not None and time.monotonic() - cached[0] < KALSHI_EVENTS_TTL_SECONDS:
            return cached[1]
        events = await self._kalshi.fetch_open_events(series)
        self._kalshi_events[series] = (time.monotonic(), events)
        return events


def game_label(text: str) -> str:
    """'NFL Regular Season: A v B' -> 'A v B', for notes and logs."""
    return re.sub(r"^[^:]*:\s*", "", text)
