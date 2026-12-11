"""Participants only Polymarket and Kalshi list (M5 extension, decision 5a).

When a question's outcomes are linked to a venue event, that event
usually lists more participants than Hyperliquid does. Example: the
Super Bowl winner question has six named teams on Hyperliquid, while
Kalshi's KXSB-27 and Polymarket's "Pro Football: 2027 Champion" list
every team. The extra ones (the 49ers, the Bears...) are shown in the
Outcomes table, marked with their venue. They can't be traded in Cross.

Rules:
  - The event comes from a link a person confirmed, or from an automatic
    link whose venue market passes the shared close-date check or, for a
    season-winner question (no event time), closes within the season
    window (linking_rules.season_fits). A person-confirmed link may be
    flagged on purpose (Polymarket's Super Bowl market runs to March 31
    in case the final is postponed), but an unreviewed link from another
    season never brings in a whole field of teams.
  - A venue market already linked to one of our outcomes is ours.
  - A participant that names one of our outcomes is ours too, even
    unlinked: NFL/NBA through the team table (Kalshi's "Los Angeles R"
    is the Rams, not the Chargers), anything else through the same strict
    name pairing as the auto-linker (futures_matching.pair_outcomes), so
    "Manchester City" never hides "Manchester United".
  - Closed or settled venue markets, and "Other"/field markets, are left
    out.
  - A participant on both venues is one entry with both quotes.
"""

import logging
import re
from typing import Any

from app.models.market import OutcomeMarket
from app.models.venue import ElsewhereEntry, Venue, VenueOutcome, VenueQuote
from app.services.futures_matching import pair_outcomes
from app.services.kalshi import KalshiClient, kalshi_quote
from app.services.linking_rules import close_gap, season_fits
from app.services.polymarket import PolymarketClient, polymarket_quote
from app.services.suggestions import fold
from app.services.teams import team_by_name, venue_team

logger = logging.getLogger(__name__)

OPEN_STATUSES = {"active", "open"}
FIELD_WORDS = {"other", "field", "any other", "another team", "none"}
VENUE_ORDER: tuple[Venue, ...] = ("polymarket", "kalshi")


def question_league(title: str | None) -> str | None:
    """'2027 USA National Football League (NFL) winner' -> 'NFL'."""
    for league in ("NFL", "NBA"):
        if re.search(rf"\b{league}\b", title or ""):
            return league
    return None


# The widest spread whose mid still counts as an implied probability: the
# line between a wide and an unreliable Hyperliquid book (normalize.py).
MID_MAX_SPREAD = 0.10


def mid(quote: VenueQuote) -> float | None:
    """A quote's mid on a usable book (both sides, at most 10c apart), else None.

    The frontend shows the same mid (venueOutcomes.ts quoteMid), so a
    one-sided book's last price is never printed as an implied probability.
    """
    if quote.bid is None or quote.ask is None:
        return None
    if quote.ask - quote.bid > MID_MAX_SPREAD + 1e-9:
        return None
    return (quote.bid + quote.ask) / 2


def shown_mid(outcome: VenueOutcome) -> float:
    """The mid a row shows: the first venue with a usable one; rows without sort last."""
    for quote in outcome.quotes:
        value = mid(quote)
        if value is not None:
            return value
    return -1.0


def extra_participants(
    venue: Venue,
    markets: list[dict[str, Any]],
    named: list[OutcomeMarket],
    league: str | None,
    linked_ids: set[str],
    to_quote,
) -> dict[str, tuple[str, VenueQuote]]:
    """{key: (label, quote)} for one venue event's markets that aren't ours."""
    labels = [m.parent.outcome_label or "" for m in named if m.parent is not None]
    ours = {t.name for t in (team_by_name(league, label) for label in labels) if t is not None} if league else set()
    # Other sports: the venue markets our labels pair with strictly.
    paired = {id(raw) for raw in pair_outcomes(venue, None, labels, markets).values()} if league is None else set()
    found: dict[str, tuple[str, VenueQuote]] = {}
    for raw in markets:
        quote = to_quote(raw)
        if quote.external_id in linked_ids or quote.status.lower() not in OPEN_STATUSES:
            continue
        name = str(raw.get("groupItemTitle") or raw.get("yes_sub_title") or "").strip()
        if not name or fold(name).lower() in FIELD_WORDS:
            continue
        if league is not None:
            team = venue_team(league, venue, name)
            if team is None or team.name in ours:
                continue
            label = team.name
        else:
            if id(raw) in paired:
                continue
            label = name
        found[fold(label).lower()] = (label, quote)
    return found


def usable_source(entry: ElsewhereEntry, member: OutcomeMarket) -> bool:
    """May this link's venue event bring in its whole field?"""
    if entry.link.source == "person":
        return True
    closes = entry.quote.closes_at if entry.quote is not None else None
    if member.event_at is None:
        return season_fits(None, member.resolves_by, closes)
    return close_gap(member.event_at, member.resolves_by, closes) is None


class VenueOutcomeFinder:
    def __init__(self, polymarket: PolymarketClient, kalshi: KalshiClient) -> None:
        self._polymarket = polymarket
        self._kalshi = kalshi

    async def find(self, members: list[OutcomeMarket], entries: list[ElsewhereEntry]) -> list[VenueOutcome]:
        """`entries`: the question's links with their live quotes."""
        named = [m for m in members if m.parent is not None and m.parent.role == "named"]
        by_id = {m.id: m for m in members}
        if not named:
            return []
        league = question_league(named[0].parent.title if named[0].parent else None)

        merged: dict[str, tuple[str, dict[Venue, VenueQuote]]] = {}
        for venue in VENUE_ORDER:
            venue_entries = [e for e in entries if e.link.venue == venue]
            source = next(
                (
                    e for e in venue_entries
                    if e.quote is not None
                    and e.link.market_id in by_id
                    and usable_source(e, by_id[e.link.market_id])
                ),
                None,
            )
            if source is None:
                continue
            try:
                markets, to_quote = await self._event_markets(venue, source.link.external_id)
            except Exception:
                logger.exception("Venue event lookup failed for %s %s", venue, source.link.external_id)
                continue
            linked_ids = {e.link.external_id for e in venue_entries}
            for key, (label, quote) in extra_participants(venue, markets, named, league, linked_ids, to_quote).items():
                merged.setdefault(key, (label, {}))[1][venue] = quote

        outcomes = [
            VenueOutcome(label=label, quotes=[quotes[v] for v in VENUE_ORDER if v in quotes])
            for label, quotes in merged.values()
        ]
        # By the mid each row shows (the first venue with a usable book,
        # Polymarket before Kalshi), which is what the Outcomes table prints.
        return sorted(outcomes, key=shown_mid, reverse=True)

    async def _event_markets(self, venue: Venue, external_id: str):
        if venue == "kalshi":
            raw = await self._kalshi.fetch_market(external_id)
            ticker = raw.get("event_ticker") if raw else None
            if not ticker:
                return [], kalshi_quote
            return await self._kalshi.fetch_event(str(ticker)), kalshi_quote
        event = await self._polymarket.fetch_event_of_market(external_id)
        if event is None:
            return [], polymarket_quote
        slug = event.get("slug")
        markets = [
            {**m, "events": m.get("events") or [{"slug": slug}]}
            for m in event.get("markets") or []
            if isinstance(m, dict)
        ]
        return markets, polymarket_quote
