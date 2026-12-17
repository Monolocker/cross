"""One-time, opt-in build of the leaderboard's hourly fill totals.

From backend/: CROSS_BUILD_LEADERBOARD=1 python -m scripts.build_leaderboard
No startup migration. Interrupted builds stay invisible and can be restarted.
"""

import os
import sqlite3
import time
from contextlib import closing
from pathlib import Path

from app.services.history import DEFAULT_DB_PATH
from app.services.traders import HOUR_MS as HOUR, _hourly_ready

BATCH = 25_000
# The source is append-only. A non-append change invalidates the summary
# so readers fall back to raw fills until an operator rebuilds it.
SCHEMA = f"""
BEGIN IMMEDIATE;
CREATE TABLE IF NOT EXISTS leaderboard_state (version INTEGER PRIMARY KEY, ready INTEGER NOT NULL);
INSERT OR REPLACE INTO leaderboard_state VALUES (1, 0);
DROP TRIGGER IF EXISTS leaderboard_insert;
DROP TRIGGER IF EXISTS leaderboard_update;
DROP TRIGGER IF EXISTS leaderboard_delete;
DROP TABLE IF EXISTS leaderboard_hourly;
CREATE TABLE leaderboard_hourly (
    address TEXT NOT NULL, coin TEXT NOT NULL, bucket INTEGER NOT NULL,
    gross REAL NOT NULL, trading REAL NOT NULL, settlement REAL NOT NULL,
    fees REAL NOT NULL, volume REAL NOT NULL, realized INTEGER NOT NULL,
    PRIMARY KEY (address, bucket, coin)
) WITHOUT ROWID;
CREATE TRIGGER leaderboard_insert AFTER INSERT ON trader_fills BEGIN
    INSERT INTO leaderboard_hourly VALUES (
        NEW.address, NEW.coin, NEW.time / {HOUR} * {HOUR},
        NEW.closed_pnl,
        CASE WHEN NEW.dir IN ('Buy','Sell') THEN NEW.closed_pnl ELSE 0 END,
        CASE WHEN NEW.dir = 'Settlement' THEN NEW.closed_pnl ELSE 0 END,
        NEW.fee, CASE WHEN NEW.dir IN ('Buy','Sell') THEN NEW.px * NEW.sz ELSE 0 END,
        NEW.closed_pnl <> 0
    ) ON CONFLICT(address, bucket, coin) DO UPDATE SET
        gross = gross + excluded.gross, trading = trading + excluded.trading,
        settlement = settlement + excluded.settlement, fees = fees + excluded.fees,
        volume = volume + excluded.volume, realized = max(realized, excluded.realized);
END;
CREATE TRIGGER leaderboard_update AFTER UPDATE ON trader_fills BEGIN
    UPDATE leaderboard_state SET ready = -1 WHERE version = 1;
END;
CREATE TRIGGER leaderboard_delete AFTER DELETE ON trader_fills BEGIN
    UPDATE leaderboard_state SET ready = -1 WHERE version = 1;
END;
COMMIT;
"""

# Each transaction owns whole buckets. The trigger covers inserts behind
# the cursor. Ahead of it, replacement includes any concurrent inserts once.
NEXT = """
SELECT address, coin, time FROM trader_fills
WHERE (address, coin, time) >= (?, ?, ?)
ORDER BY address, coin, time LIMIT 1 OFFSET ?
"""
BACKFILL = f"""
INSERT OR REPLACE INTO leaderboard_hourly
SELECT address, coin, time / {HOUR} * {HOUR},
       SUM(closed_pnl), SUM(CASE WHEN dir IN ('Buy','Sell') THEN closed_pnl ELSE 0 END),
       SUM(CASE WHEN dir = 'Settlement' THEN closed_pnl ELSE 0 END),
       SUM(fee), SUM(CASE WHEN dir IN ('Buy','Sell') THEN px * sz ELSE 0 END),
       MAX(closed_pnl <> 0)
FROM trader_fills WHERE (address, coin, time) >= (?, ?, ?)
"""


def build(path: Path, batch: int = BATCH) -> int:
    with closing(sqlite3.connect(path.resolve().as_uri() + "?mode=rw", uri=True, timeout=15)) as db:
        db.execute("SELECT address, coin, time FROM trader_fills LIMIT 0")
        if _hourly_ready(db):
            return db.execute("SELECT count(*) FROM leaderboard_hourly").fetchone()[0]
        db.executescript(SCHEMA)
        start = ("", "", 0)
        batches = 0
        while True:
            with db:
                db.execute("BEGIN IMMEDIATE")
                row = db.execute(NEXT, (*start, batch)).fetchone()
                if row is None:
                    db.execute(BACKFILL + " GROUP BY 1,2,3", start)
                    if db.execute("UPDATE leaderboard_state SET ready=1 WHERE version=1 AND ready=0").rowcount != 1:
                        raise RuntimeError("Source fills changed during build. Rebuild before using summaries.")
                    return db.execute("SELECT count(*) FROM leaderboard_hourly").fetchone()[0]
                end = (row[0], row[1], (row[2] // HOUR + 1) * HOUR)
                db.execute(BACKFILL + " AND (address, coin, time) < (?, ?, ?) GROUP BY 1,2,3", (*start, *end))
                start = end
            batches += 1
            if batches % 100 == 0:
                print(f"{batches} batches built", flush=True)
            time.sleep(0.005)  # let waiting app writers acquire the lock


if __name__ == "__main__":
    if os.environ.get("CROSS_BUILD_LEADERBOARD") != "1":
        raise SystemExit("Set CROSS_BUILD_LEADERBOARD=1 to build the summary.")
    print(f"Built {build(DEFAULT_DB_PATH)} hourly rows.")
