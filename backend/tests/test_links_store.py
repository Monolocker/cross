"""Link store: sources, review, rejections and flipped links (M5 extension).

Every test uses a temporary database; none touches the real one.

Run from backend/:  python -m unittest discover -s tests
"""

import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from app.models.venue import LinkGroupCreate, LinkTarget
from app.services.links import LinkStore

OLD_SCHEMA = """
CREATE TABLE venue_links (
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
INSERT INTO venue_links (market_id, venue, external_id, match_level, note, created_at)
VALUES ('1488', 'kalshi', 'KXSB-27-BUF', 'identical', '', '2026-12-01T00:00:00+00:00');
"""


def group(market_id: str = "53183", external_id: str = "KXNFLGAME-X-ATL", level: str = "comparable") -> LinkGroupCreate:
    return LinkGroupCreate(
        venue="kalshi",
        match_level=level,  # type: ignore[arg-type]
        note="Matched automatically" if level == "comparable" else "",
        links=[LinkTarget(market_id=market_id, external_id=external_id)],
    )


class LinkStoreTest(unittest.TestCase):
    def setUp(self) -> None:
        self.dir = tempfile.TemporaryDirectory()
        self.path = Path(self.dir.name) / "links.sqlite"

    def tearDown(self) -> None:
        self.dir.cleanup()

    def store(self) -> LinkStore:
        store = LinkStore(self.path)
        store.initialize()
        return store

    def test_old_database_gains_source_person(self) -> None:
        with closing(sqlite3.connect(self.path)) as connection:
            connection.executescript(OLD_SCHEMA)
        store = self.store()
        store.initialize()  # twice is harmless
        [link] = store.all_links()
        self.assertEqual(link.source, "person")
        # The flipped column comes with it: every older link pairs side 0
        # with the venue's first outcome.
        self.assertFalse(link.flipped)

    def test_a_database_with_source_gains_flipped(self) -> None:
        # A database migrated by the M5 extension, before flipped existed.
        with closing(sqlite3.connect(self.path)) as connection:
            connection.executescript(OLD_SCHEMA)
            connection.execute(
                "ALTER TABLE venue_links ADD COLUMN source TEXT NOT NULL DEFAULT 'person' "
                "CHECK (source IN ('person', 'auto'))"
            )
            connection.commit()
        [link] = self.store().all_links()
        self.assertEqual((link.source, link.flipped), ("person", False))

    def test_flipped_is_stored_and_survives_review(self) -> None:
        store = self.store()
        flipped = LinkGroupCreate(
            venue="polymarket",
            match_level="comparable",
            note="Matched automatically",
            links=[LinkTarget(market_id="64856", external_id="7364484", flipped=True)],
        )
        [link] = store.create_group(flipped, source="auto")
        self.assertTrue(link.flipped)
        reviewed = store.review(link.id, "comparable", "Same game; a tie pays neither.")
        assert reviewed is not None
        self.assertTrue(reviewed.flipped)
        self.assertEqual([l.flipped for l in store.links_for_market("64856")], [True])

    def test_auto_link_is_always_comparable(self) -> None:
        store = self.store()
        with self.assertRaises(ValueError):
            store.create_group(group(level="identical"), source="auto")
        [link] = store.create_group(group(), source="auto")
        self.assertEqual((link.source, link.match_level), ("auto", "comparable"))

    def test_review_makes_it_a_person_link(self) -> None:
        store = self.store()
        [link] = store.create_group(group(), source="auto")
        reviewed = store.review(link.id, "identical", "")
        assert reviewed is not None
        self.assertEqual((reviewed.source, reviewed.match_level, reviewed.note), ("person", "identical", ""))
        self.assertIsNone(store.review(999, "identical", ""))
        with self.assertRaises(ValueError):
            store.review(link.id, "comparable", "  ")

    def test_removing_an_auto_link_records_a_rejection(self) -> None:
        store = self.store()
        [auto] = store.create_group(group(), source="auto")
        [person] = store.create_group(group(market_id="54724", external_id="KXNBAGAME-X-ATL"))
        self.assertTrue(store.delete(auto.id))
        self.assertTrue(store.delete(person.id))
        self.assertFalse(store.delete(auto.id))
        self.assertEqual(store.rejections(), {("53183", "kalshi", "KXNFLGAME-X-ATL")})


if __name__ == "__main__":
    unittest.main()
