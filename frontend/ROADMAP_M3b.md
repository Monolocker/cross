# Milestone 3b roadmap: every outcome on the Event page

Status: **built, waiting for your review.** You approved all four recommendations, plus: remove the "Part of a question" fold, and the Market spec follows the selected outcome. M4 waits until M3b is committed.

## Goal

An outcome that belongs to a multi-outcome question, such as Buffalo Bills in "2027 NFL winner", should show the whole question, as in your Hyperliquid reference:

- **A chart of several outcomes at once.** A Compare menu turns outcomes on and off, like your 4th screenshot.
- **A table of every outcome under the chart.**
  - Clicking a row opens that outcome's Yes order book, with tabs for its No book and its own Yes/No chart.
  - Each row has Yes and No buttons. Pressing one points the order ticket at that outcome and side.

Our style and rules stay as they are:
- prices in cents
- "implied probability", never "chance"
- times UTC first
- our tokens and series colors
- the comparison stays above the chart (M3 decision 1)

A market that isn't part of a question (a plain Yes/No market) keeps its current chart and book. Its ticket does get the Yes/No switch from decision 3.

## What I found

- **The outcomes are already loaded.** `GET /markets` lists every outcome with its question (`parent.id`), so the page can find its siblings without a new request. Question 200 has 7: Bills 17.9¢, Chiefs 9.3¢, Rams 3.5¢, Seahawks 1.5¢, Cowboys 0.8¢, Ravens (unreliable book) and the Fallback. Today 29 questions are live, the largest with 9 outcomes.
- **Several histories at once already works.** The M2b featured panel charts up to 3 outcomes (`usePriceHistories` + `LineChart`, keyboard readout, cents), and M3b reuses both.
- **A No chart needs no new data.** The backend serves side 0's history only. Its comment says side 1 is exactly 1 − side 0, because the two books are merged (verified in the Milestone 19 probe). So the No line is 1 − Yes, computed in a small tested function next to the chart.
- **No books exist** (`/markets/{id}/book?side=1`), and today's order book already switches to them.
- **Cost estimates cover Yes only.** `GET /markets/{id}/execution` walks side 0's book. That's why today's ticket shows No greyed out with "Cost estimates cover Yes for now". Buying No through the ticket needs decision 3.

## Decisions I need from you

1. **What happens when you press Yes or No on another outcome.**
   - **(a)** That outcome becomes the page's outcome. The header, stat strip, Compare venues and ticket all switch to it ("Kansas City Chiefs — 2027 NFL winner", ticket on Chiefs · Yes). The URL changes to `?market=1491` without adding a Back step, so a copied link opens it. The chart, its toggles, the outcome table and your scroll position stay put.
   - **(b)** Only the ticket switches. The rest of the page stays on Buffalo Bills, so the ticket and the comparison above it can disagree.

   *Recommendation: (a).* Every number on the page then describes the same outcome. On Hyperliquid the page is the question, so every number there follows the selected outcome too.

2. **Where the question's chart and table go.**
   - For an outcome in a question, one **"Outcomes" panel** replaces today's "Price history" and "Order book" panels, in the same place: below Compare venues, above the rules. It holds:
     - the chart, with 1D/1W/1M/All and Compare
     - the table of outcomes, with the page's outcome row open on its Yes book
   - One row is open at a time, so at most one book streams over the socket, as today.

   *Recommendation: as described.* The separate order-book panel would repeat the open row. If you'd rather keep the order of your reference (chart right under the title, above the comparison), say so. It's a one-line move, but it reverses M3 decision 1.

3. **Buying No from the ticket.**
   - **(a)** The backend adds `side=0|1` to `GET /markets/{id}/execution`.
     - Hyperliquid walks that side's book.
     - Polymarket prices its No token and Kalshi its No side, where the link allows. A venue that can't returns its row with "No-side estimates not available for this venue yet".
     - It's backend work, run as its own session in a worktree as before, and you merge it.
     - With it, the ticket's Yes/No become real buttons, and Compare venues follows the chosen side ("Buy No").
   - **(b)** Frontend only. No becomes selectable and shows its price, but the estimate still covers Yes, with the existing note.

   *Recommendation: (a).* "Press No, the ticket updates" isn't honest if the numbers under it are still Yes's.

4. **Chart rules.**
   - **At most 3 lines at once.** DESIGN.md's series rule: no fourth color passed the colorblind checks. The Compare menu reads "3 of 7 selected · up to 3 · keep at least one". Unticked outcomes are disabled while 3 are on, with the reason shown.
   - **Starts with** the page's outcome plus the two highest-priced others (Bills, Chiefs, Rams). The page's outcome is always on.
   - **Colors stay with their outcome** while it's on, and a newly added outcome takes the free color. Turning one off never repaints the others (DESIGN.md: color follows the entity).
   - **Axis and readout.** The y axis is in cents. The legend above the plot is the readout (each outcome's price, at the crosshair or latest), as on the featured panel. No volume strip with several lines; an opened row's own chart keeps it.
   - **Table rows:**
     - the color dot if charted, a hollow dot if not
     - name and 24h volume
     - Yes price with its 24h change
     - Yes and No buttons with each side's ask in cents
   - **Order.** Rows sort by Yes price, highest first, with the Fallback last. An unreliable book shows its price faint with a warning, as everywhere else.
   - **Button colors.** Yes is a green-tinted button and No a red-tinted one, as on Hyperliquid. The selected side is filled. Team colors stay for M4, as planned.

   *Recommendation: as listed.*

## Steps

### 0. Data
- [x] Decision 3 (a): backend session for `side` on `/execution`, with tests. You merge it. `src/types` and `src/api` get the optional parameter, which is additive only. I'll ask before touching `src/api`, as CLAUDE.md requires.
- [x] Fixtures: capture candles (1D/1W/1M), both books and both-side execution estimates for every outcome of question 200, plus one plain Yes/No market, with `capture.mjs --add`.

### 1. Pure logic, next to the components (tested)
- [x] `questionOutcomes(markets, market)`: the siblings in table order (price, Fallback last).
- [x] `noSeries(points)`: 1 − Yes, gaps kept (already existed as `mirrorPoints` in `charts/series.ts`).
- [x] `assignColors(previous, selected)`: colors stick to outcomes, at most 3, never repainted.
- [x] `defaultCharted(outcomes, current)`: the page's outcome plus the two highest-priced.

### 2. UI
- [x] `OutcomesPanel`: chart (`LineChart`), range segments, Compare menu (Radix dropdown with checkboxes, already installed), outcome table.
- [x] `OutcomeRow`: expand/collapse (`aria-expanded`, Enter/Space), tabs "Trade Yes", "Trade No", "Chart".
  - The two book tabs reuse M3's order book, split into a panel-free body.
  - The Chart tab is this outcome's own chart: Yes/No switch, volume strip.
- [x] Yes/No buttons per row: `aria-pressed` on the one the ticket uses.
- [x] Ticket (`TradePanel`, still M3's look): the outcome's name above the Yes/No pair, which become buttons. The estimate follows the selected outcome and side. Its safeguards and notes are unchanged.
- [x] Decision 1 (a) wiring in `App.tsx`:
  - picking an outcome replaces the URL and selected market without remounting the page or scrolling
  - Back still leaves the page as before
- [x] States:
  - chart: skeleton, one history failing (that line missing, with a note), all failing (error and reason)
  - a row's book: loading, error, "No resting orders"
  - a settled question: chart from recordings, no books, ticket says settled

### 3. Docs and verify
- [x] DESIGN.md: Outcomes panel, Compare menu, outcome row, Yes/No buttons. REDESIGN_AUDIT.md. This file ticked.
- [x] Build, lint and tests pass.
- [x] New screenshots:
  - Outcomes panel default
  - Compare menu open
  - 3 selected (others disabled)
  - one line turned off
  - row open on Trade No
  - row open on Chart (No)
  - Chiefs picked via its Yes (ticket and URL switched)
  - plain Yes/No market (unchanged chart, ticket switch)

  All are diffed against the M3 baseline, and only Event pages should change.
- [x] Keyboard walkthrough (menu, checkboxes, rows, tabs, Yes/No), contrast check, design critique.

### 4. Hand-off
- [ ] Report with screenshots and a suggested commit message. I commit only if you ask.

## Changed from the plan

- **Yes and No share one chart** in a row's Chart tab (your request mid-build), instead of a Yes/No switch: Yes in `series-1`, No in `series-2` (DESIGN.md's Series Rule keeps green/red off lines), the volume strip kept, both prices in the readout.
- **Order book price grouping** (your request): 0.001¢ / 0.01¢ / 0.1¢ / 1¢ on every book, the standalone panel included. Bids round down, asks up. A row's Yes and No tabs share one setting.
- **Fixed decimals in every order book** (your request): "99.100¢", not "99.1¢", including best bid/ask/spread. Done next to the book; `utils/format` is unchanged.
- **Table headings aligned** (your request): the 24h change got its own column, so "Implied probability" sits over the values, "24h" over the changes, and "Buy" centered over 96px buttons.
- **Uneven book sides** no longer stretch the shorter side's rows (found while checking the grouping).
- **The page's outcome row** stays open when another outcome is picked (decision 1: the table stays put). The newly picked row shows its filled Yes or No.
- **The backend change** was merged into this branch at your request in its session (`b55051b`, not pushed). It touches `backend/` only.
- **A venue that can't price No** (a comparable Polymarket link to a market with named outcomes) shows the backend's message muted in its row, not as a red error; real failures stay red. New shot `event-outcome-no-unavailable`.
- **Narrow screens:** the outcome table scrolls sideways under ~700px rather than clipping the Buy buttons.

## Out of scope
- Selling, limit orders, a dollar amount instead of contracts, and placing orders from the Event page (M4).
- Team-colored buttons (M4) and logos per outcome.
- Charting more than 3 outcomes at once; open interest (not in our data).
