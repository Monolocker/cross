# Cross M9 · Desktop design review

**Recommendation — C, with A’s aligned prices and B’s event names.** Make the comparison the part traders recognize with the wordmark hidden. A is the better starting point for a dedicated scan of many linked outcomes. B is a useful reference for browsing a tournament. Neither shows what 500 contracts cost on the first screen.

This is an isolated review artifact. The owner changed decision 1 to **1b**, so A and B stop at Discover. C has an interactive Discover and Event flow plus first-screen sketches for the supporting pages. The owner deferred mobile design. Production remains at M8.

## Five-minute review

1. Open `index.html` in the review bundle. Choose **Compare** for the four first screens. Select a title to view it full-size. M8 is a fixed screenshot. The other views share the same nine-outcome sample, search and category. Use the eye button to hide the Cross mark on the proposals.
2. In C, press **/**, type **Buffalo**, then select **Compare venues**. Compare the ask with the break-even, inspect Polymarket and open the fee and settlement notes. The ticket stays scoped to Hyperliquid.
3. Switch to **No**. Compare the quote time with the separate depth capture. Choose **Read failed**, then **Recorded**. Check the side and selected venue before returning via **← Discover**. The query and focus should survive. Arrow keys move between market rows.
4. Try **Sparse**, **Loading**, **Old books**, **Delayed side**, **Unreliable** and **Cap warning** in the review bar. The last three open specific examples. In Delayed side, change sides to hold the response for three seconds. Compare on Event shows the M8 Buffalo Yes capture beside the current C state.
5. In C, use the workspace navigation to visit the five sketches. Reload for the default comparison. The top M9 controls and sketch links are review tools, outside the proposed product.

## What changed the recommendation

| View | Visible at 1440 × 900 before scrolling | Trade-off and relative delivery cost |
|---|---|---|
| M8 | Category controls, featured chart, first sports cards and a Buffalo ask gap in the right rail. Opening the linked market reveals the 500-contract comparison. | Familiar and already built. The scan starts with trending markets, and the ask gap leaves out fees and depth. |
| A · Market terminal | All nine sample outcomes, venue asks in fixed columns and a seven-day trace. | Fastest visual scan in this set. Eight of nine rows leave both external venue columns empty. Low-to-medium cost if the existing table is reused. |
| B · Prediction market | Three event groups. Teams read naturally together. The Buffalo venue comparison follows the football list. | Strongest category recognition, weakest venue prominence. Medium cost for varied event layouts, art and fallback treatment. |
| C · Cross hybrid | The linked question, three named venues and five cost fields including venue name, then several watch rows. One action opens details. | Identifies the price and the cost of size immediately. Highest integration cost. A production lead would need a selection rule and a size-specific estimate before Event opens. |

**The key difference is visible in the recorded Buffalo Yes case.** Hyperliquid asks 17.93¢ and Polymarket asks 18.00¢. After the recorded fees and fills, their break-evens are 17.95¢ and 18.74¢. The underlying difference is 0.78¢, calculated before rounding. The comparable links also have different settlement rules. That combination of cost and qualification is more useful than ranking by the 0.07¢ difference between displayed asks.

Keep M8's broader coverage, watchlist, search, price-gap view, linking tools and safeguards available when designing production. C tests one path through a small sample. It cannot establish how well a full market universe scans. The owner has yet to select a direction. The five-second recognition test is a review prompt, with no measured trader timings or preference data.

## Evidence behind the design

| Public reference reviewed Dec 14 | Apply to Cross | Leave behind |
|---|---|---|
| [Polymarket featured markets](https://polymarket.com/) | Group related outcomes under a recognizable event, with volume and outcome labels close together. | A home feed led entirely by popular events would displace cross-venue discovery. |
| [Kalshi quick orders](https://help.kalshi.com/en/articles/13823810-quick-orders) and [order book](https://help.kalshi.com/en/articles/13823828-the-orderbook) | Put side and quantity together. Separate the best displayed level from a fill across multiple levels. | Quick execution shortcuts are inappropriate for this read-only comparison. |
| [Hyperliquid order book](https://hyperliquid.gitbook.io/hyperliquid-docs/trading/order-book), [outcome IDs](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/asset-ids) and [public Outcomes walkthrough](https://www.totalis.trade/blogs/hyperliquid/how-to-trade-prediction-markets-on-hyperliquid) | Keep the outcome, side, depth and Hyperliquid ticket in the same workspace. | A single exchange's ticket cannot represent execution on every venue. The live Outcomes UI was inaccessible to the research tool, so these are documented interaction references. |
| [TradingView synchronized symbols](https://www.tradingview.com/support/solutions/43000473336-how-do-i-change-the-ticker-symbol-for-all-charts-of-layout-simultaneously/) | One selection should update all dependent panels and preserve the return context. | Multiple independent chart layouts would add setup work to this task. |
| [Bloomberg Launchpad overview](https://bloomberg.com/company/stories/innovating-a-modern-icon-how-bloomberg-keeps-the-terminal-cutting-edge) | Arrange related monitors around the task. Give aligned numbers uninterrupted space. | Configurable window management and borrowed terminal styling add complexity without improving the comparison. |

The approved Impeccable approach used **new-work** to separate the compositions, **bolder** to give the winning break-even more weight, **colorize** to reserve semantic colors for prices, status and selection, and **polish** to align columns and test recovery. The football, asset marks and charts are drawn in SVG. No external market artwork is needed.

## Supporting sketches in C

| Workspace | Preserve | Change in the sketch |
|---|---|---|
| Portfolio | Marked value, PnL, held contracts and open orders | Pair the two money figures, then expose available and held size in the positions ledger. Put open orders directly below it. |
| Leaderboard | Ranked traders, realized PnL, fees, volume and record | Start with the ranking. Move coverage and exclusion counts out of the four-stat strip. |
| Trader | Cumulative PnL, period and results | Give the curve the main width. Place activity totals beside it and recent settlements underneath. |
| Deployers | Book quality, busiest market and volume | Put the quality distribution beside each deployer and give it more room than category badges. |
| Settings | Wallet state, key scope, expiry and limits | Put each explanation beside the decision it informs. Drop the repeated instructional rail. |

## Safety and data boundaries

- Recorded on Dec 4, 2026. This is a curated subset of `tests/fixtures`. M8 references retain the full original feed. The comparison uses the captured 500-contract estimates for market 1488 and the remaining markets where available. No other size is priced. Charts are illustrative traces in recorded sample order. Only Yes price history is recorded.
- Timestamps belong to individual captures. For Buffalo No the Hyperliquid estimate ask is 81.96¢ at 21:40:13 UTC. The separate depth ask is 82.076¢ at 21:37:21 UTC. Some No quotes postdate the fixture clock. C shows the discrepancy instead of inventing a synchronized book. UTC appears first, with browser-local time in the inspector. Screenshots use Chicago.
- D-F1 tests pending and failed coverage. E-F1 uses a labeled 950 USDC example separate from the recorded estimate. E-F2 preserves the selection into a preview only. E-F4 labels the age and source of each observation. E-F10 withholds all executable estimates for the unreliable ETH book. The production findings remain open.
- No signing, wallet access, storage changes, order submission, APIs or sockets. A content security policy limits remote resources to the existing Google font styles and files. Offline viewing uses system fallbacks. Portfolio and Settings are explicitly simulated examples.
- Before a production roadmap, decide how a market earns the lead, which recorded or fresh data qualifies for ranking, how to treat comparable links, and what to do when a HIP-4 market has no verified testnet equivalent. Do not silently substitute a market or prefill an unverified order.

## Rebuild locally

From `frontend/`, using the existing dependencies and Node 24, run

```sh
npx tsc -p explorations/m9
node --test explorations/m9/checks.mjs
node explorations/m9/build.mjs
```

Open `explorations/m9/.preview/index.html`. The two optional build arguments are an output directory and a directory of M8 desktop screenshots. Defaults use the ignored preview directory and read the existing baselines. Only the chosen output directory receives a generated HTML file. The distributed copy used fresh M8 shots that matched the baselines. Vite may report harmless Lucide “use client” directive warnings when producing this browser-only file.
