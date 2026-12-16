"""Read-only adapter for Polymarket market data (Milestone 22.1).

Fetches from Polymarket's public Gamma API (no key needed) and
translates one market into our VenueQuote. Like hyperliquid.py, this is
the only module that knows Polymarket's URLs and field names.

Observed in the 22 probes (Nov 2026):
  - "outcomes" and "outcomePrices" are JSON lists encoded as STRINGS
    inside the JSON ("double-encoded"): '["Yes", "No"]'.
  - "bestBid" / "bestAsk" are numbers for the first outcome's token.
  - Rules are the market's "description"; a sports match is three
    separate binary markets (home win / draw / away win).
"""

import json
from datetime import datetime, timezone
from urllib.parse import quote, urlparse
from typing import Any

import httpx

from app.models.venue import VenueQuote, flipped_quote

GAMMA_URL = "https://gamma-api.polymarket.com"
CLOB_URL = "https://clob.polymarket.com"

REQUEST_TIMEOUT = httpx.Timeout(10.0, connect=5.0)


class PolymarketError(Exception):
    """Raised when a Polymarket request fails for any reason."""


class PolymarketClient:
    def __init__(self, http: httpx.AsyncClient) -> None:
        self._http = http

    async def fetch_market(self, market_id: str) -> dict[str, Any] | None:
        """One market by Gamma id, or None if Polymarket has no such market."""
        try:
            response = await self._http.get(
                f"{GAMMA_URL}/markets/{market_id}", timeout=REQUEST_TIMEOUT
            )
        except httpx.HTTPError as exc:
            raise PolymarketError(f"Polymarket request failed: {exc}") from exc
        if response.status_code == 404:
            return None
        if response.status_code != 200:
            raise PolymarketError(f"Polymarket returned HTTP {response.status_code}")
        data = response.json()
        if not isinstance(data, dict):
            raise PolymarketError(f"Unexpected market shape: {type(data).__name__}")
        return data

    async def fetch_event_of_market(self, market_id: str) -> dict[str, Any] | None:
        """The event a market belongs to, with all its markets (M5
        extension: venue-only participants). GET /markets/{id} leaves the
        event out, the list form (?id=) includes it."""
        markets = await self._get_list(f"{GAMMA_URL}/markets", {"id": market_id})
        events = markets[0].get("events") if markets else None
        event_id = events[0].get("id") if isinstance(events, list) and events and isinstance(events[0], dict) else None
        if event_id is None:
            return None
        try:
            response = await self._http.get(f"{GAMMA_URL}/events/{quote(str(event_id), safe='')}", timeout=REQUEST_TIMEOUT)
        except httpx.HTTPError as exc:
            raise PolymarketError(f"Polymarket request failed: {exc}") from exc
        if response.status_code != 200:
            return None
        data = response.json()
        return data if isinstance(data, dict) else None

    async def search_events(self, query: str) -> list[dict[str, Any]]:
        """Gamma public search: matching events, markets nested inside.

        Fuzzy and noisy (the 22 probe returned a 2024 Belgian election for
        an FOMC query), so results are only ever suggestions, filtered by
        the caller and confirmed by a person.
        """
        try:
            response = await self._http.get(
                f"{GAMMA_URL}/public-search",
                params={"q": query},
                timeout=REQUEST_TIMEOUT,
            )
        except httpx.HTTPError as exc:
            raise PolymarketError(f"Polymarket request failed: {exc}") from exc
        if response.status_code != 200:
            raise PolymarketError(f"Polymarket returned HTTP {response.status_code}")
        data = response.json()
        events = data.get("events") if isinstance(data, dict) else None
        return events if isinstance(events, list) else []
    
    async def find_markets(self, reference: str) -> list[dict[str, Any]]:
        """Markets matching what a person pasted (Milestone 22.5): a
        numeric id, a polymarket.com link, a slug, or plain words.

        Tried in order, stopping at the first that finds something:
        exact id -> market slug -> event slug (all its markets) -> the
        fuzzy public search (open events only).
        """
        ref = reference.strip()
        if ref.isdigit():
            market = await self.fetch_market(ref)
            return [market] if market is not None else []

        slug = reference_slug(ref)
        if slug is not None:
            markets = await self._get_list(f"{GAMMA_URL}/markets", {"slug": slug})
            if markets:
                return markets
            events = await self._get_list(f"{GAMMA_URL}/events", {"slug": slug})
            nested = [m for e in events for m in (e.get("markets") or []) if isinstance(m, dict)]
            if nested:
                return nested

        events = await self.search_events(ref)
        return [
            m
            for e in events
            if not e.get("closed")
            for m in (e.get("markets") or [])
            if isinstance(m, dict)
        ]

    async def _get_list(self, url: str, params: dict[str, str]) -> list[dict[str, Any]]:
        """GET a Gamma list endpoint; anything but a 200 list is "none"."""
        try:
            response = await self._http.get(url, params=params, timeout=REQUEST_TIMEOUT)
        except httpx.HTTPError as exc:
            raise PolymarketError(f"Polymarket request failed: {exc}") from exc
        if response.status_code != 200:
            return []
        data = response.json()
        return [item for item in data if isinstance(item, dict)] if isinstance(data, list) else []


    async def fetch_book(self, token_id: str) -> dict[str, Any]:
        """The CLOB order book for one outcome token (Milestone 22.4).

        Observed (22.4 probe): {"bids": [{"price": "0.25", "size": ...}],
        "asks": [...], "tick_size": "0.01", "min_order_size": "5", ...}
        with bids ASCENDING and asks DESCENDING: the best price of each
        is the LAST entry. Never walk this list as delivered; use
        polymarket_levels(), which sorts best-first.
        """
        try:
            response = await self._http.get(
                f"{CLOB_URL}/book", params={"token_id": token_id}, timeout=REQUEST_TIMEOUT
            )
        except httpx.HTTPError as exc:
            raise PolymarketError(f"Polymarket request failed: {exc}") from exc
        if response.status_code != 200:
            raise PolymarketError(f"Polymarket book returned HTTP {response.status_code}")
        data = response.json()
        if not isinstance(data, dict):
            raise PolymarketError(f"Unexpected book shape: {type(data).__name__}")
        return data

def reference_slug(reference: str) -> str | None:
    """The slug inside a pasted reference, or None for plain words.

    "https://polymarket.com/event/some-event/some-market?tid=1" ->
    "some-market"; "some-market" -> "some-market"; "Fed December" -> None.
    """
    if "/" in reference:
        parsed = urlparse(reference if "://" in reference else f"https://{reference}")
        segments = [segment for segment in parsed.path.split("/") if segment]
        return segments[-1] if segments else None
    return None if " " in reference else reference


def yes_token_id(raw_market: dict[str, Any]) -> str | None:
    """The CLOB token id of the market's FIRST outcome (the side our
    VenueQuote prices): clobTokenIds is double-encoded like outcomes."""
    tokens = _decode_list(raw_market.get("clobTokenIds"))
    return str(tokens[0]) if tokens else None


def no_token_id(raw_market: dict[str, Any]) -> str | None:
    """The CLOB token id of the market's SECOND outcome: in a binary
    market it pays exactly when the first does not. None if missing."""
    tokens = _decode_list(raw_market.get("clobTokenIds"))
    return str(tokens[1]) if len(tokens) > 1 else None


def is_yes_no_market(raw_market: dict[str, Any]) -> bool:
    """True when the outcomes are literally ["Yes", "No"] (any case),
    so the second token is the plain negation of the first."""
    outcomes = [str(o).strip().lower() for o in _decode_list(raw_market.get("outcomes"))]
    return outcomes == ["yes", "no"]


class NoSideToken(Exception):
    """This link can't honestly price our No side on this market."""


def side_token_id(
    raw_market: dict[str, Any], side: int, flipped: bool, match_level: str, *, paired_game: bool = False
) -> str | None:
    """The CLOB token that prices our `side` (0 Yes, 1 No) on a linked market.

    Our side 0 is the market's first outcome, or its SECOND on a flipped
    link (VenueLink.flipped: a game listing the away team first). Our
    side 1 is the other token. For comparable named outcomes require a
    verified two-team pairing. Otherwise the opposite token may describe
    a different outcome from the one requested.
    """
    ours, theirs = (no_token_id, yes_token_id) if flipped else (yes_token_id, no_token_id)
    if side == 0:
        return ours(raw_market)
    token = theirs(raw_market)
    if paired_game:
        tokens = _decode_list(raw_market.get("clobTokenIds"))
        if len(tokens) != 2 or not all(isinstance(t, str) and t.strip() for t in tokens) or tokens[0] == tokens[1]:
            raise NoSideToken
    if token is None or (match_level == "comparable" and not paired_game and not is_yes_no_market(raw_market)):
        raise NoSideToken
    return token


def polymarket_levels(raw_book: dict[str, Any]) -> tuple[list[tuple[float, float]], list[tuple[float, float]]]:
    """(asks, bids) as (price, size) pairs, sorted BEST FIRST:
    asks ascending, bids descending. Malformed levels are skipped."""

    def parse(levels: Any) -> list[tuple[float, float]]:
        parsed = []
        for level in levels if isinstance(levels, list) else []:
            try:
                parsed.append((float(level["price"]), float(level["size"])))
            except (KeyError, TypeError, ValueError):
                continue
        return [pair for pair in parsed if pair[1] > 0]

    asks = sorted(parse(raw_book.get("asks")))
    bids = sorted(parse(raw_book.get("bids")), reverse=True)
    return asks, bids


def _decode_list(value: Any) -> list[Any]:
    """'["Yes", "No"]' (a string) or ["Yes", "No"] (a list) -> a list."""
    if isinstance(value, list):
        return value
    if isinstance(value, str):
        try:
            decoded = json.loads(value)
        except ValueError:
            return []
        return decoded if isinstance(decoded, list) else []
    return []


def _number(value: Any) -> float | None:
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _time(value: Any) -> datetime | None:
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None


def polymarket_url(raw: dict[str, Any]) -> str | None:
    """The market's page on polymarket.com (M5): the event page with the
    market's slug when Gamma sends the event, else the market path, which
    polymarket.com redirects to its event. None without a slug.

    {"slug": "will-x", "events": [{"slug": "x-event"}]} ->
    "https://polymarket.com/event/x-event/will-x"
    """
    slug = raw.get("slug")
    if not isinstance(slug, str) or slug == "":
        return None
    events = raw.get("events")
    event_slug = events[0].get("slug") if isinstance(events, list) and events and isinstance(events[0], dict) else None
    # Each slug is one path segment: escaped, so "/", "?" or "#" in a slug
    # can't change the path or start a query (audit M5-9).
    if isinstance(event_slug, str) and event_slug != "":
        return f"https://polymarket.com/event/{quote(event_slug, safe='')}/{quote(slug, safe='')}"
    return f"https://polymarket.com/market/{quote(slug, safe='')}"


def polymarket_quote(raw: dict[str, Any], flipped: bool = False) -> VenueQuote:
    """Translate one Gamma market into a VenueQuote for its first outcome.

    bestBid/bestAsk refer to the first outcome's token, so the quote is
    for outcomes[0] ("Yes" in a yes/no market) and says so in side_label.
    flipped: price outcomes[1] instead (a game whose teams are listed the
    other way round from Hyperliquid's, VenueLink.flipped).
    """
    outcomes = _decode_list(raw.get("outcomes"))
    prices = _decode_list(raw.get("outcomePrices"))
    if raw.get("closed"):
        status = "closed"
    elif raw.get("active"):
        status = "active"
    else:
        status = "inactive"
    quote = VenueQuote(
        venue="polymarket",
        external_id=str(raw.get("id", "")),
        title=str(raw.get("question", "")),
        side_label=str(outcomes[0]) if outcomes else "Yes",
        bid=_number(raw.get("bestBid")),
        ask=_number(raw.get("bestAsk")),
        price=_number(prices[0]) if prices else None,
        status=status,
        closes_at=_time(raw.get("endDate")),
        rules=str(raw.get("description") or ""),
        fetched_at=datetime.now(timezone.utc),
        url=polymarket_url(raw),
        volume_24h=_number(raw.get("volume24hr")),
    )
    if not flipped:
        return quote
    return flipped_quote(
        quote,
        side_label=str(outcomes[1]) if len(outcomes) > 1 else "No",
        price=_number(prices[1]) if len(prices) > 1 else None,
    )
