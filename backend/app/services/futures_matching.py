"""Season-winner ("futures") questions on Polymarket and Kalshi.

Hyperliquid lists a handful of named teams for questions such as
"2026/2027 NBA winner" or "2026/2027 UEFA Champions League winner"; the
venues list the whole field in one champion event each (Kalshi KXNBA-27,
Polymarket "NBA: 2027 Champion"). On 2026-12-10 the owner asked for
every participant of these questions to be linked automatically, like
games are.

A question is matched in three steps:

  1. Its competition is looked up in COMPETITIONS by its title (or its
     competition name). An unknown competition is left for a person.
  2. The venue's champion event is found: through an outcome of the
     same question already linked on that venue (the event a person
     chose wins), or else in the competition's Kalshi series, or among
     Polymarket search results whose title is exactly
     "<competition>: <year> Champion" (not "Eastern Conference
     Champion", "2nd Place", "Champion Winning Conference"...).
  3. Each named outcome is paired with one venue market by team name:
     NFL and NBA through the team table (Kalshi's "Los Angeles C" is the
     Clippers), other sports by strict name tiers (pair_team). A name
     that fits two venue markets at the same tier is left unpaired, and
     a venue market claimed by two outcomes pairs with neither.

Every pair must also be open and close within the season window
(linking_rules.season_fits) of our resolve-by date: a venue's champion
market for another season is a year away.

A discovered event (no existing link) counts only when at least
min_pairs() of our named outcomes pair, so a look-alike event naming one
of our teams by chance never qualifies.
"""

import logging
import math
import re
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from app.models.market import OutcomeMarket
from app.models.venue import Venue, VenueQuote
from app.services.kalshi import KalshiClient, kalshi_quote
from app.services.linking_rules import season_fits
from app.services.polymarket import PolymarketClient, polymarket_quote
from app.services.suggestions import TEAM_ALIASES, alias_key, fold, team_present
from app.services.teams import team_by_name, venue_team

logger = logging.getLogger(__name__)

OPEN_STATUSES = {"active", "open"}
FIELD_WORDS = {"other", "field", "any other", "another team", "none"}
# Club words that never tell two teams apart. "City", "United" and "Real"
# do ("Manchester City", "Manchester United"), so they stay.
STOP_WORDS = {"fc", "afc", "cf", "club", "the", "de"}


@dataclass(frozen=True)
class Competition:
    key: str
    # Hyperliquid's question title or competition name (case-insensitive).
    ours: tuple[str, ...]
    # Polymarket's champion event title starts "<one of these>:".
    polymarket_prefixes: tuple[str, ...]
    polymarket_queries: tuple[str, ...]
    kalshi_series: tuple[str, ...]
    # "NFL" / "NBA": pair teams through the team table.
    league: str | None = None


# Checked against both venues' live events on 2026-12-10. Kalshi's
# series list one event per season (KXNBA-27...); Polymarket titles the
# season "<prefix>: 2027 Champion".
COMPETITIONS: tuple[Competition, ...] = (
    Competition("NFL", (r"\bNFL\b", r"\bNational Football League\b"), ("Pro Football", "NFL"),
                ("Pro Football Champion",), ("KXSB",), "NFL"),
    Competition("NBA", (r"\bNBA\b",), ("NBA",), ("NBA Champion",), ("KXNBA",), "NBA"),
    Competition("EPL", (r"\bEnglish Premier League\b", r"\bEPL\b"), ("EPL", "English Premier League"),
                ("EPL Champion",), ("KXPREMIERLEAGUE",)),
    Competition("UCL", (r"\bUEFA Champions League\b",), ("UEFA Champions League",),
                ("UEFA Champions League Champion",), ("KXUCL",)),
    Competition("UEL", (r"\bUEFA Europa League\b",), ("UEFA Europa League",),
                ("Europa League Champion",), ("KXUEL",)),
    Competition("UECL", (r"\bConference League\b",), ("UEFA Conference League", "UEFA Europa Conference League"),
                ("Conference League Champion",), ("KXUECL",)),
    Competition("LALIGA", (r"\bLa ?Liga\b",), ("LALIGA", "La Liga"), ("LALIGA Champion",), ("KXLALIGA",)),
    Competition("SERIEA", (r"\bSerie A\b",), ("Serie A",), ("Serie A Champion",), ("KXSERIEA",)),
    Competition("BUNDESLIGA", (r"^(?:(?!Austrian|Basketball).)*\bBundesliga\b",), ("Bundesliga",),
                ("Bundesliga Champion",), ("KXBUNDESLIGA",)),
    Competition("LIGUE1", (r"\bLigue 1\b",), ("Ligue 1",), ("Ligue 1 Champion",), ("KXLIGUE1",)),
    Competition("NHL", (r"\bNHL\b", r"\bStanley Cup\b"), ("NHL",), ("NHL Champion",), ("KXNHL",)),
)


def competition_of(title: str | None, competition: str | None = None) -> Competition | None:
    for text in (title, competition):
        folded = fold(text)
        for comp in COMPETITIONS:
            if any(re.search(pattern, folded, re.IGNORECASE) for pattern in comp.ours):
                return comp
    return None


def is_futures_question(title: str | None) -> bool:
    """A season-winner question: "... winner" / "... champion", never a
    match ("A v B") or a game."""
    folded = fold(title)
    return (
        re.search(r"\b(winner|champion)\b", folded, re.IGNORECASE) is not None
        and re.search(r"\s(?:v|vs\.?)\s", folded) is None
    )


def polymarket_champion_title(title: str | None, comp: Competition) -> bool:
    """'NBA: 2027 Champion' yes; 'NBA: 2027 Eastern Conference Champion',
    'Pro Football: 2027 Champion Winning Conference' and 'UEFA Champions
    League: 2027 2nd Place' no."""
    prefixes = "|".join(re.escape(p) for p in comp.polymarket_prefixes)
    pattern = rf"^(?:{prefixes})\s*:\s*(?:\d{{4}}(?:[-/]\d{{2,4}})?\s+)?(?:Champion|Winner)$"
    return re.match(pattern, fold(title).strip(), re.IGNORECASE) is not None


def tokens(name: str) -> frozenset[str]:
    return frozenset(w for w in re.findall(r"[^\W_]+", fold(name).lower()) if w not in STOP_WORDS)


def venue_name(venue: Venue, raw: dict[str, Any]) -> str:
    field = "yes_sub_title" if venue == "kalshi" else "groupItemTitle"
    return str(raw.get(field) or "").strip()


def pair_team(
    league: str | None, venue: Venue, label: str, candidates: list[tuple[dict[str, Any], str]]
) -> dict[str, Any] | None:
    """The one venue market naming the team `label`, or None.

    Other sports go tier by tier, and the first tier with any hit decides:
    the same words ("Real Madrid"), a known alias ("PSG"), one name's
    words inside the other's ("Tottenham" / "Tottenham Hotspur"), then a
    shared distinctive word ("Bayern Munich" / "Bayern München"). Two
    hits at that tier means no pair.
    """
    if league is not None:
        team = team_by_name(league, label)
        if team is None:
            return None
        hits = [raw for raw, name in candidates if venue_team(league, venue, name) == team]
        return hits[0] if len(hits) == 1 else None

    want = tokens(label)
    aliases = {fold(a).lower() for a in TEAM_ALIASES.get(alias_key(label), [])}
    tiers: list[Callable[[str], bool]] = [
        lambda name: tokens(name) == want,
        lambda name: fold(name).lower() in aliases,
        lambda name: bool(tokens(name)) and (tokens(name) <= want or want <= tokens(name)),
        lambda name: team_present(name, label),
    ]
    for tier in tiers:
        hits = [raw for raw, name in candidates if tier(name)]
        if len(hits) == 1:
            return hits[0]
        if hits:
            return None
    return None


def pair_outcomes(
    venue: Venue, league: str | None, labels: list[str], markets: list[dict[str, Any]]
) -> dict[str, dict[str, Any]]:
    """{our label: venue market} for every label that pairs uniquely."""
    candidates = [
        (raw, name) for raw in markets
        if (name := venue_name(venue, raw)) and fold(name).lower() not in FIELD_WORDS
    ]
    paired = {label: raw for label in labels if (raw := pair_team(league, venue, label, candidates)) is not None}
    claims: dict[int, int] = {}
    for raw in paired.values():
        claims[id(raw)] = claims.get(id(raw), 0) + 1
    return {label: raw for label, raw in paired.items() if claims[id(raw)] == 1}


def min_pairs(named: int) -> int:
    """At least two outcomes, and at least half of ours."""
    return min(named, max(2, math.ceil(named / 2)))


def label_of(member: OutcomeMarket) -> str:
    return (member.parent.outcome_label if member.parent else None) or member.question


@dataclass(frozen=True)
class FuturesPair:
    member: OutcomeMarket
    quote: VenueQuote


@dataclass(frozen=True)
class FuturesMatch:
    venue: Venue
    event_title: str
    pairs: tuple[FuturesPair, ...]
    # Outcomes that paired but can't be linked, with the reason.
    unfit: tuple[tuple[str, str], ...] = ()


def pair_fits(quote: VenueQuote, member: OutcomeMarket) -> str | None:
    if quote.status.lower() not in OPEN_STATUSES:
        return f"venue market is {quote.status or 'not open'}"
    if not season_fits(member.event_at, member.resolves_by, quote.closes_at):
        return "closes outside our season"
    return None


def match_event(
    venue: Venue,
    comp: Competition,
    named: list[OutcomeMarket],
    event_title: str,
    markets: list[dict[str, Any]],
) -> FuturesMatch:
    to_quote = kalshi_quote if venue == "kalshi" else polymarket_quote
    by_label = {label_of(m): m for m in named}
    pairs: list[FuturesPair] = []
    unfit: list[tuple[str, str]] = []
    for label, raw in pair_outcomes(venue, comp.league, list(by_label), markets).items():
        quote = to_quote(raw)
        why = pair_fits(quote, by_label[label])
        if why is None:
            pairs.append(FuturesPair(by_label[label], quote))
        else:
            unfit.append((label, why))
    return FuturesMatch(venue, event_title, tuple(pairs), tuple(unfit))


class FuturesMatcher:
    def __init__(self, polymarket: PolymarketClient, kalshi: KalshiClient) -> None:
        self._polymarket = polymarket
        self._kalshi = kalshi

    async def find(self, named: list[OutcomeMarket], venue: Venue, anchor: str | None = None) -> FuturesMatch | None:
        """The venue's champion event for this question, paired.

        `anchor`: a venue market already linked to one of these outcomes;
        its event is used as is. Without one, the best-paired candidate
        event with at least min_pairs() pairs.
        """
        if not named or named[0].parent is None:
            return None
        comp = competition_of(named[0].parent.title, named[0].competition)
        if comp is None:
            return None
        if anchor is not None:
            event = await self._event_of(venue, anchor)
            return match_event(venue, comp, named, *event) if event is not None else None

        best: FuturesMatch | None = None
        for title, markets in await self._candidates(venue, comp):
            found = match_event(venue, comp, named, title, markets)
            if best is None or len(found.pairs) > len(best.pairs):
                best = found
        if best is None or len(best.pairs) < min_pairs(len(named)):
            return None
        return best

    async def _event_of(self, venue: Venue, external_id: str) -> tuple[str, list[dict[str, Any]]] | None:
        if venue == "kalshi":
            raw = await self._kalshi.fetch_market(external_id)
            ticker = raw.get("event_ticker") if raw else None
            if not ticker:
                return None
            return str(ticker), await self._kalshi.fetch_event(str(ticker))
        event = await self._polymarket.fetch_event_of_market(external_id)
        if event is None:
            return None
        return str(event.get("title", "")), [m for m in event.get("markets") or [] if isinstance(m, dict)]

    async def _candidates(self, venue: Venue, comp: Competition) -> list[tuple[str, list[dict[str, Any]]]]:
        found: list[tuple[str, list[dict[str, Any]]]] = []
        if venue == "kalshi":
            for series in comp.kalshi_series:
                for event in await self._kalshi.fetch_open_events(series):
                    title = " ".join(str(event.get(k) or "") for k in ("title", "sub_title")).strip()
                    found.append((title, [m for m in event.get("markets") or [] if isinstance(m, dict)]))
            return found
        seen: set[str] = set()
        for query in comp.polymarket_queries:
            for event in await self._polymarket.search_events(query):
                key = str(event.get("id") or event.get("slug"))
                if key in seen or event.get("closed") or not polymarket_champion_title(event.get("title"), comp):
                    continue
                seen.add(key)
                found.append((str(event.get("title", "")), [m for m in event.get("markets") or [] if isinstance(m, dict)]))
        return found
