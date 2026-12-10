"""A market on another venue, in domain app shape (M22)

Polymarket and Kalshi describe markets very differently;
each adapter (services/polymarket.py, services/kalshi.py)
translates its venue's raw response into VenueQuote, so
the rest of the app compares like with like and never learns
either venue's field names
"""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Venue = Literal["polymarket", "kalshi"]

# 22.2, decision 2: "identical" = same payout in every scenario
# "comparable" = same in the normal case, different at edges (and
# then a note stating how is required)
MatchLevel = Literal["identical", "comparable"]

# M5 extension, decision 1a: who made the link. "auto" links are always
# comparable, with a generated note, until a person reviews them.
LinkSource = Literal["person", "auto"]

class VenueQuote(BaseModel):
    """One binary market elsewhere, priced on its "Yes side."""

    model_config = ConfigDict(populate_by_name=True)

    venue: Venue
    external_id: str = Field(  # Polymarket id / Kalshi ticker
        validation_alias="externalId", serialization_alias="externalId"
    )
    title: str
    # The side the prices refer to: "Yes" for nearly every market
    side_label: str = Field(validation_alias="sideLabel", serialization_alias="sideLabel")
    # Best bid / best ask / a reference price for that side, in dollars
    # per $1 contract (0.43 = 43c). None when the venue reports none
    bid: float | None
    ask: float | None
    price: float | None
    status: str     # the venue's own word: "active", "closed", "open", ...
    closes_at: datetime | None = Field(validation_alias="closesAt", serialization_alias="closesAt")
    rules: str 
    fetched_at: datetime = Field(validation_alias="fetchedAt", serialization_alias="fetchedAt")
    # The market's page on the venue's own site (M5, decision 3b), for an
    # "Open on Polymarket / Kalshi" link. None when the venue's response
    # lacks what the address needs.
    url: str | None = None
    # Dollar volume over the last 24 hours, where the venue gives one
    # (Polymarket). None for Kalshi, whose volume is in contracts.
    volume_24h: float | None = Field(default=None, validation_alias="volume24h", serialization_alias="volume24h")

def flipped_quote(quote: VenueQuote, side_label: str, price: float | None = None) -> VenueQuote:
    """The same binary market priced on its OTHER outcome: what pays when
    the quoted one doesn't. Buying it at 1 - p meets a bid of p on the
    quoted side, so its ask is 1 - bid and its bid is 1 - ask. `price`
    is the venue's own figure for that outcome when it gives one."""

    def other(value: float | None) -> float | None:
        # round(): 1 - 0.74 is 0.26000000000000004 in binary floating point.
        return None if value is None else round(1 - value, 6)

    return quote.model_copy(update={
        "side_label": side_label,
        "bid": other(quote.ask),
        "ask": other(quote.bid),
        "price": price if price is not None else other(quote.price),
    })


class VenueLink(BaseModel):
    """A link: one HL outcome <-> one external market, confirmed by a
    person or made by the auto-linker (source)."""

    model_config = ConfigDict(populate_by_name=True)

    id: int
    market_id: str = Field(validation_alias="marketId", serialization_alias="marketId")
    venue: Venue
    external_id: str = Field(validation_alias="externalId", serialization_alias="externalId")
    match_level: MatchLevel = Field(validation_alias="matchLevel", serialization_alias="matchLevel")
    note: str
    created_at: datetime = Field(validation_alias="createdAt", serialization_alias="createdAt")
    source: LinkSource = "person"
    # The venue market lists the two sides the other way round: our side 0
    # is its SECOND outcome (a Polymarket game moneyline puts the away
    # team first, Hyperliquid the home team). Quotes and estimates for
    # this link price that second outcome.
    flipped: bool = False


class LinkReview(BaseModel):
    """Request body for PATCH /links/{id}: a person reviewed the link
    (usually an automatic one) and states its level and note."""

    model_config = ConfigDict(populate_by_name=True)

    match_level: MatchLevel = Field(validation_alias="matchLevel", serialization_alias="matchLevel")
    note: str = ""


class LinkTarget(BaseModel):
    """one outcome-to-market pair inside a confirmation"""

    model_config = ConfigDict(populate_by_name=True)

    market_id: str = Field(validation_alias="marketId", serialization_alias="marketId")
    external_id: str = Field(validation_alias="externalId", serialization_alias="externalId")
    # See VenueLink.flipped.
    flipped: bool = False

class LinkGroupCreate(BaseModel):
    """Request body for POST /links: a whole match confirmed at once
    (decision 1), all with the same venue, level, and note."""

    model_config = ConfigDict(populate_by_name=True)

    venue: Venue
    match_level: MatchLevel = Field(validation_alias="matchLevel", serialization_alias="matchLevel")
    note: str = ""
    links: list[LinkTarget] = Field(min_length=1)


class SuggestedPair(BaseModel):
    """One Hyperliquid outcome and the external market it seems to match."""

    model_config = ConfigDict(populate_by_name=True)

    market_id: str = Field(validation_alias="marketId", serialization_alias="marketId")
    outcome_label: str = Field(validation_alias="outcomeLabel", serialization_alias="outcomeLabel")
    quote: VenueQuote


class Suggestion(BaseModel):
    """A candidate match on one venue, for a person to confirm (22.2)."""

    model_config = ConfigDict(populate_by_name=True)

    venue: Venue
    event_title: str = Field(validation_alias="eventTitle", serialization_alias="eventTitle")
    pairs: list[SuggestedPair]
    # Hyperliquid outcomes with no counterpart found (always the fallback).
    unmatched: list[str]
    # One market's full rules: what the person compares before confirming.
    rules: str


class VenueOutcome(BaseModel):
    """A participant that only Polymarket and/or Kalshi list (M5
    extension, decision 5a), read from the venue events behind a
    question's links: e.g. the 49ers in the Super Bowl winner question.
    It can't be traded in Cross, only opened on its venue."""

    model_config = ConfigDict(populate_by_name=True)

    label: str
    # One quote per venue that lists it, Polymarket first.
    quotes: list[VenueQuote]


class ElsewhereEntry(BaseModel):
    """A confirmed link plus its live quote, or why there is none."""

    model_config = ConfigDict(populate_by_name=True)

    link: VenueLink
    quote: VenueQuote | None
    error: str | None
