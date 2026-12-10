"""Dry run of the auto-linker (M5 extension) against a COPY of the links.

Reads the live Hyperliquid snapshot and the venues' public APIs, copies
only the venue_links tables of data/history.sqlite3 into a temporary
database, and prints what the auto-linker WOULD link. Nothing is written
to the real database.

Run from backend/:  .venv/bin/python -m scripts.autolink_dry_run
"""

import asyncio
import logging
import sqlite3
import sys
import tempfile
from contextlib import closing
from pathlib import Path

import httpx

from app.main import Snapshot
from app.services.autolink import AutoLinker
from app.services.futures_matching import FuturesMatcher
from app.services.game_matching import GameMatcher
from app.services.history import DEFAULT_DB_PATH
from app.services.hyperliquid import HyperliquidClient
from app.services.kalshi import KalshiClient
from app.services.links import LinkStore
from app.services.normalize import index_outcome_ctxs, index_templates
from app.services.polymarket import PolymarketClient
from app.services.suggestions import SuggestionFinder


def copy_links(source: Path, target: Path) -> None:
    """Only the link tables, read-only from the source."""
    with closing(sqlite3.connect(f"file:{source}?mode=ro", uri=True)) as src, closing(sqlite3.connect(target)) as dst:
        for table in ("venue_links", "venue_link_rejections"):
            row = src.execute("SELECT sql FROM sqlite_master WHERE type='table' AND name=?", (table,)).fetchone()
            if row is None:
                continue
            dst.execute(row[0])
            columns = [c[1] for c in src.execute(f"PRAGMA table_info({table})")]
            rows = src.execute(f"SELECT {', '.join(columns)} FROM {table}").fetchall()
            dst.executemany(
                f"INSERT INTO {table} ({', '.join(columns)}) VALUES ({', '.join('?' for _ in columns)})", rows
            )
        dst.commit()


async def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(message)s", stream=sys.stderr)
    async with httpx.AsyncClient() as http:
        hyperliquid = HyperliquidClient(http)
        meta = await hyperliquid.fetch_outcome_meta()
        mids = await hyperliquid.fetch_all_mids()
        ctxs = index_outcome_ctxs(await hyperliquid.fetch_spot_asset_ctxs())
        templates = index_templates(await hyperliquid.fetch_outcome_templates())
        markets = Snapshot(meta, mids, ctxs, templates, {}).markets

        with tempfile.TemporaryDirectory() as folder:
            copy = Path(folder) / "links-copy.sqlite3"
            if DEFAULT_DB_PATH.exists():
                copy_links(DEFAULT_DB_PATH, copy)
            store = LinkStore(copy)
            store.initialize()
            polymarket, kalshi = PolymarketClient(http), KalshiClient(http)

            async def live() -> list:
                return markets

            linker = AutoLinker(
                store,
                SuggestionFinder(polymarket, kalshi),
                GameMatcher(polymarket, kalshi),
                live,
                FuturesMatcher(polymarket, kalshi),
            )
            planned = await linker.run_once(dry_run=True)

    print(f"\n{len(planned)} groups would be linked ({sum(len(g.links) for g in planned)} links):\n")
    for group in planned:
        print(f"{group.venue:10} {group.question}")
        for link in group.links:
            q = link.quote
            ask = f"{q.ask * 100:.2f}c" if q.ask is not None else "no ask"
            # "flipped": our side 0 is the venue's second outcome, named by side_label.
            orientation = ", flipped" if link.flipped else ""
            print(
                f"           {link.label:>8} -> {q.external_id}  {q.title}  "
                f"[{q.side_label}, {ask}, closes {q.closes_at}{orientation}]"
            )


if __name__ == "__main__":
    asyncio.run(main())
