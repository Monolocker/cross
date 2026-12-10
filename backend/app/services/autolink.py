"""Automatic venue links (M5 extension, decisions 1a, 2b, 3a).

The owner asked (2026-12-09) for comparable markets to be linked
already when someone opens Cross. Every run looks at the live snapshot
and links, on Polymarket and Kalshi:

  - football three-way matches, through SuggestionFinder (the same
    candidates the "Find on other venues" tool shows);
  - NFL and NBA games, through GameMatcher (a Polymarket game whose
    teams are listed the other way round is saved as a flipped link);
  - season-winner questions ("2026/2027 NBA winner", "2026/2027 UEFA
    Champions League winner"...), through FuturesMatcher: each named
    team with its market in the venue's champion event (2026-12-10).

A candidate is saved only when ALL of these hold, because no person
looks first:

  - every named outcome of the question pairs up (a partial match is
    left for a person), each with a different venue market; for a
    season-winner question, enough teams pair to identify the event
    (futures_matching.min_pairs) and each team that pairs is linked,
    while a team the venue doesn't list stays unlinked;
  - none of the outcomes is linked to that venue yet (a season-winner
    question links its still-unlinked teams, inside the event an
    existing link already points to);
  - no pair was rejected before (a person removed it: decision 3a);
  - every venue market is open and closes within AUTO_CLOSE_WINDOW of
    our event, which also passes the shared close-date check
    (linking_rules.close_gap); a season-winner market closes within the
    season window of our resolve-by date (linking_rules.season_fits);
  - the whole question is saved in one transaction.

Auto links are "comparable", never "identical", with a note saying they
were matched automatically and the rules were not reviewed.

Off unless CROSS_AUTO_LINK=1: the backend usually runs with --reload,
so turning it on is the owner's step after reading a dry run
(scripts/autolink_dry_run.py), never a side effect of a code change.
"""

import asyncio
import logging
import os
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from app.models.market import OutcomeMarket
from app.models.venue import LinkGroupCreate, LinkTarget, Venue, VenueLink, VenueQuote
from app.services.futures_matching import FuturesMatcher, competition_of, is_futures_question
from app.services.game_matching import GameMatcher, parse_game
from app.services.linking_rules import close_gap
from app.services.links import DuplicateLinkError, LinkStore
from app.services.suggestions import SuggestionFinder, parse_match_title

logger = logging.getLogger(__name__)

RUN_INTERVAL_SECONDS = 15 * 60
FIRST_RUN_DELAY_SECONDS = 30  # let the first snapshot and book sweep land
# Every family linked here is a single game: the venue market must
# settle within two days of our kickoff (Kalshi's expected expiration is
# the final whistle, Polymarket's endDate the start time).
AUTO_CLOSE_WINDOW = timedelta(days=2)
OPEN_STATUSES = {"active", "open"}
VENUES: tuple[Venue, ...] = ("polymarket", "kalshi")


def enabled() -> bool:
    return os.environ.get("CROSS_AUTO_LINK", "0").strip() == "1"


@dataclass(frozen=True)
class PlannedLink:
    market_id: str
    label: str
    # Priced on the outcome paired with our side 0.
    quote: VenueQuote
    # Our side 0 is the venue market's second outcome (VenueLink.flipped).
    flipped: bool = False


@dataclass(frozen=True)
class PlannedGroup:
    venue: Venue
    question: str
    kickoff: datetime | None
    links: tuple[PlannedLink, ...]
    # The venue's champion event, for a season-winner question.
    event_title: str | None = None

    def note(self) -> str:
        if self.event_title is not None:
            return f"Matched automatically on team name in {self.event_title} (same season). Rules not reviewed."
        when = (
            f" ({self.kickoff:%b} {self.kickoff.day}, {self.kickoff:%H:%M} UTC)" if self.kickoff is not None else ""
        )
        return f"Matched automatically on teams and kickoff{when}. Rules not reviewed."


def quote_fits(quote: VenueQuote, member: OutcomeMarket) -> str | None:
    """Why this venue market can't be linked automatically, or None."""
    if quote.status.lower() not in OPEN_STATUSES:
        return f"venue market is {quote.status or 'not open'}"
    if quote.closes_at is None or member.event_at is None:
        return "no close time to check"
    if abs(quote.closes_at - member.event_at) > AUTO_CLOSE_WINDOW:
        return "closes too far from our event"
    if close_gap(member.event_at, member.resolves_by, quote.closes_at) is not None:
        return "fails the close-date check"
    return None


class AutoLinker:
    def __init__(
        self,
        store: LinkStore,
        suggestions: SuggestionFinder,
        games: GameMatcher,
        markets: Callable[[], Awaitable[list[OutcomeMarket]]],
        futures: FuturesMatcher | None = None,
    ) -> None:
        self._store = store
        self._suggestions = suggestions
        self._games = games
        self._futures = futures
        self._markets = markets
        self.last_run_at: datetime | None = None
        self.last_created = 0

    async def run_forever(self) -> None:
        if not enabled():
            logger.info("Auto-linking is off (set CROSS_AUTO_LINK=1 to turn it on)")
            return
        await asyncio.sleep(FIRST_RUN_DELAY_SECONDS)
        while True:
            try:
                await self.run_once()
            except Exception:
                logger.exception("Auto-link run failed")
            await asyncio.sleep(RUN_INTERVAL_SECONDS)

    async def run_once(self, dry_run: bool = False) -> list[PlannedGroup]:
        """Plan (and unless dry_run, save) every automatic link the live
        markets allow. Returns the groups planned."""
        markets = [m for m in await self._markets() if m.status == "open"]
        links = await asyncio.to_thread(self._store.all_links)
        linked = {(link.market_id, link.venue) for link in links}
        taken = {(link.venue, link.external_id) for link in links}
        rejected = await asyncio.to_thread(self._store.rejections)

        planned: list[PlannedGroup] = []
        families = [
            *await self._football(markets, linked),
            *await self._games_plan(markets, linked),
            *await self._futures_plan(markets, links, taken, rejected),
        ]
        for venue, group in families:
            refused = self._refusal(group, linked, taken, rejected)
            if refused is not None:
                logger.info("Auto-link skipped %s on %s: %s", group.question, venue, refused)
                continue
            planned.append(group)
            for link in group.links:
                linked.add((link.market_id, venue))
                taken.add((venue, link.quote.external_id))

        created = 0
        if not dry_run:
            for group in planned:
                try:
                    saved = await asyncio.to_thread(
                        self._store.create_group,
                        LinkGroupCreate(
                            venue=group.venue,
                            match_level="comparable",
                            note=group.note(),
                            links=[
                                LinkTarget(market_id=l.market_id, external_id=l.quote.external_id, flipped=l.flipped)
                                for l in group.links
                            ],
                        ),
                        "auto",
                    )
                    created += len(saved)
                    logger.info("Auto-linked %s on %s (%d links)", group.question, group.venue, len(saved))
                except DuplicateLinkError as exc:
                    # A person linked one of these outcomes meanwhile.
                    logger.info("Auto-link of %s on %s lost a race: %s", group.question, group.venue, exc)
            self.last_run_at = datetime.now(timezone.utc)
            self.last_created = created
        return planned

    @staticmethod
    def _refusal(
        group: PlannedGroup,
        linked: set[tuple[str, Venue]],
        taken: set[tuple[Venue, str]],
        rejected: set[tuple[str, Venue, str]],
    ) -> str | None:
        ids = [link.quote.external_id for link in group.links]
        if len(set(ids)) != len(ids):
            return "two outcomes paired with one venue market"
        for link in group.links:
            if (link.market_id, group.venue) in linked:
                return f"{link.label} is already linked"
            if (group.venue, link.quote.external_id) in taken:
                return f"{link.quote.external_id} is already linked to another outcome"
            if (link.market_id, group.venue, link.quote.external_id) in rejected:
                return f"{link.label} was rejected before"
        return None

    async def _football(
        self, markets: list[OutcomeMarket], linked: set[tuple[str, Venue]]
    ) -> list[tuple[Venue, PlannedGroup]]:
        questions: dict[str, list[OutcomeMarket]] = {}
        for market in markets:
            if market.parent is not None and market.parent.title and parse_match_title(market.parent.title):
                questions.setdefault(market.parent.id, []).append(market)

        found: list[tuple[Venue, PlannedGroup]] = []
        for members in questions.values():
            named = [m for m in members if m.parent is not None and m.parent.role == "named"]
            if not named:
                continue
            open_venues = [v for v in VENUES if not any((m.id, v) in linked for m in named)]
            if not open_venues:
                continue
            for suggestion in await self._suggestions.find(members):
                if suggestion.venue not in open_venues:
                    continue
                by_id = {m.id: m for m in named}
                pairs = [p for p in suggestion.pairs if p.market_id in by_id]
                title = named[0].parent.title if named[0].parent else ""
                if len(pairs) != len(named):
                    logger.info("Auto-link skipped %s on %s: not every outcome matched", title, suggestion.venue)
                    continue
                unfit = next(
                    (f"{p.outcome_label}: {why}" for p in pairs if (why := quote_fits(p.quote, by_id[p.market_id]))),
                    None,
                )
                if unfit is not None:
                    logger.info("Auto-link skipped %s on %s: %s", title, suggestion.venue, unfit)
                    continue
                found.append((
                    suggestion.venue,
                    PlannedGroup(
                        venue=suggestion.venue,
                        question=title or "",
                        kickoff=named[0].event_at,
                        links=tuple(PlannedLink(p.market_id, p.outcome_label, p.quote) for p in pairs),
                    ),
                ))
        return found

    async def _games_plan(
        self, markets: list[OutcomeMarket], linked: set[tuple[str, Venue]]
    ) -> list[tuple[Venue, PlannedGroup]]:
        found: list[tuple[Venue, PlannedGroup]] = []
        for market in markets:
            game = parse_game(market)
            if game is None:
                continue
            for venue in VENUES:
                if (market.id, venue) in linked:
                    continue
                try:
                    match = await self._games.find(market, venue)
                except Exception:
                    logger.exception("Game lookup failed for %s on %s", market.question, venue)
                    continue
                if match is None:
                    continue
                why = quote_fits(match.quote, market)
                if why is not None:
                    logger.info("Auto-link skipped %s on %s: %s", market.question, venue, why)
                    continue
                found.append((
                    venue,
                    PlannedGroup(
                        venue=venue,
                        question=market.question,
                        kickoff=market.event_at,
                        links=(PlannedLink(market.id, market.sides[0].label, match.quote, match.flipped),),
                    ),
                ))
        return found

    async def _futures_plan(
        self,
        markets: list[OutcomeMarket],
        links: list[VenueLink],
        taken: set[tuple[Venue, str]],
        rejected: set[tuple[str, Venue, str]],
    ) -> list[tuple[Venue, PlannedGroup]]:
        if self._futures is None:
            return []
        questions: dict[str, list[OutcomeMarket]] = {}
        for market in markets:
            parent = market.parent
            if (
                parent is not None
                and parent.role == "named"
                and is_futures_question(parent.title)
                and competition_of(parent.title, market.competition) is not None
            ):
                questions.setdefault(parent.id, []).append(market)

        found: list[tuple[Venue, PlannedGroup]] = []
        for named in questions.values():
            title = (named[0].parent.title if named[0].parent else None) or ""
            ids = {m.id for m in named}
            for venue in VENUES:
                existing = [l for l in links if l.venue == venue and l.market_id in ids]
                linked_here = {l.market_id for l in existing}
                if len(linked_here) == len(named):
                    continue
                # The event a person (or an earlier run) chose wins.
                anchor = next((l.external_id for l in sorted(existing, key=lambda l: l.source != "person")), None)
                try:
                    match = await self._futures.find(named, venue, anchor)
                except Exception:
                    logger.exception("Futures lookup failed for %s on %s", title, venue)
                    continue
                if match is None:
                    logger.info("Auto-link skipped %s on %s: no champion event found", title, venue)
                    continue
                for label, why in match.unfit:
                    logger.info("Auto-link skipped %s: %s on %s: %s", title, label, venue, why)
                new: list[PlannedLink] = []
                for pair in match.pairs:
                    label = (pair.member.parent.outcome_label if pair.member.parent else None) or pair.member.question
                    if pair.member.id in linked_here:
                        continue
                    if (venue, pair.quote.external_id) in taken:
                        logger.info("Auto-link skipped %s: %s on %s: venue market already linked", title, label, venue)
                        continue
                    if (pair.member.id, venue, pair.quote.external_id) in rejected:
                        logger.info("Auto-link skipped %s: %s on %s: rejected before", title, label, venue)
                        continue
                    new.append(PlannedLink(pair.member.id, label, pair.quote))
                if new:
                    found.append((
                        venue,
                        PlannedGroup(venue=venue, question=title, kickoff=None, links=tuple(new), event_title=match.event_title),
                    ))
        return found
