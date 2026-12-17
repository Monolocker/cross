"""Read-only historical labels. Each network has its own cache and budget."""

import asyncio
import time
from collections import OrderedDict
from typing import Any

from app.models.testnet import OutcomeLabel
from app.services.fill_collector import TokenBucket
from app.services.hyperliquid import HyperliquidClient, HyperliquidError
from app.services.normalize import MarketData, normalize_outcome, questions_by_outcome
from app.services.testnet import outcome_label


def settled_label(outcome_id: int, record: dict[str, Any], data: MarketData) -> OutcomeLabel:
    spec = record.get("spec")
    if not isinstance(spec, dict) or str(spec.get("outcome")) != str(outcome_id):
        raise HyperliquidError("Settlement returned a different outcome")

    # Settled members often carry their parent inline, after the question
    # itself has left outcomeMeta. Its description supplies the matchup.
    question = record.get("question")
    if not isinstance(question, dict) or not question.get("name"):
        question = questions_by_outcome(data.meta).get(outcome_id)
    try:
        market = normalize_outcome(spec, data, question)
        label = outcome_label(market, question)
    except (ValueError, KeyError, TypeError, AttributeError) as exc:
        raise HyperliquidError("Invalid settlement metadata") from exc
    if (
        not label.title.strip() or len(label.sides) != 2
        or label.title.startswith("template:")
        or (label.title == market.description and market.name.startswith("template:"))
    ):
        raise HyperliquidError("Incomplete settlement metadata")
    return label


class HistoricalLabels:
    """No wallet information, database access or background activity."""

    def __init__(self, client: HyperliquidClient) -> None:
        self.client = client
        self.cache: OrderedDict[int, tuple[float, dict[str, Any] | None]] = OrderedDict()
        # Limit the initial burst and sustained upstream weight independently.
        self.budget = TokenBucket(rate_per_minute=120, capacity=240)
        self.slots = asyncio.Semaphore(3)
        self.locks = [asyncio.Lock() for _ in range(32)]

    async def lookup(self, outcome_id: int, data: MarketData) -> OutcomeLabel | None:
        # Coalesce simultaneous requests for the same ID. Cache the original
        # record so a later template refresh can improve the title.
        async with self.locks[outcome_id % len(self.locks)]:
            hit = self.cache.get(outcome_id)
            if hit is not None and hit[0] > time.monotonic():
                self.cache.move_to_end(outcome_id)
                record = hit[1]
                return settled_label(outcome_id, record, data) if record is not None else None
            async with self.slots:
                await self.budget.acquire(20)
                record = await self.client.fetch_settled_outcome(outcome_id)
            label = settled_label(outcome_id, record, data) if record is not None else None
            self.cache[outcome_id] = (time.monotonic() + (86400 if record else 60), record)
            self.cache.move_to_end(outcome_id)
            if len(self.cache) > 4096:
                self.cache.popitem(last=False)
            return label
