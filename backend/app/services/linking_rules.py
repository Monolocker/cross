"""The close-date check, shared with the frontend (M5 extension).

A venue market that closes far from our market's event or resolve-by
date is probably about something else (a season winner for a game, a
different year). The frontend flags such links and blocks "Identical"
(`frontend/src/components/links/linking.ts`, closeGap); the auto-linker
uses the same rule to refuse a candidate outright.

CLOSE_GAP_DAYS must equal the frontend's CLOSE_GAP_DAYS; a test reads
linking.ts and fails when the two drift apart.
"""

from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Literal

CLOSE_GAP_DAYS = {"beforeEvent": 1, "afterEvent": 30, "afterDeadline": 14}

Relation = Literal["before-event", "after-event", "after-deadline"]


@dataclass(frozen=True)
class CloseGap:
    relation: Relation
    days: int


def _days(delta: timedelta) -> int:
    return max(1, round(delta.total_seconds() / 86400))


def close_gap(
    event_at: datetime | None, resolves_by: datetime | None, closes_at: datetime | None
) -> CloseGap | None:
    """The same order as the frontend: before the event, after the event
    (both need an event time), then after the resolve-by date."""
    if closes_at is None:
        return None
    if event_at is not None:
        if closes_at < event_at - timedelta(days=CLOSE_GAP_DAYS["beforeEvent"]):
            return CloseGap("before-event", _days(event_at - closes_at))
        if closes_at > event_at + timedelta(days=CLOSE_GAP_DAYS["afterEvent"]):
            return CloseGap("after-event", _days(closes_at - event_at))
    if resolves_by is not None and closes_at > resolves_by + timedelta(days=CLOSE_GAP_DAYS["afterDeadline"]):
        return CloseGap("after-deadline", _days(closes_at - resolves_by))
    return None
