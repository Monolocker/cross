# Milestone 13 · Supporting workspaces

**Status — Complete · 2026-12-15, ready for owner review.** M12 production reference `56238aa`. The owner approved all seven recommendations (1a–7a).

## Goal

Give each workspace a clear first question. What do I own and what can I act on? Who ranks highest and over which period? What explains this trader’s results? Which deployers have usable markets? Can I trade safely from this account and tab? Carry the M9 design direction into these pages while keeping the full production inventory from M6, M7 and M12.

## Decision record

### 1. Scope and shared structure

- **(a) Recommended.** One milestone delivered in five page passes. Retain the M10 shell and shared controls. Share small components when two pages have the same behavior and meaning. Give the primary content most of the first screen. Move explanations close to the data or action they clarify.
- **(b)** Reuse a single page header, four-stat strip and rail everywhere. Faster to implement, but repeats the pattern the owner wants to move beyond.

Before implementation, map every existing control, field, deep link, state and safety cue to its intended location. Call out any proposed loss for a separate decision. Preserve modified clicks, Back/Forward, browser refresh and keyboard access.

### 2. Portfolio · Manage exposure and orders

Start in `frontend/src/components/AccountPage.tsx`, `portfolio/`, `OrderTicket.tsx` and `ticket/`.

- **(a) Recommended.** Pair marked position value and unrealized PnL before fees. Keep available contracts, held size, entry, mark, cost, value, PnL/ROE and Sell easy to scan. Show open-order count and a direct route to the existing Open orders tab near positions. Preserve all four URL-backed tabs and the existing Testnet ticket fold. An explicit Event handoff should land on the open ticket with search focused.
- **(b)** Stack complete Positions and Open orders ledgers as in the sketch. This helps simultaneous monitoring but adds duplicate controls, scrolling and complexity around deep links and histories.

Keep Positions as the default and preserve `?view=portfolio&tab=orders|trades|history`, filter reset per tab, value sorting, side/market filters, clear actions, order status and the latest-2,000 history scope. Keep per-row Cancel, available-only Sell, Close all, precise review, rejected/partial results and recovery. No new order behavior.

**Acceptance.** Distinguish an empty account, an unavailable request, entirely missing marks and a partial total with N unpriced. Test disconnected, no key, expiring key, held positions, empty filters, errors, cancelled rows and mixed close results. Repeat the M12 Event → Portfolio → Review → Back path without sending. Preserve any trade already being composed when the existing flow requires it.

### 3. Leaderboard · Compare realized performance

Start in `LeaderboardPage.tsx`, `leaderboard/` and `AddressChip.tsx`.

- **(a) Recommended.** Lead with ranked net realized PnL after fees and the 24h / 7d / 30d / All-Time switch. Place ranked, excluded, discovered and pending counts in a compact coverage line. Keep calculation and exclusion details accessible. Align expanded details under the trader identity. Use the available width for a dense table with sticky headings.
- **(b)** Keep the permanent methodology rail and four prominent counts. It gives newcomers more explanation but narrows the ranked table.

**Acceptance.** Keep top 100, rank, links and address actions, volume, markets, W–L, win rate, details, fees, trading, settlement and conversion components. Preserve the existing backend’s `previousRank` and `movementSince`. Movement always compares the same window as it stood 24 hours earlier. Maintain green up, red down, unchanged dash and New, with accessible descriptions. Keep the comparison timestamp visible. During a period change, name both the requested and displayed periods. Test error, Retry and navigation to the exact trader and window. Do not recalculate ranks.

### 4. Trader · Understand the result

Start in `TraderDashboard.tsx`, `TraderPnlChart.tsx`, `TraderActivity.tsx` and `trader/`.

- **(a) Recommended.** Put address, period, net result and the cumulative net PnL curve first. Place compact supporting facts beside the curve. Put activity directly below and retain coverage limitations beside the figures they qualify. Give the market name and outcome enough room to be recognizable.
- **(b)** Lead with the activity ledger and reduce the chart. Better for individual fill lookup, weaker for interpreting a period’s overall result.

**Acceptance.** Keep `?trader=<address>&window=<w>`, the optional activity tab and the return to Leaderboard. Preserve All, Open, Orders and Resolved counts, market links, accuracy, volume, biggest win, stats, chart readout, arrow/Home/End navigation, UTC then local times and the selected activity tab during period changes. Check incomplete history, live-data failure, stale periods, untracked addresses and Retry. Use honest market-ID fallbacks when titles are absent. LB-1 needs separate data approval.

### 5. Deployers · Find useful markets

Start in `DeployerDirectory.tsx` and `deployers/`.

- **(a) Recommended.** Keep one aligned directory. Give deployer, open activity, 24h volume, book quality and busiest market visual priority. Make sortable headings discoverable. Keep categories, question counts, next event, quality definitions and the current Discover filter available.
- **(b)** Use large individual profiles matching the sketch more literally. More space per deployer, slower comparison and more vertical travel.

**Acceptance.** Preserve Markets, Vol 24h and Next event sorting, volume descending by default, missing dates last, text counts alongside quality colors, keyboard-accessible legend and links. Verify the selected deployer reaches the correct Discover filter, including the native Hyperliquid label, and that Back restores the expected state.

### 6. Settings · Establish readiness and recover

Start in `SettingsPage.tsx`, `TradingKeyPanel.tsx` and `settings/`.

- **(a) Recommended.** Group wallet and trading-key state in the order traders need them. Put network, account, permission scope, storage lifetime, approval benefit, limits and expiry next to their controls. Keep the next valid action obvious. Reduce repeated explanatory text and reserve danger styling for destructive actions.
- **(b)** Retain a separate permanent education rail. Useful for first-time readers but separates consequences from actions.

**Acceptance.** Preserve wallet discovery, selection, connection, account identity and Disconnect. Preserve Approve, Check, Test and Forget key, pending states, exact UTC/local expiry, remaining time, near-expiry, expired, rejection and recovery. Keep Testnet unmistakable at signing decisions. Never expose a secret or change what gets signed. Use simulated states only.

### 7. Findings and verification scope

- **(a) Recommended.** Include only directly related presentation fixes in the approval. Reproduce PF-4 duplicate filter displays, M8-8 clipped Portfolio focus, LB-3 movement wording, LB-4 detail indentation, the Settings portion of M8-9 and M10-5 sort affordances. Reduce duplicate filter text only while preserving easy removal. Review LB-5 network duplication but retain clear local network identity wherever an action can sign. Do not change rank semantics or remove safety cues.
- **(b)** Keep all parked issues for M14 and limit M13 to visual hierarchy. This narrows scope but repeats work on the same components.

Record which issues still reproduce and which were superseded. No unrelated backlog work. Mobile-specific PF-3, LB-2, LB-6/V-F30 and related findings remain deferred. Protect PF-6 and M11-8. Treat absent backend data separately.

## Delivery sequence after approval

- [x] Freeze the M12 control, document existing differences and compare the five production screens with M9 C. Inventory routes, controls, data dependencies, focus behavior and safety cues.
- [x] Implement Portfolio first. Verify both portfolio management and the M12 Testnet handoff. Preserve PF-1 stacked positions and PF-2 labelled sell results.
- [x] Implement Leaderboard and Trader together. Check links, period identity, loading transitions, chart controls, address actions and returns in both directions.
- [x] Implement Deployers and verify sorting, quality and filtering back to Discover.
- [x] Implement Settings and check all wallet/key states, expiry, failure paths and account/network transitions.
- [x] Add tests for display helpers and keyboard paths. Extend existing fixture states where needed. Label simulations, isolate all writes and review before/after images of each workspace at both primary desktop widths. Check short desktops, 1920px and 390px regressions.
- [x] Run build, TypeScript, lint, unit tests, focus checks, full fixture captures and screenshot diff. Recheck Discover, Event and the ticket whenever shared components change. Review differences individually and preserve the three held references.
- [x] Critique, audit and polish. Resolve in-scope P1s, record remaining issues with evidence, update the design, audit, findings and roadmap files and deliver a review gallery or screenshots. Leave changes unstaged for the owner.

## Result and verification · 2026-12-15

M9 C supplied the workspace compositions, A the numeric alignment and B the emphasis on recognizable markets. The M12 production features remain authoritative. All five pages still use the same shell, navigation and data sources.

| Page | What changed | What was checked |
| --- | --- | --- |
| Portfolio | Paired balances, tab counts, quieter key guidance, separate Available and On hold columns, one display per filter | Disconnected, empty, loading, failed, held, filtered, all tabs, keyboard focus after clearing, simulated cancel success and refusal, partial and full sell results. Unit tests cover missing and partial marks. |
| Leaderboard | Full-width ranking, Fees, expanded calculation under the address and two keyboard-accessible explanations | Changed periods and confirmed Loading 30d · Showing 7d during a delayed response. Checked Details, address controls, recorded trader link and Retry. |
| Trader | Period figures with a blue step curve, realized breakdown separated from current holdings, activity closer to the top | Inspected the curve by keyboard. Followed the recorded 30d address, kept Open during a window change, went Back, simulated incomplete history and live failure, retried an error and checked the untracked state. |
| Deployers | Totals beside the title, 24h volume first after identity, wider quality distribution, more room for busiest market and persistent sort cues | Keyboard sorting, count labels, active filter, Discover navigation and Back for out and the native Hyperliquid empty-string identifier. |
| Settings | Wallet and trading permissions side by side, Testnet limits beside the key, time-sensitive status and recovery | Simulated reconnect, pending and refused approval, Check and Test failures, expiry while open, Forget with focus on Approve and Disconnect. No real wallet or order was used. |

- Replayed Event → Portfolio → Review → Back using fixtures only. Search received focus, an edited action, expired key or failed book dismissed confirmation, Retry kept it closed and returning to Event restored inspection. Account and chain changes cleared the reference. Dismissing it preserved a typed limit. This path made zero exchange requests. Separate sell, cancel and key tests used intercepted responses.
- `npm run build`, `npx tsc -b`, `npm run lint` and `npm test` passed. 361 tests in 48 files. Vite still warns about the main chunk (834.46 kB minified). `npm run focus:check` passed across 19 fixture states and 1,030 stops. The Impeccable layout scan returned no findings on the changed components.
- Captured 238 M12 control images before editing. The same three held differences reproduced. Captured 121 M13 states at 1440×900 and 390×844, in parallel groups using the fixture harness. Reviewed and updated 78 references and added four. Both `shell-wallet-menu` and `event-handoff` show Portfolio. A transient `event-ticket-no@390` difference matched the control on recapture. No Event or shell reference outside Portfolio was updated.
- `npm run screenshots:diff` returned **1** with **239/242 matching**. PF-6 holds `event-outcome-picked@1440` and `shell-skip-link@1440`. M11-8 holds `event-link-note-missing@390`. All three original images are unchanged.
- Compared M12 and M13 at 1280×900 and 1440×900 in the local review gallery. Checked M13 at 1024×580, 1920×900 and 390×844. No page-level horizontal overflow on the five workspaces tested. The 1024px directory and narrow ledgers use internal scrolling.
- See [open findings](OPEN_FINDINGS.md) for M13-1, M13-2 and earlier deferrals. Screen readers, trader comprehension and live signing remain unverified. M14 consolidation awaits separate direction.

## Out of scope

A new shell or Discover/Event redesign, PnL or ranking logic changes, market-title backfills, API or database work, new dependencies, real transactions, Mainnet enablement, third-party order routing, wholesale responsive redesign and general bundle work all require separate scope. M13 ends with an owner review.
