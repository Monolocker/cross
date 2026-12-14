# Milestone 11 · Discover

Status: **Complete 2026-12-14 · approved decisions 1a–6a · unstaged for owner review.** Production reference [M10](ROADMAP_M10.md) at `1724103`. The owner selected [C’s composition, A’s numerical alignment and B’s recognizable markets](explorations/m9/README.md).

## Goal

Let a HIP-4 trader answer three questions on the first screen. Which outcome am I looking at? What would the same position cost on each linked venue? Which quotes and settlement rules need a closer look? One click opens the exact outcome on Event. When links are scarce, the first screen should still be useful for discovering markets.

## What the production data supports

The Dec 4 recordings contain 316 open outcomes, 287 after Cross excludes fallback outcomes. The bulk link response covers 22 distinct HIP-4 IDs. **Only one is in the displayed set.** Buffalo Bills #1488 has two comparable links, one on Polymarket and one on Kalshi. M10 counts the entire link map beside the open-outcome total. These figures describe the recorded snapshot only.

For 500 Yes, the recorded Hyperliquid ask is 17.93¢ and its break-even is 17.95¢. Polymarket’s are 18.00¢ and 18.74¢. All three books are over 60 seconds old at the fixture clock. This is a useful test of whether traders can read the numbers without mistaking an old estimate for a current opportunity.

## Decisions

### 1. First screen and featured charts

- **(a) Recommended.** Give the comparison and featured charts one shared space on **All markets**, including filtered views. Default to **Compare venues** when an eligible market exists. Keep **Featured charts** one click away with its five busiest questions, manual paging, series, ranges and status flags. With no eligible market, lead with the existing chart. Keep Price gaps table-first and Watchlist scoped to watched markets with its existing charts.
- **(b)** Stack a comparison above the existing chart. Both are immediately visible, but the second large panel pushes the market list below the fold.

With (a), use M10’s shell and consolidate Discover’s title, coverage, tabs and controls. Give the lead the full content width. On the left show the outcome, event or threshold, closing context, volume and one **Open market** link. Use C’s restrained illustration treatment for known categories, with existing asset or sport marks and a text fallback. On the right keep venue, best ask, average fill, cost now and break-even aligned. Put the qualification immediately under the figures. Start the market list and the gaps/movers rail below it. Target at least four complete market rows at 1280×900 and 1440×900 on the default fixture.

### 2. Which outcome leads

- **(a) Recommended.** Among listed, open binary outcomes passing the active filters, choose the highest 24h volume with a usable Hyperliquid ask and at least one linked external ask for the same side. Unknown volume comes last. Break ties by stable market ID. Select the specific outcome before grouping, even when a sibling leads its question. Label the panel “Featured comparison” and explain in the selection note that Cross picked it by linked 24h volume when the view opened.
- **(b)** Lead with the largest visible ask gap. This mirrors the gap table but can give a thin or mismatched book the most prominent position before size and fees are known.

Do not hard-code Buffalo, infer matches from names, or reach outside a filter to fill the space. The list sort still controls the list. Hold the selected ID through ordinary refreshes while it remains eligible. Re-evaluate on filter changes or loss of eligibility. Preserve a deliberate switch to charts while data refreshes. Never auto-rotate or take keyboard focus when a response arrives.

### 3. Size, side and request budget

- **(a) Recommended.** Show an explicitly labelled **estimate for 500 contracts** on the first side, matching Event’s current defaults. Use the actual side label, for example Yes or a team name. Reuse `useExecution(id, 500, 0)` for the displayed comparison only. Keep changes to side and size on Event.
- **(b)** Show only the existing venue asks and gap. This adds no execution reads, but a trader must open Event to see the effect of depth and fees.

Option (a) adds one active read-only execution query on Discover, using the existing 15-second refresh and cache key. Keep the existing bulk link query. Do not fetch execution estimates per row or across candidates to choose the lead. Stop observing the execution query when the comparison is hidden. Match market, size and side before rendering, including during rapid filter changes and cached transitions. Use the existing legacy side convention. Never show the prior market’s figures under a new name. The link opens the existing Event URL without creating an order or changing ticket state.

### 4. What earns a ranking

- **(a) Recommended.** Compare full-size estimates from the same execution response. Show reviewed comparable links with a visible **Comparable** cue and settlement note. Qualify any result as the lowest estimated break-even among the eligible books shown. Label auto-matches as unreviewed and exclude them from ranking until reviewed.
- **(b)** Rank only identical links. Still show comparable estimates and explain why they are unranked. This is stricter but would leave both recorded Buffalo links outside the comparison even with fresh books.

For either option, keep Hyperliquid, Polymarket and Kalshi in fixed order where linked. Reuse Event’s units, fee and cost calculations. Use the execution book’s own ask and timestamp in each row, UTC before local. Keep list ask gaps separate from execution savings. A comparable link can differ in closing time or settlement. Show the difference beside the figures and preserve the route to full rules.

| Evidence | Display |
|---|---|
| At least two eligible venues including Hyperliquid | Rank by full-precision break-even after fees and slippage. Compare with the next eligible venue before rounding. Treat equal displayed break-evens as tied at shown precision. |
| Partial fill, unavailable quote, missing break-even, failed row or unreliable book | Name the reason and show filled/requested size where known. No full-size cost for partials, no invented zero and no ranking for that row. Keep wide-book and high-slippage warnings. |
| Book older than Event’s 60s threshold, invalid, missing or future time | Label the observation and withhold that row from the ranking. The recorded Buffalo example shows dated estimates with no winner. |
| Fewer than two qualifying venues, unreliable Hyperliquid, stale market list or failed refresh | No winner or savings claim. Explain what is missing. Identify any retained snapshot as stale. Preserve the Event link and market browsing. |

These are presentation rules for the new Discover comparison. Changing the Event verdict, age policy or trade controls requires a separate decision in M12.

### 5. Coverage, loading and failures

- **(a) Recommended.** Explicitly bring **D-F1** and the linked-count mismatch into M11. Pass the existing bulk query state through `App.tsx` to Discover. Count distinct linked outcomes in the same filtered set as the open count. Count gaps separately using the existing gap logic. Two external links on one outcome count as one linked outcome.
- **(b)** Limit the new status treatment to the comparison. Leave the existing header and gap states unchanged. This retains the conflicting totals and transient zero counts.

With (a), distinguish pending, unavailable, stale, successful empty and partial coverage across the header, Price gaps tab, rail and venue-dependent fields. While pending, show available HIP-4 data with its source and reserve the lead space. Report zero only after a successful read establishes it. A link read failure leaves browsing and featured charts usable with a retry. An execution failure keeps the selected market and explains why its estimate is unavailable. Neither failure should send the trader to an unrelated market.

### 6. Market browsing and recognition

- **(a) Recommended.** Carry C’s compact watch rows into each existing category section on All markets. Keep Sports, Crypto, Econ and Tradfi, six entries per section, links to full categories, watch stars and grouped questions. Use B’s recognizable outcome names and A’s fixed numeric edges. Keep the detailed tables for category, Price gaps and Watchlist views. Apply the same naming rules there to address **M10-6**.
- **(b)** Keep the current three-card grid under the comparison and improve names only. This reduces the change to browsing but leaves fewer outcomes and less comparable information above the fold.

With (a), lead with both teams before the league, or asset and threshold before expiry. Preserve the full question, outcome, distinguishing date and market destination. Keep grouped alternatives visible and individually reachable. Reuse M10’s tested identity logic where applicable. Keep price, Pays, movement, trend, venue, gap, book warnings, volume, deployer and closing information where currently available. Label the existing global rail “Across all markets” (D-F15, scope label only) and avoid a repeated grid of empty venue columns for single-venue markets.

The lead is a preview. While it is shown, keep normal browsing results intact so no outcome disappears behind a hidden chart. When charts are shown, retain the existing featured-question deduplication. Never remove an entire question because one sibling is being compared. Preserve filters, facet counts, URL history, sorting, watchlist actions, modified clicks, arrow navigation and return to the filtered list.

## Steps

- [x] Capture M10 separately from the checked-in baselines. Record the two PF-6 differences and any other drift before edits. Measure first-screen content and the 16-row sports table at 1280 and 1440.
- [x] Test pure display helpers beside Discover for coverage, filtered lead selection, stable ties, sibling identity, ranking and exclusions. Verify the recorded 287 / 1 case. Use explicitly synthetic fixture overrides for dense coverage, ties, fresh books, failed responses and partial fills.
- [x] Build the shared lead area, coverage states and one-query estimate. Verify request counts, cache reuse, late responses, retry, loss of eligibility, and no execution reads on Price gaps, Watchlist or the chart-only view.
- [x] Recompose the market list, chart access and rails. Preserve the [production feature inventory](ROADMAP_M10.md#what-carries-forward). Check real long team names, asset prefixes, thresholds, missing logos, watch actions and keyboard access.
- [x] Review at 1280×900, 1440×900 and 1920px. At 390px check for regressions only. Compare against M10 and M9 C, including the no-link case. Use Impeccable’s layout and typography guidance where useful, then critique, audit and polish. Fix new in-scope P1s and record remaining findings.
- [x] From `frontend/`, run `npm run build`, `npx tsc -b`, `npm run lint`, `npm test`, `npm run focus:check`, `npm run screenshots` and `npm run screenshots:diff`. Review changes individually, including Event and both ticket surfaces. Keep both PF-6 desktop baselines untouched.
- [x] Update DESIGN.md, REDESIGN_AUDIT.md, OPEN_FINDINGS.md and this roadmap. Deliver comparison files, check results, outstanding differences and a suggested commit message. Leave everything unstaged.

## Out of scope

- Event and execution redesign, order handoff, new size or side controls, new routes, changes to search matching, supporting workspaces and mobile redesign.
- Parked findings beyond the explicit decisions above. In particular E-F1, E-F2, E-F4, E-F10 and PF-6 remain open.
- Changes to behavior in `src/features/`, `src/api/`, `src/hooks/`, `src/types/` or `src/utils/`. No backend edits, database access, live fixture recapture, new dependencies or invented production data.
- No changes to the 900 USDC testnet buy cap, ±5¢ band, trading-key expiry, session storage, network selection or signing. No live orders, wallet approvals, mainnet enablement or trading on other venues.

## Owner follow-up · 2026-12-14

- [x] Use the M9 venue logos next to full venue names throughout Discover and Event comparisons. Keep the existing comparison data, controls and settlement cues. Retain short codes in compact prices outside the comparison panels.
- [x] Add the HIP-4 deployer between 24h volume and closing time. Reuse the list’s `venueLabel` for the selected outcome. No detail request is needed. Checked `out`, `fox`, `skew` and the native Hyperliquid label with local overrides. The panel still measures 266px tall on the recorded Buffalo example at 1280 and 1440.
- [x] Match M9’s break-even column on every Discover and Event comparison, including markets with a single full-size quote or only automatic links. Highlight all displayed minima in 16px semibold Signal Blue, including ties at displayed precision. Other prices use 13px medium. This visual minimum is separate from the ranked winner. Keep the existing rules for warnings, badges, savings and ticket actions. A partial, failed or unavailable row cannot set the minimum.
- [x] Verify single-venue Event rows with recorded Atlanta, BTC, oil, Kansas City, Seattle, Dallas and Los Angeles estimates. Exercise automatically matched Discover comparisons with synthetic links on multiple markets. Check that the emphasis follows Hyperliquid, Polymarket and Kalshi and does not imply a ranked result.
- [x] Extend Compare venues and Featured charts to Crypto, Econ and Tradfi. Where linked asks are absent, lead with an open binary outcome in that filter, preferring a usable Hyperliquid ask. Upgrade to a linked comparison when one becomes available. Distinguish missing links from a failed lookup. Offer a timestamped list ask and retry when a single-venue estimate fails.
- [x] Apply the football illustration’s blue palette to every large asset mark with one SVG filter. Frame square logos in the inner circle, preserve the shapes of transparent marks and use a blue initial when an image fails. Keep small asset icons and venue branding unchanged.

## Verification · 2026-12-14

- Compared against the saved captures from M10 at `1724103`. All 196 controls matched the baselines except the two previously parked PF-6 images. No live capture, wallet, signing or database access.
- Four complete grouped entries fit under the comparison at 1280×900, 1440×900 and 1920×900. Sports still shows 16 rows at the table top at both target widths. At 390px the comparison scrolls within its panel. A minimum width keeps market names legible in the narrow table. See [M11-7](OPEN_FINDINGS.md#m11-discover-2026-12-14) and LB-6.
- Recorded coverage is 287 open outcomes, one linked outcome and one gap. All three books are old, so the recorded screen names no winner. Synthetic fresh books give a 0.78¢ difference using unrounded break-evens. Other overrides exercise ties, partial fills, unreliable books, failures and missing links.
- One active execution read on first display. Opening #1488 on Event and going back reused the estimate. No execution reads on Price gaps or Watchlist. Crypto, Econ and Tradfi now use one observer each when their comparison is visible. Chart mode stayed quiet past a 15-second poll. Both retries recovered. A late Buffalo estimate stayed out of Crypto. With synthetic extra coverage the selected outcome held through volume reordering and changed when the link disappeared on the next 30-second refresh.
- Watch and unwatch, manual chart paging, arrow navigation, opening the selected outcome and returning to the filtered list passed. The keyboard suite covered 948 stops across 18 paths. Screen reader and physical device testing remain outstanding.
- Build, TypeScript, lint and 341 tests in 47 files passed. Vite still warns about the main chunk (828.33 kB minified, 248.13 kB gzip). No new dependencies.
- Reviewed 111 fixture views at 1440 and 390. Recaptured 94 images for the logo and deployer follow-up and 77 for the initial break-even typography. Rechecked 54 images for the all-market follow-up, including single-source Event views and Discover with old books. M11 updated 100 existing images (45 Discover and overlay images, 55 Event images) and added 26. The final screenshot diff exits nonzero with 219/222 matches. Both PF-6 references remain unchanged. The third difference, `event-link-note-missing@390.png`, matches a pre-M10 capture byte for byte. See M11-8. One keyboard run found the Polymarket radio outside the viewport in the linking sheet. The rerun and the extended category suite passed.
- Checked both views for BTC #58044, the FOMC decision #19988 and SKHX #58075. The recorded list has no external links or execution captures for those outcomes. Local synthetic estimates exercised successful fills separately. A list restricted to oil #53915 uses the original recorded execution. Reviewed all 17 captured asset marks, the Econ icon and a failed BTC image in Chrome.
- Initial critique 31/40. The P1 allowed an unreliable execution book to win when the list quote looked usable. M11 now checks each execution book independently. Post-fix technical audit 16/20. See [findings](OPEN_FINDINGS.md#m11-discover-2026-12-14).
