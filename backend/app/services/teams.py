"""NFL and NBA teams as each venue names them (M5 extension).

Loose word matching can't tell the two Los Angeles or New York teams
apart: Kalshi writes "Los Angeles R" / "Los Angeles C" and "New York G"
/ "New York J", Polymarket writes nicknames ("Rams", "Chargers"), and
Hyperliquid writes full names ("Los Angeles Rams"). So these two
leagues use a table instead.

Checked against live data on 2026-12-09: Kalshi's KXNFLGAME / KXNBAGAME
yes_sub_title values, Polymarket's moneyline outcomes ("Vikings",
"Patriots", "Bulls", "Magic"), and Hyperliquid's game questions
("NFL Regular Season: Atlanta Falcons v Detroit Lions").
"""

import re
from dataclasses import dataclass

from app.services.suggestions import fold


@dataclass(frozen=True)
class Team:
    league: str  # "NFL" | "NBA"
    name: str  # Hyperliquid's full name: "Los Angeles Rams"
    kalshi: str  # Kalshi's yes_sub_title: "Los Angeles R"
    nicknames: tuple[str, ...]  # Polymarket's outcome names: ("Rams",)


def _nfl(name: str, kalshi: str, *nicknames: str) -> Team:
    return Team("NFL", name, kalshi, nicknames or (name.rsplit(" ", 1)[1],))


def _nba(name: str, kalshi: str, *nicknames: str) -> Team:
    return Team("NBA", name, kalshi, nicknames or (name.rsplit(" ", 1)[1],))


TEAMS: tuple[Team, ...] = (
    _nfl("Arizona Cardinals", "Arizona"),
    _nfl("Atlanta Falcons", "Atlanta"),
    _nfl("Baltimore Ravens", "Baltimore"),
    _nfl("Buffalo Bills", "Buffalo"),
    _nfl("Carolina Panthers", "Carolina"),
    _nfl("Chicago Bears", "Chicago"),
    _nfl("Cincinnati Bengals", "Cincinnati"),
    _nfl("Cleveland Browns", "Cleveland"),
    _nfl("Dallas Cowboys", "Dallas"),
    _nfl("Denver Broncos", "Denver"),
    _nfl("Detroit Lions", "Detroit"),
    _nfl("Green Bay Packers", "Green Bay"),
    _nfl("Houston Texans", "Houston"),
    _nfl("Indianapolis Colts", "Indianapolis"),
    _nfl("Jacksonville Jaguars", "Jacksonville"),
    _nfl("Kansas City Chiefs", "Kansas City"),
    _nfl("Las Vegas Raiders", "Las Vegas"),
    _nfl("Los Angeles Chargers", "Los Angeles C"),
    _nfl("Los Angeles Rams", "Los Angeles R"),
    _nfl("Miami Dolphins", "Miami"),
    _nfl("Minnesota Vikings", "Minnesota"),
    _nfl("New England Patriots", "New England"),
    _nfl("New Orleans Saints", "New Orleans"),
    _nfl("New York Giants", "New York G"),
    _nfl("New York Jets", "New York J"),
    _nfl("Philadelphia Eagles", "Philadelphia"),
    _nfl("Pittsburgh Steelers", "Pittsburgh"),
    _nfl("San Francisco 49ers", "San Francisco"),
    _nfl("Seattle Seahawks", "Seattle"),
    _nfl("Tampa Bay Buccaneers", "Tampa Bay", "Buccaneers", "Bucs"),
    _nfl("Tennessee Titans", "Tennessee"),
    _nfl("Washington Commanders", "Washington"),
    _nba("Atlanta Hawks", "Atlanta"),
    _nba("Boston Celtics", "Boston"),
    _nba("Brooklyn Nets", "Brooklyn"),
    _nba("Charlotte Hornets", "Charlotte"),
    _nba("Chicago Bulls", "Chicago"),
    _nba("Cleveland Cavaliers", "Cleveland", "Cavaliers", "Cavs"),
    _nba("Dallas Mavericks", "Dallas", "Mavericks", "Mavs"),
    _nba("Denver Nuggets", "Denver"),
    _nba("Detroit Pistons", "Detroit"),
    _nba("Golden State Warriors", "Golden State"),
    _nba("Houston Rockets", "Houston"),
    _nba("Indiana Pacers", "Indiana"),
    _nba("Los Angeles Clippers", "Los Angeles C"),
    _nba("Los Angeles Lakers", "Los Angeles L"),
    _nba("Memphis Grizzlies", "Memphis"),
    _nba("Miami Heat", "Miami"),
    _nba("Milwaukee Bucks", "Milwaukee"),
    _nba("Minnesota Timberwolves", "Minnesota", "Timberwolves", "Wolves"),
    _nba("New Orleans Pelicans", "New Orleans"),
    _nba("New York Knicks", "New York"),
    _nba("Oklahoma City Thunder", "Oklahoma City"),
    _nba("Orlando Magic", "Orlando"),
    _nba("Philadelphia 76ers", "Philadelphia", "76ers", "Sixers"),
    _nba("Phoenix Suns", "Phoenix"),
    _nba("Portland Trail Blazers", "Portland", "Trail Blazers", "Blazers"),
    _nba("Sacramento Kings", "Sacramento"),
    _nba("San Antonio Spurs", "San Antonio"),
    _nba("Toronto Raptors", "Toronto"),
    _nba("Utah Jazz", "Utah"),
    _nba("Washington Wizards", "Washington"),
)


def _key(text: str) -> str:
    """Folded, lower case, punctuation as spaces: "49ers?" -> "49ers"."""
    return " ".join(re.sub(r"[^\w]+", " ", fold(text).lower()).split())


_BY_NAME = {(t.league, _key(t.name)): t for t in TEAMS}


def team_by_name(league: str, name: str) -> Team | None:
    """Hyperliquid's full name -> the team, or None if it isn't in the table."""
    return _BY_NAME.get((league, _key(name)))


def is_kalshi_name(team: Team, label: str | None) -> bool:
    """Exact match only: "Los Angeles" alone names neither LA team."""
    return label is not None and _key(label) == _key(team.kalshi)


def is_nickname(team: Team, label: str | None) -> bool:
    return label is not None and _key(label) in {_key(n) for n in team.nicknames}


def team_in_text(team: Team, text: str | None) -> bool:
    """For a Polymarket season market's title or groupItemTitle: the full
    name, or its nickname as a whole word ("Will the San Francisco 49ers
    win…", "49ers")."""
    words = f" {_key(text or '')} "
    return f" {_key(team.name)} " in words or any(f" {_key(n)} " in words for n in team.nicknames)


def venue_team(league: str, venue: str, name: str) -> Team | None:
    """A venue's participant name -> the team: Kalshi's exact short name
    ("Los Angeles C"), or Polymarket's full name or nickname."""
    teams = [t for t in TEAMS if t.league == league]
    if venue == "kalshi":
        return next((t for t in teams if is_kalshi_name(t, name)), None)
    return team_by_name(league, name) or next((t for t in teams if team_in_text(t, name)), None)
