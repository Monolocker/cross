"""Historical metadata tests. Fake network clients, no lifespan or database."""

import asyncio
import unittest
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from app import main
from app.services.hyperliquid import HyperliquidError
from app.services.normalize import MarketData
from app.services.outcome_labels import HistoricalLabels, settled_label

SIDES = [{"name": "Yes"}, {"name": "No"}]
BTC = {"spec": {
    "outcome": 27434, "name": "Recurring", "sideSpecs": SIDES,
    "description": "class:priceBinary|underlying:BTC|expiry:20261126-0300|targetPrice:58623|period:1d",
}}
SOCCER = {
    "spec": {"outcome": 48109, "name": "template:participant",
             "description": "participant:Real Madrid", "sideSpecs": SIDES},
    "question": {"question": {"settled": 718}, "name": "template:match",
                 "description": "competition:Spanish La Liga|participantA:Real Madrid|participantB:Deportivo Alavés"},
}
TEMPLATES = {
    "participant": {"name": "{participant}", "role": {"questionOutcome": {}}},
    "match": {"name": "{competition}: {participantA} v {participantB}"},
}


class LabelTests(unittest.TestCase):
    def setUp(self):
        self.testnet = AsyncMock()
        self.testnet.fetch_outcome_meta.return_value = {"outcomes": []}
        self.testnet.fetch_outcome_templates.return_value = []
        self.testnet.fetch_settled_outcome.return_value = BTC
        self.mainnet = AsyncMock()
        self.mainnet.fetch_settled_outcome.return_value = SOCCER
        state = patch.dict(main.app.state._state, {
            "hyperliquid_testnet": self.testnet,
            "execution_cache": {},
            "label_catalogue_lock": asyncio.Lock(),
            "labels": {"testnet": HistoricalLabels(self.testnet), "mainnet": HistoricalLabels(self.mainnet)},
            "snapshot": main.Snapshot({"outcomes": []}, {}, {}, TEMPLATES, {}),
        })
        state.start()
        self.addCleanup(state.stop)
        self.client = TestClient(main.app)

    def test_expired_price_market_does_not_enter_active_ticket(self):
        row = self.client.get("/outcome-labels/testnet/27434").json()
        self.assertEqual(row["title"], "Will BTC be above 58623 at Nov 26, 2026 03:00 UTC?")
        self.assertEqual(row["sides"], ["Yes", "No"])
        self.assertEqual(self.client.get("/testnet/outcomes").json(), [])
        self.testnet.fetch_outcome_meta.assert_awaited_once()

    def test_same_id_isolated_between_networks_and_parent_recovered(self):
        self.testnet.fetch_settled_outcome.return_value = None
        self.assertIsNone(self.client.get("/outcome-labels/testnet/48109").json())
        response = self.client.get("/outcome-labels/mainnet/48109")
        self.assertEqual(response.json()["title"], "Real Madrid — Spanish La Liga: Real Madrid v Deportivo Alavés")
        self.mainnet.fetch_settled_outcome.assert_awaited_once_with(48109)
        self.testnet.fetch_settled_outcome.assert_awaited_once_with(48109)

    def test_live_and_plain_named_outcome(self):
        self.testnet.fetch_outcome_meta.return_value = {
            "outcomes": [{"outcome": 7, "name": "France", "sideSpecs": SIDES}],
            "questions": [{"name": "Tournament", "namedOutcomes": [7]}],
        }
        row = self.client.get("/outcome-labels/testnet/7").json()
        self.assertEqual(row["title"], "France — Tournament")
        self.testnet.fetch_settled_outcome.assert_not_awaited()

    def test_raw_template_fields_are_not_a_title(self):
        with self.assertRaises(HyperliquidError):
            settled_label(48109, SOCCER, MarketData(meta={}))

    def test_side_labels_from_template(self):
        data = MarketData(meta={}, templates={"teams": {
            "name": "{a} v {b}", "role": {"standaloneOutcome": {"sideNames": ["{a}", "{b}"]}},
        }})
        row = settled_label(5, {"spec": {"outcome": 5, "name": "template:teams",
                            "description": "a:NE|b:KC", "sideSpecs": SIDES}}, data)
        self.assertEqual(row.sides, ["NE", "KC"])

    def test_invalid_missing_and_failed_lookups(self):
        for path in ["testnet/-1", "unknown/7", "mainnet/abc"]:
            self.assertEqual(self.client.get("/outcome-labels/" + path).status_code, 422)
        self.testnet.fetch_settled_outcome.side_effect = [BTC, HyperliquidError("offline"), None]
        for status in [502, 502, 200, 200]:
            self.assertEqual(self.client.get("/outcome-labels/testnet/8").status_code, status)
        self.assertEqual(self.testnet.fetch_settled_outcome.await_count, 3)

    def test_duplicate_requests_share_one_settlement(self):
        async def run():
            labels = HistoricalLabels(self.testnet)
            return await asyncio.gather(*(labels.lookup(27434, MarketData(meta={})) for _ in range(3)))
        self.assertTrue(all(row.id == "27434" for row in asyncio.run(run())))
        self.testnet.fetch_settled_outcome.assert_awaited_once_with(27434)
