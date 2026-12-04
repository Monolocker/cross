"""Suggested cross-venue matches for football questions (Milestone 22.2).

Suggestions are only candidates: a person reads both venues' rules and
confirms (or ignores) them. Scope, decision 3: Hyperliquid's three-way
football match questions ("Competition: Team A v Team B" with the
outcomes Team A / Draw / Team B), on Polymarket and Kalshi.

Matching uses WORD BOUNDARIES throughout: the 22 probe's substring
match found "nfl" inside "inflation".

22.2b: venues name clubs differently ("AEK Athens" on Hyperliquid and
Kalshi, plain "AEK" on Polymarket), so a team counts as present if ANY
of its distinctive words appears, and the search tries several queries
because Polymarket's relevance varies with the wording.
"""

import logging
import re
import time
import unicodedata
from datetime import datetime, timedelta
from typing import Any

from app.models.market import OutcomeMarket
from app.models.venue import SuggestedPair, Suggestion
from app.services.kalshi import KalshiClient, kalshi_quote
from app.services.polymarket import PolymarketClient, polymarket_quote

logger = logging.getLogger(__name__)

# Letters that Unicode does not decompose into "base letter + accent",
# mapped by hand to their plain spelling (22.2c).
FOLD_TABLE = str.maketrans({
    "ø": "o", "Ø": "O", "æ": "ae", "Æ": "AE", "ß": "ss",
    "ł": "l", "Ł": "L", "đ": "d", "Đ": "D", "ı": "i",
})


def fold(text: str | None) -> str:
    """'Fenerbahçe' -> 'Fenerbahce', 'Bodø' -> 'Bodo' (22.2c).

    Hyperliquid writes "Fenerbahce", Polymarket "Fenerbahçe". NFKD
    normalization splits "ç" into "c" plus a combining cedilla, and the
    combining marks are then dropped; FOLD_TABLE covers letters that do
    not decompose. Applied to BOTH sides of every comparison.
    """
    decomposed = unicodedata.normalize("NFKD", (text or "").translate(FOLD_TABLE))
    return "".join(c for c in decomposed if not unicodedata.combining(c))

# Words too common in club names to identify a team ("FC Bayern Munich").
GENERIC_WORDS = {
    "fc", "fk", "afc", "cf", "ac", "sc", "as", "rc", "sk", "city", "united",
    "club", "the", "real", "de", "sporting",
}
# Words too common in competition names to identify a league.
GENERIC_COMPETITION_WORDS = {"league", "game", "cup", "the", "of", "matchday"}

KALSHI_SERIES_TTL_SECONDS = 24 * 3600  # decision 3: cache the list a day

# Hyperliquid competition name (as normalized by competition_key) ->
# Kalshi's three-way game series for it. Word overlap alone found only
# the Premier League (Dec 2026): Kalshi titles the others "Serie A Game",
# "Bundesliga Game", "Ligue 1 Game", "La Liga Game", which share one
# distinctive word at most with "Italian Serie A" etc., and look-alikes
# exist in other sports ("Italy Serie A Game" is basketball,
# "Bundesliga Basketball Game", "Austrian Bundesliga Game",
# "UEFA Women Europa Cup Game"). Unknown competitions fall back to
# word overlap.
KALSHI_GAME_SERIES = {
    "english premier league": "KXEPLGAME",
    "italian serie a": "KXSERIEAGAME",
    "bundesliga": "KXBUNDESLIGAGAME",
    "french ligue 1": "KXLIGUE1GAME",
    "spanish la liga": "KXLALIGAGAME",
    "uefa champions league": "KXUCLGAME",
    "uefa europa league": "KXUELGAME",
    "uefa conference league": "KXUECLGAME",
    "uefa europa conference league": "KXUECLGAME",
}

# Short names other venues use where no word of the full name appears
# (Kalshi: "Toulouse vs PSG", "Bilbao vs Real Madrid"). Keyed by
# alias_key(), i.e. a team's distinctive words, lower-cased, so
# "Paris Saint-Germain FC" and "Paris Saint Germain" share one entry.
TEAM_ALIASES = {
    "paris saint germain": ["PSG"],
    "athletic": ["Bilbao"],  # Athletic Club
    "olympique lyonnais": ["Lyon"],
    "hamburger": ["Hamburg"],  # Hamburger SV
    "cologne": ["Koln"],  # FC Cologne; Kalshi writes "FC Köln"
    "borussia monchengladbach": ["Gladbach"],  # Kalshi: "M´gladbach"
    "internazionale milano": ["Inter"],
}

# The same two teams meet more than once a season; a candidate event must
# be within this window of Hyperliquid's kickoff to be the same match.
SAME_MATCH_WINDOW = timedelta(days=1)


def has_word(text: str | None, word: str) -> bool:
    return re.search(rf"\b{re.escape(fold(word))}\b", fold(text), re.IGNORECASE) is not None


def team_words(team: str) -> list[str]:
    """A team's distinctive words, in name order: 'AEK Athens' ->
    ['AEK', 'Athens']; 'FC Shakhtar Donetsk' -> ['Shakhtar', 'Donetsk'].

    Three letters is enough ("AEK", "PSG"); generic club words are
    skipped. With no distinctive word at all ('Sporting CP'), the full
    name is used, which is more specific, not less.
    """
       # [^\W\d_]+ = runs of letters in ANY alphabet; [A-Za-z]+ would cut
    # "Fenerbahçe" into "Fenerbah" and "e". Folding first keeps it whole.
    words = [
        w for w in re.findall(r"[^\W\d_]+", fold(team))
        if w.lower() not in GENERIC_WORDS and len(w) >= 3
    ]
    return words or [team.strip()]


def alias_key(team: str) -> str:
    """'Paris Saint-Germain FC' -> 'paris saint germain'; the key into
    TEAM_ALIASES."""
    return " ".join(w.lower() for w in team_words(team))


def team_present(text: str | None, team: str) -> bool:
    """True if ANY distinctive word of the team, or a known alias of it
    (TEAM_ALIASES), appears as a whole word.

    Deliberately loose (22.2b): a missed match is invisible, a wrong
    candidate is visible and a person rejects it. Every other check
    (both teams, open event, date window) still applies.
    """
    words = team_words(team) + TEAM_ALIASES.get(alias_key(team), [])
    return any(has_word(text, word) for word in words)


def search_queries(home: str, away: str) -> list[str]:
    """Polymarket queries to try in order, without duplicates.

    In the 22.2b probe, "AEK Real Madrid" found the match while "Athens
    Madrid" and "AEK Athens Real Madrid" did not; no single wording can
    be trusted, so several are tried.
    """
    home_words, away_words = team_words(home), team_words(away)
    candidates = [
        f"{home_words[0]} {away_words[0]}",  # first distinctive words
        f"{home} {away}",  # full names
        f"{max(home_words, key=len)} {max(away_words, key=len)}",  # longest
    ]
    return list(dict.fromkeys(candidates))  # dedupe, keeping order


def near(value: Any, target: datetime | None) -> bool:
    """True if an ISO time is within SAME_MATCH_WINDOW of `target`.

    Missing or unparseable times pass: the person confirming sees the
    event anyway, and a missing field should not hide a real match.
    """
    if target is None or not value:
        return True
    try:
        when = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return True
    return abs(when - target) <= SAME_MATCH_WINDOW


def parse_match_title(title: str) -> tuple[str, str, str] | None:
    """'UEFA Champions League Matchday 4: Shakhtar v Sporting CP'
    -> ('UEFA Champions League', 'Shakhtar', 'Sporting CP')."""
    competition, sep, teams = title.partition(":")
    if not sep or " v " not in teams:
        return None
    home, away = (t.strip() for t in teams.split(" v ", 1))
    competition = re.sub(r"\bMatchday\s+\d+\b", "", competition).strip()
    return competition, home, away


def kalshi_team_market(
    markets: list[dict[str, Any]], label: str, others: list[str]
) -> dict[str, Any] | None:
    """The Kalshi market whose Yes side is the team `label`.

    Loose word matching alone can name the wrong market when both teams
    share a word ("Manchester United" and "Manchester City" both reduce
    to "Manchester"; "Inter Milan" matches AC Milan's "Milan"). So, in
    order: an exact name, then a market naming this team but none of
    `others`, then any market naming this team. The tie market never
    counts.
    """
    teams = [m for m in markets if not has_word(m.get("yes_sub_title"), "tie")]
    wanted = fold(label).strip().lower()
    exact = next((m for m in teams if fold(m.get("yes_sub_title")).strip().lower() == wanted), None)
    if exact is not None:
        return exact
    named = [m for m in teams if team_present(m.get("yes_sub_title"), label)]
    only_this = next(
        (m for m in named if not any(team_present(m.get("yes_sub_title"), o) for o in others)),
        None,
    )
    return only_this or next(iter(named), None)


def competition_key(competition: str) -> str:
    """'Italian  Serie A' -> 'italian serie a'; the key into KALSHI_GAME_SERIES."""
    return " ".join(re.findall(r"\w+", fold(competition).lower()))


def competition_words(competition: str) -> set[str]:
    return {
        w.lower() for w in re.findall(r"[^\W\d_]+", fold(competition))
        if w.lower() not in GENERIC_COMPETITION_WORDS and len(w) >= 3
    }


class SuggestionFinder:
    def __init__(self, polymarket: PolymarketClient, kalshi: KalshiClient) -> None:
        self._polymarket = polymarket
        self._kalshi = kalshi
        self._series: list[dict[str, Any]] = []
        self._series_fetched_at = 0.0

    async def find(self, members: list[OutcomeMarket]) -> list[Suggestion]:
        """Candidates on each venue for one Hyperliquid football question.

        `members` are the question's outcomes (named + fallback). A venue
        that errors or finds nothing simply contributes no suggestion.
        """
        if not members or members[0].parent is None or members[0].parent.title is None:
            return []
        parsed = parse_match_title(members[0].parent.title)
        if parsed is None:
            return []
        competition, home, away = parsed

        suggestions = []
        for find_on_venue in (self._polymarket_suggestion, self._kalshi_suggestion):
            try:
                found = await find_on_venue(members, competition, home, away)
            except Exception:
                logger.exception("Suggestion lookup failed")
                found = None
            if found is not None:
                suggestions.append(found)
        return suggestions

    async def _polymarket_suggestion(
        self, members: list[OutcomeMarket], competition: str, home: str, away: str
    ) -> Suggestion | None:
        kickoff = members[0].event_at
        event = None
        for query in search_queries(home, away):
            events = await self._polymarket.search_events(query)
            event = next(
                (e for e in events
                 if team_present(e.get("title"), home)
                 and team_present(e.get("title"), away)
                 and not e.get("closed")
                 and near(e.get("endDate"), kickoff)),
                None,
            )
            if event is not None:
                break
        if event is None:
            return None
        markets = event.get("markets") or []

        def pick(member: OutcomeMarket) -> dict[str, Any] | None:
            label = member.parent.outcome_label if member.parent else ""
            if label == "Draw":
                return next((m for m in markets if has_word(m.get("question"), "draw")), None)
            return next(
                (m for m in markets
                 if team_present(m.get("question"), label)
                 and not has_word(m.get("question"), "draw")),
                None,
            )

        return self._build("polymarket", str(event.get("title", "")), members, pick, polymarket_quote)

    async def _kalshi_suggestion(
        self, members: list[OutcomeMarket], competition: str, home: str, away: str
    ) -> Suggestion | None:
        for ticker in await self._kalshi_series_tickers(competition):
            for event in await self._kalshi.fetch_open_events(ticker):
                markets = event.get("markets") or []
                # Kalshi's event title uses short names ("Toulouse vs PSG");
                # the markets' yes_sub_title carry the same names, so both
                # are searched.
                text = " / ".join(
                    [str(event.get("title", ""))] + [str(m.get("yes_sub_title", "")) for m in markets]
                )
                if not (team_present(text, home) and team_present(text, away)):
                    continue
                if markets and not near(markets[0].get("occurrence_datetime"), members[0].event_at):
                    continue

                def pick(member: OutcomeMarket) -> dict[str, Any] | None:
                    label = member.parent.outcome_label if member.parent else ""
                    if label == "Draw":
                        return next((m for m in markets if has_word(m.get("yes_sub_title"), "tie")), None)
                    return kalshi_team_market(markets, label, [t for t in (home, away) if t != label])

                return self._build("kalshi", str(event.get("title", "")), members, pick, kalshi_quote)
        return None

    async def _kalshi_series_tickers(self, competition: str) -> list[str]:
        """Kalshi game series to search for one competition.

        A known competition maps to exactly one series (KALSHI_GAME_SERIES),
        with no need for the large series list. Otherwise, soccer game
        series whose titles share at least two distinctive words with the
        competition, at most three of them.
        """
        known = KALSHI_GAME_SERIES.get(competition_key(competition))
        if known is not None:
            return [known]
        wanted = competition_words(competition)
        series = [
            s for s in await self._kalshi_series()
            if s.get("category") == "Sports"
            # Kalshi tags each series with its sport; "Italy Serie A
            # Game" is tagged Basketball.
            and "Soccer" in (s.get("tags") or [])
            and has_word(s.get("title"), "game")
            # "women" also covers "Women's" and "UEFA Women Europa Cup Game"
            and not has_word(s.get("title"), "women")
            and len(wanted & competition_words(str(s.get("title", "")))) >= 2
        ]
        return [str(s.get("ticker")) for s in series[:3]]

    async def _kalshi_series(self) -> list[dict[str, Any]]:
        if not self._series or time.monotonic() - self._series_fetched_at > KALSHI_SERIES_TTL_SECONDS:
            self._series = await self._kalshi.fetch_series()
            self._series_fetched_at = time.monotonic()
        return self._series

    @staticmethod
    def _build(venue, event_title, members, pick, to_quote) -> Suggestion | None:
        pairs: list[SuggestedPair] = []
        unmatched: list[str] = []
        for member in members:
            label = member.parent.outcome_label if member.parent else member.question
            raw = pick(member) if member.parent and member.parent.role == "named" else None
            if raw is None:
                unmatched.append(label)
            else:
                pairs.append(SuggestedPair(market_id=member.id, outcome_label=label, quote=to_quote(raw)))
        if not pairs:
            return None
        return Suggestion(
            venue=venue,
            event_title=event_title,
            pairs=pairs,
            unmatched=unmatched,
            rules=pairs[0].quote.rules,
        )