# Milestone 10 roadmap: Shell and visual identity

Status: **Completed 2026-12-14 · approved decisions 1a–5a.** M9 is committed at `5460bcd`. The owner selected **C’s composition, A’s numerical alignment and B’s recognizable markets**. M8 supplied the production comparison.

## Goal

Make Cross feel like one desktop trading workspace from the moment the header appears. Give market names, venue prices and the next action a clear reading order. Keep the routes, tools, data and safeguards traders already use.

M10 brings the chosen direction into the production shell and the shared components that pages already use. The [M9 exploration](explorations/m9/README.md) demonstrates the visual direction with nine outcomes, a fixed size and a locked ticket. The shipping frontend determines what each screen must still do.

## What carries forward

I checked the [original feature inventory](REDESIGN_AUDIT.md), the frontend at the start of this work (`239c327`), M8 and the M9 exploration. The following is the acceptance checklist for the redesign. Each feature stays available as its page evolves.

| Surface | Keep in production |
|---|---|
| Shell | Five destinations, direct URLs, Back/Forward, modified clicks, skip link, market search, feed and source health, network, wallet selection, My dashboard and Disconnect. |
| Discover | All markets, Price gaps and Watchlist. Featured questions and charts, category browsing, sport and asset filters, deployer and closing filters, sorting, URL state, linked asks, gaps, movers, trends, book quality and freshness. |
| Event | Full question and outcome context, outcome switching, chart ranges and comparisons, live depth, side and size controls, cost and fee breakdowns, settlement rules, lookalikes, venue-only outcomes and every link, review and removal tool. |
| Portfolio and tickets | Positions, orders, trade and order history, filters, cancel, Sell, Close all, ticket review and results. Retain the distinction between an estimate and an actual testnet order. |
| Leaderboard and Trader | Ranking windows, 24h rank movement, expandable PnL details, coverage, address links, trader chart and activity tabs, and direct links to a trader and period. |
| Deployers and Settings | Deployer activity, quality and market links back into Discover. Keep wallet and trading-key approval, status, expiry, checks, test and removal actions. |

## Decisions

1. **Production scope**
   - **(a) Recommended.** Build the shared shell and visual rules first. Apply them to existing headers, controls, tables and market identifiers where already shared. Verify every page in context. Keep Discover’s current content order and Event’s trading workflow intact for their own milestones.
   - **(b)** Include the full Discover recomposition in M10. This would require deciding which market leads and how to obtain a size-specific comparison on Discover before settling the shell.

   With (a), the first visible change is a more coherent workspace across all pages. The featured 500-contract comparison stays in M9 until we can support it with real coverage, sizes, latency and failure states.

2. **Brand, navigation and account**
   - **(a) Recommended.** Adopt C’s crossed mark beside CROSS and its clear active underline. Use a single desktop row with Discover and Portfolio first, then Leaderboard, Deployers and Settings. Keep global search, the network badge and the real wallet control visible. Allow the existing second row where space is constrained.
   - **(b)** Keep the text-only wordmark and M8 navigation spacing. Apply the new treatment only to search and account controls.

   Event stays under Discover. Trader stays under Leaderboard and remains reachable from a trader address or My dashboard. M9’s Trader shortcut, direction switcher, eye button and fixture selector were review tools. No extra production destinations.

3. **The feed C omitted**
   - **(a) Recommended.** Keep a compact, visually quieter strip below the header. Distinguish news, sports, ticker changes and trending outcomes with alignment and restrained separators. Preserve source failure information, full titles, external links and market navigation. Keep the existing owner decision that the strip moves even with Reduce Motion enabled. Hover pauses it and keyboard focus stops it at the start.
   - **(b)** Put the same feed in an on-demand panel opened from the header. This saves vertical space but makes background monitoring an explicit action and introduces new focus and dismissal behavior.

4. **Density, numbers and shared surfaces**
   - **(a) Recommended.** Keep the 1440px cap, existing gutters, five type sizes, Inter, tabular JetBrains Mono and current semantic palette. Use C’s quieter headings and separators. Follow A by aligning each numerical heading and value to the same right edge, reserving room for sort indicators and keeping units with their figures. Use the existing table, button, tabs, filter and page-header components. Keep elevation for distinct tasks such as tickets and overlays.
   - **(b)** Apply the full prototype spacing, including its wider gutters and taller rows, across the app. This leaves less room for venue data and fewer visible rows on a 1280px desktop.

   Check the visible row count and first actionable content at 1280 and 1440 against M8. Avoid a global change to panel borders or padding that erases hierarchy in dense views. Preserve sticky headers, sort direction, signs, precision, UTC before local time, prices in cents and the wording “implied probability”.

5. **How traders recognize markets**
   - **(a) Recommended.** Start with search results as the first production example of B’s treatment. Lead with the outcome or asset and keep the distinguishing event, date, threshold or competition alongside it. Use existing identifiers and available icons with a consistent text fallback. Reuse this pattern on Discover and Event in later milestones.
   - **(b)** Introduce a new illustration and emblem library across market cards, rows and search immediately. This needs coverage and fallback decisions for every sport, asset and unfamiliar deployer.

   Check two similarly named contracts side by side, a multi-outcome team, a long price target and a missing icon. Keep the full accessible name, market ID, 24h volume, trending suggestions, result order, matching behavior and destination. Never guess a team, market identity or venue match from an abbreviation.

## Steps

- [x] Before edits, build the production reference and capture the fixture suite separately from checked-in baselines. Record PF-6 and any other pre-existing differences. Save desktop comparisons for the header, search results, a dense table, Event and the ticket.
- [x] Map the feature checklist above to existing fixture and keyboard cases. Add focused coverage where an affected shell state is missing, including wallet states, feed failure, search ambiguity and return navigation. Do not recapture live data.
- [x] Implement the approved shell, feed, visual hierarchy and shared table alignment using production components and tokens. Keep the exploration isolated from the app. Put any new display derivation beside its component with tests.
- [x] Apply the approved market identity treatment to search. Check `/`, arrows, Enter, Escape, pointer selection, focus return, direct links and Back/Forward. Exercise the real wallet menu with the fixture wallet only.
- [x] Review all pages at **1440×900**. Check **1280px** for density, **1920px** for alignment at the width cap and intermediate widths for the network and wallet. Retain **390px** captures as a regression check only. Mobile redesign remains deferred.
- [x] Run the Impeccable critique, audit and polish pass. Use bolder and colorize selectively where hierarchy or status is unclear. Compare against both M8 and the chosen M9 direction. Fix new in-scope P1s and record other findings with M10 IDs.
- [x] From `frontend/`, run `npm run build`, `npx tsc -b`, `npm run lint`, `npm test`, `npm run focus:check`, `npm run screenshots` and `npm run screenshots:diff` against the fresh preview. Review shared-shell changes on every affected shot. Accept only intended changes and leave PF-6 untouched.
- [x] Update [DESIGN.md](../DESIGN.md), [REDESIGN_AUDIT.md](REDESIGN_AUDIT.md), [OPEN_FINDINGS.md](OPEN_FINDINGS.md) and this roadmap. Record confirmed production decisions separately from proposals for later pages.
- [x] Deliver before-and-after files, check results, preserved features, remaining diffs, parked findings and a suggested commit message. Leave everything unstaged.

## Verification and handoff

| Surface | Evidence |
|---|---|
| Header, feed and search | All five links and modified clicks, skip link, feed pause, roving keys and market navigation. `shell-search-feed` checks the Buffalo pair, Escape, reopening, selection, Back and Forward. Four new screenshots per width cover the pair, a missing BTC icon, feed failure and the wallet menu. The fixture wallet opened My dashboard and disconnected. |
| Discover | Existing filters, sorting, sports and assets, gaps, watchlist, featured questions and loading, stale, empty and error cases. The full sports table shows 16 complete rows at 1280×900 and 1440×900 once scrolled to its header, as in M8. |
| Event and tickets | Existing outcome, chart, book, venue, linking, review, focus, ticket and safeguard cases. All three venue rows remain visible for #1488. The Event ticket remains an estimate and Portfolio retains testnet review and result states. |
| Portfolio | Disconnected, positions, orders, histories, filters, missing data, Sell, Cancel and Close all. The keyboard case also checks Escape from the wallet menu. |
| Leaderboard, Trader, Deployers and Settings | Existing windows, movement, details, trader tabs, directory sorts, connected wallet and key states. At both desktop widths the first 15 ranked rows fit at 900px height. Deployers retained column positions through both sort directions. |

- A fresh build of the last production UI at `5460bcd` produced 188 control captures. Six initial differences cleared on repeat. Both PF-6 desktop files differed before M10.
- Header and feed still total 82px on desktop. At both 1280 and 1440 the first Discover action moved up 5px, the first Leaderboard row moved up 4px and the first Event action stayed at y106. Checked widths from 390 to 1920, including 1024×580. Network, wallet and open search fit with no wallet, a read-only account and a long provider name.
- Build, TypeScript, lint and all 322 tests passed. All 712 focus stops across 14 cases passed. Vite’s existing chunk warning remains (809.59 kB minified, 242.08 kB gzip). See [M10 findings](OPEN_FINDINGS.md#m10-shell-and-shared-components-2026-12-14) for the critique, audit and two corrections.
- Reviewed 98 states at each width, repeated outliers and rechecked affected narrow tables after polish. Updated 184 existing references for shared presentation and added eight. The final diff matches 194 of 196. `event-outcome-picked@1440.png` and `shell-skip-link@1440.png` still differ and are unchanged in Git.
- Supplied an offline desktop comparison and PNGs. Verification used headless Chrome with fixtures only. No live wallet, signing, screen reader or physical device checks.

## Later milestones and exclusions

- **M11 · Discover.** Bring the cross-venue comparison into the first screen while retaining category browsing, featured markets, filters, watchlist, table, gaps and movers. Decide lead selection, eligibility, size, data fetching and sparse coverage first.
- **M12 · Event and execution.** Carry market, side and size through comparison and ticket review. Decide how to handle mismatched settlement, old books and missing testnet equivalents before changing the handoff.
- **M13 · Supporting workspaces.** Adapt the Portfolio, Leaderboard, Trader, Deployers and Settings sketches around the full feature checklist. **M14** remains the cross-app review.
- No production fixes to parked findings without separate approval. D-F1, E-F1, E-F2, E-F4 and E-F10 remain open. No change to behavior in `src/features/`, `src/api/`, `src/hooks/`, `src/types/` or `src/utils/`.
- No changes to order calculations, signing, the 900 USDC testnet buy cap, ±5¢ band, key expiry, sessionStorage or network selection. No live orders, wallet approvals, mainnet enablement or trading on other venues.
- No backend edits, database access, new dependencies, rebrand beyond the proposed mark, mobile redesign or automatic progression into M11.
