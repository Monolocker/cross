"""Links between Hyperliquid outcomes and other venues (22.2, M5 extension).

Until the M5 extension a link existed only because a person confirmed
it: the 22 probes showed loose automatic matching pairs the wrong
markets (an FOMC search returned a 2024 Belgian election). The owner
asked for automatic links (2026-12-09), so a link now has a source:

  - "person": confirmed by a person who compared both rule texts.
  - "auto": made by the auto-linker (services/autolink.py) under strict
    rules. Always "comparable" with a generated note, never "identical";
    a person can review it (promote) or remove it, and a removed auto
    link is remembered in venue_link_rejections so it never comes back.

The links live in the same SQLite file as the history recorder, in
their own tables.
"""

import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path

from app.models.venue import LinkGroupCreate, LinkSource, MatchLevel, Venue, VenueLink
from app.services.history import DEFAULT_DB_PATH

# CHECK constraints make the database itself enforce the rules, so no
# code path (or a typo in a future one) can store an invalid link:
#   - match_level is one of the two levels (decision 2)
#   - a "comparable" link must say how the venues differ
# UNIQUE (market_id, venue): one link per outcome per venue.
SCHEMA = """
CREATE TABLE IF NOT EXISTS venue_links (
    id          INTEGER PRIMARY KEY,
    market_id   TEXT NOT NULL,
    venue       TEXT NOT NULL CHECK (venue IN ('polymarket', 'kalshi')),
    external_id TEXT NOT NULL,
    match_level TEXT NOT NULL CHECK (match_level IN ('identical', 'comparable')),
    note        TEXT NOT NULL DEFAULT '',
    created_at  TEXT NOT NULL,
    UNIQUE (market_id, venue),
    CHECK (match_level = 'identical' OR length(trim(note)) > 0)
);
CREATE TABLE IF NOT EXISTS venue_link_rejections (
    market_id   TEXT NOT NULL,
    venue       TEXT NOT NULL,
    external_id TEXT NOT NULL,
    created_at  TEXT NOT NULL,
    PRIMARY KEY (market_id, venue, external_id)
);
"""

# M5 extension: added to databases made before it. Existing links were
# all confirmed by a person, so they default to 'person'.
SOURCE_COLUMN = (
    "ALTER TABLE venue_links ADD COLUMN source TEXT NOT NULL DEFAULT 'person' "
    "CHECK (source IN ('person', 'auto'))"
)

# Added for Polymarket games (sides listed the other way round); every
# link made before it pairs side 0 with the venue's first outcome.
FLIPPED_COLUMN = "ALTER TABLE venue_links ADD COLUMN flipped INTEGER NOT NULL DEFAULT 0 CHECK (flipped IN (0, 1))"

COLUMNS = "id, market_id, venue, external_id, match_level, note, created_at, source, flipped"


class DuplicateLinkError(Exception):
    """An outcome already has a link to that venue."""


def _row_to_link(row: tuple) -> VenueLink:
    id_, market_id, venue, external_id, match_level, note, created_at, source, flipped = row
    return VenueLink(
        id=id_,
        market_id=market_id,
        venue=venue,
        external_id=external_id,
        match_level=match_level,
        note=note,
        created_at=datetime.fromisoformat(created_at),
        source=source,
        flipped=bool(flipped),
    )


class LinkStore:
    def __init__(self, path: Path = DEFAULT_DB_PATH) -> None:
        self.path = path

    def _connect(self) -> sqlite3.Connection:
        return sqlite3.connect(self.path, timeout=10)

    def initialize(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with closing(self._connect()) as connection:
            connection.executescript(SCHEMA)
            columns = {row[1] for row in connection.execute("PRAGMA table_info(venue_links)")}
            if "source" not in columns:
                with connection:
                    connection.execute(SOURCE_COLUMN)
            if "flipped" not in columns:
                with connection:
                    connection.execute(FLIPPED_COLUMN)

    def create_group(self, group: LinkGroupCreate, source: LinkSource = "person") -> list[VenueLink]:
        """Insert every link of a confirmed match in ONE transaction:
        either the whole match is linked, or (on any error) none of it."""
        if source == "auto" and group.match_level != "comparable":
            raise ValueError("An automatic link is always comparable")
        created_at = datetime.now(timezone.utc).isoformat()
        try:
            with closing(self._connect()) as connection, connection:
                ids = []
                for target in group.links:
                    cursor = connection.execute(
                        "INSERT INTO venue_links (market_id, venue, external_id, "
                        "match_level, note, created_at, source, flipped) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                        (
                            target.market_id,
                            group.venue,
                            target.external_id,
                            group.match_level,
                            group.note.strip(),
                            created_at,
                            source,
                            int(target.flipped),
                        ),
                    )
                    ids.append(cursor.lastrowid)
        except sqlite3.IntegrityError as exc:
            # The UNIQUE or a CHECK constraint refused the row.
            raise DuplicateLinkError(str(exc)) from exc
        return [link for link in self.links_for_ids(ids)]

    def links_for_ids(self, ids: list[int]) -> list[VenueLink]:
        if not ids:
            return []
        placeholders = ", ".join("?" for _ in ids)
        with closing(self._connect()) as connection:
            rows = connection.execute(
                f"SELECT {COLUMNS} FROM venue_links WHERE id IN ({placeholders}) ORDER BY id",
                ids,
            ).fetchall()
        return [_row_to_link(row) for row in rows]

    def links_for_market(self, market_id: str) -> list[VenueLink]:
        with closing(self._connect()) as connection:
            rows = connection.execute(
                f"SELECT {COLUMNS} FROM venue_links WHERE market_id = ? ORDER BY venue",
                (market_id,),
            ).fetchall()
        return [_row_to_link(row) for row in rows]
    
    def all_links(self) -> list[VenueLink]:
        """Every confirmed link, for Discover's cross-venue columns."""
        with closing(self._connect()) as connection:
            rows = connection.execute(
                f"SELECT {COLUMNS} FROM venue_links ORDER BY market_id, venue"
            ).fetchall()
        return [_row_to_link(row) for row in rows]

    def review(self, link_id: int, match_level: MatchLevel, note: str) -> VenueLink | None:
        """A person reviewed a link (M5 extension, decision 1a): it becomes
        theirs, at the level they chose. None if there is no such link.
        The table's CHECK still refuses a comparable link without a note."""
        try:
            with closing(self._connect()) as connection, connection:
                cursor = connection.execute(
                    "UPDATE venue_links SET match_level = ?, note = ?, source = 'person' WHERE id = ?",
                    (match_level, note.strip(), link_id),
                )
                if cursor.rowcount == 0:
                    return None
        except sqlite3.IntegrityError as exc:
            raise ValueError(str(exc)) from exc
        found = self.links_for_ids([link_id])
        return found[0] if found else None

    def delete(self, link_id: int) -> bool:
        """Remove one link; False if it did not exist.

        Removing an AUTOMATIC link also records the pair as rejected, in
        the same transaction (decision 3a), so the auto-linker never makes
        it again. A person can still link the pair by hand.
        """
        with closing(self._connect()) as connection, connection:
            row = connection.execute(
                "SELECT market_id, venue, external_id, source FROM venue_links WHERE id = ?", (link_id,)
            ).fetchone()
            if row is None:
                return False
            market_id, venue, external_id, source = row
            if source == "auto":
                connection.execute(
                    "INSERT OR IGNORE INTO venue_link_rejections (market_id, venue, external_id, created_at) "
                    "VALUES (?, ?, ?, ?)",
                    (market_id, venue, external_id, datetime.now(timezone.utc).isoformat()),
                )
            cursor = connection.execute("DELETE FROM venue_links WHERE id = ?", (link_id,))
            return cursor.rowcount > 0

    def rejections(self) -> set[tuple[str, Venue, str]]:
        """Every (market_id, venue, external_id) a person removed after the
        auto-linker made it."""
        with closing(self._connect()) as connection:
            rows = connection.execute(
                "SELECT market_id, venue, external_id FROM venue_link_rejections"
            ).fetchall()
        return {(m, v, e) for m, v, e in rows}