# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Active HIP-4 traders: people who already trade Hyperliquid's outcome markets and check Polymarket and Kalshi for a better price before they trade. They work at a desk, on a desktop browser, often with the app open next to other trading tools. Their job is to find a market, judge whether its price and book can be trusted, compare what the same position costs on each venue, and place the trade.

## Product Purpose

Cross is a prediction-market aggregator built on Hyperliquid's HIP-4 outcome markets. In one app a trader can:

1. Find markets across HIP-4, Polymarket and Kalshi.
2. Compare the same (or comparable) market across venues: prices, price gaps, and the all-in cost to buy N contracts on each venue (fees, slippage, liquidity).
3. Trade HIP-4 markets from a market's Event page (other venues later).

Success: a trader picks the cheapest venue for a position in seconds and trusts the numbers enough to act on them.

## Positioning

Cross-venue execution cost is the differentiator. Other venues show their own price; Cross shows what buying N contracts actually costs on each venue, side by side, with the cheapest highlighted and the data's freshness and book quality stated. The UI must make that comparison obvious.

## Operating Context

- Traders value density, speed, legible numbers and trust signals (data freshness, book quality) over decoration.
- Desktop browser, desktop-only by the owner's current preference.
- Market data comes from the project's FastAPI backend (http://127.0.0.1:8000), which snapshots HIP-4, Polymarket and Kalshi; HIP-4 order books also stream live from Hyperliquid's public WebSocket.
- Orders are signed in the browser by a trading agent key held in sessionStorage and sent straight to Hyperliquid. The backend never sees a key, signature or order.
- Pages today: Discover (market table, or a market's Event page at `?market=<id>`), Portfolio, Leaderboard (trader dashboard at `?trader=<address>&window=<w>`), Deployers, Settings. Every URL that works today must keep working.

## Capabilities and Constraints

- HIP-4 trading runs on Hyperliquid Testnet today ("Mainnet orders not enabled yet"). Mainnet trading is planned: every trading surface must work on either network, and which network is active must be impossible to miss.
- Order-ticket safeguards are product rules, not styling: max order value, a price band around best bid/ask, agent-key expiry (24h), and the testnet/mainnet indicator stay enforced and visible.
- Private keys never go to the backend; the agent key stays in browser sessionStorage.
- Terminology:
  - Prices are shown in cents (63¢).
  - A market price is "implied probability", never "probability" or "chance", and it is shown only where the existing logic already shows it (binary payouts with usable books).
  - Book quality: tight (spread ≤ 2¢), wide (2–10¢), unreliable (> 10¢, empty or one-sided).
  - Cross-venue links are "identical" or "comparable"; a comparable link carries a note on how the venues differ.
- Times are UTC first, with the viewer's local time second.
- Polymarket and Kalshi trading from Cross is not built; the ticket marks those venues "soon".

## Evidence on Hand

- Real backend responses captured in `frontend/tests/fixtures/` (markets with tight, wide and unreliable books, a multi-outcome question, settled markets linked to Kalshi and Polymarket, leaderboard, a trader dashboard).
- At capture time no open market had a Polymarket or Kalshi link; every link in the data is on a settled market. Do not fabricate open cross-venue comparisons as real data.
- No testimonials, customers, usage numbers or press exist. Do not invent them.

## Product Principles

1. The comparison is the product: cross-venue price, gap and cost-to-buy are never more than a glance away.
2. Trust is shown, not claimed: every number carries its freshness and book quality, and doubtful data looks doubtful.
3. Safety over speed in trading: safeguards stay enforced and in view; the active network is unmistakable.
4. Density with legibility: more information per screen, never at the cost of reading a number correctly.

## Accessibility & Inclusion

WCAG AA contrast, visible focus rings, real buttons and links, labelled inputs, and keyboard use ("/" focuses search, Esc closes panels and dialogs, arrow keys move through tables where it makes sense).
