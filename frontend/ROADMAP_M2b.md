# Milestone 2b roadmap: charts on Discover

Status: **done, waiting on your review.** All four decisions approved as recommended (with three chart colors, not four: see step 1). M3 starts after your review.

## Goal

Bring price charts onto Discover, as Hyperliquid's outcomes page does, while keeping the dense terminal look from M2. A trader landing on Discover should see:

- how the biggest markets have moved
- a trend for every row in the table

All of this comes without opening a market.

What we take from Hyperliquid's page (app.hyperliquid.xyz/outcomes):

- a featured market with a multi-outcome chart, its outcomes, and a pager through the top markets
- per-outcome colored lines with a price legend

What we don't take:

- the card grid ("Upcoming", "Crypto", "Highest Open Interest" rows of cards). The M2 table with tabs and filters already covers it, more densely.
- "Odds 61%". Our rules say prices are in cents, never "odds" or "chance".
- the auto-rotating carousel

**Behavior stays the same.** None of these change:

- filtering
- sorting
- grouping
- polling
- the URL state from M2
- the Event page

The charts read data that already exists: `usePriceHistory` (`GET /markets/{id}/candles`). If you approve decision 2, they also read one new batch endpoint.

**Done means:**

- `npm run build`, `npm run lint` and `npm test` pass.
- New fixture screenshots.
- A keyboard walkthrough works.
- Contrast is checked, including the chart line colors.
- A design critique pass is done.
- A report to you with screenshots and a suggested commit message (you commit).

## What I measured

- One chart costs one `GET /markets/{id}/candles` call. On a cold cache the backend asks Hyperliquid for candles, which takes 0.5–2 s and counts against the same Hyperliquid rate limit as the backend's trade collector. After that it's cached (about 2 ms).
- A handful of charts is fine. A chart for every row is not: about 320 markets on a cold cache would be hundreds of Hyperliquid requests every time the cache expires.
- The backend already records every live market's price every 5 minutes into its own database (`history.py`, `recorded_prices`). That's enough for a 7-day trend line, and reading it costs nothing at Hyperliquid.

## Decisions I need from you before I start

1. **The featured chart panel.** A panel at the top of the main column shows one market:
   - title, category and deployer
   - its outcomes: price in ¢, 24h change, volume
   - a multi-line chart (1D / 1W / 1M)
   - a pager "‹ 2 / 5 ›"

   It pages through **the top 5 by 24h volume within the current tab and filters**, so the Sports filter features sports. Clicking the title or an outcome opens the market. The pager works with the mouse, and with ← / → when it has focus.
   - *Recommendation: yes, with no auto-rotation.* Content moving under the cursor is wrong for a terminal, and your Mac has Reduce Motion on.
2. **Trend sparklines in the table.** Options:
   - **(a)** A new column "7d" with a small sparkline per outcome row. The data comes from one new backend endpoint, for example `GET /sparklines?range=7d`, which returns a downsampled 7-day series for every live market from the app's own 5-minute recordings: one request, cached, no Hyperliquid cost. This is backend work plus a new fetch function and hook in `src/api/`, so it needs your OK. I'd run the backend part as its own session in a worktree, as with the Kalshi fix, and you'd merge it.
   - **(b)** No row sparklines; the featured panel only.
   - **(c)** Per-row candle requests for the rows on screen. *Not recommended*, because of the rate-limit cost above.

   *Recommendation: (a).*
3. **Payout multiple.** Hyperliquid shows "Pays 1.65×" next to each outcome. We'd show the price in ¢ and a "Pays" column: 1 ÷ the Yes ask, as a small pure function next to the component, labelled "before fees" in the header tooltip.
   - *Recommendation: yes.* It's the quickest read of upside, and every price stays in cents.
4. **Chart line colors.** Today the palette has no colors for series. Green and red mean up/down, amber means warnings, blue means interactive, and the venue colors mean venues. I'd add four categorical chart tokens to DESIGN.md and `app.css`, checked for contrast on `surface` and for color-blind separation. Lines are colored by outcome order, and each legend entry carries its price, so color is never the only cue.
   - Team colors (CHI navy, JAX teal) are planned for M4's outcome buttons. If you want them on the chart too, that's a bigger data question (there's no team-color source today), so I'd leave it for M4.
   - *Recommendation: the four neutral chart tokens now, team colors in M4.*

## The page, top to bottom

```
Discover · 320 open outcomes · …                                          (as M2)
All markets | Price gaps | Watchlist                                      (as M2)
[All][Sports][Crypto][Econ][Tradfi] | Deployer ▾  Closes ▾        Sort ▾  (as M2)

┌ Featured ── Sports · Deployer: out ─────────────── ‹ 2 / 5 › ┐  ┌ Largest price gaps ┐
│ NFL Regular Season: Chicago Bears v Jacksonville Jaguars     │  │ …                  │
│ OUTCOME   PRICE   PAYS    24H        ● CHI 60.7¢  ● JAX 39.3¢│  ├ Biggest movers 24h ┤
│ CHI       60.7¢   1.65×   +0.4       ╭────────────╮ 70¢      │  │ …                  │
│ JAX       39.3¢   2.54×   −0.4       ╰─ multi-line ─╯ 40¢    │  └────────────────────┘
│ $487.7K vol 24h · closes Dec 07 18:00 UTC    [1D|1W|1M]     │
└──────────────────────────────────────────────────────────────┘
┌ MARKET ──── YES ASK BY VENUE ─ BEST YES ASK ─ GAP ─ 24H ─ 7D ─ VOL 24H ─ CLOSES ┐
│ (the M2 table, plus the 7d sparkline column per decision 2)                     │
└─────────────────────────────────────────────────────────────────────────────────┘
```

## Steps

### 0. Fixtures (moved here from M3's step 0)
- [x] Re-capture the fixtures. That brings in Kalshi link 36 and re-picks any market that drifted. Extend `capture.mjs` to save candles (1d / 1w / 1m) for the top 5 by volume of each tab-and-filter combination the screenshots use, and the sparkline response if decision 2 is (a).
- [x] Re-shoot the baseline from the current (M2) code.

### 1. Chart primitives (`src/components/charts/`), hand-built SVG, no chart library
- [x] `LineChart`: several series, a y axis in ¢, a time axis in UTC, a crosshair with a readout of every series at that time, the legend with prices, and a token-only palette. It keeps PriceChart's honesty rules: a gap in the data is a gap in the line, never a straight join.
- [x] `Sparkline`: one series, about 80×24, no axes, colored neutral `fg-3` (not up/down: the 24h column already carries direction), the last point as a dot, and an accessible label ("7-day trend, 58.1¢ to 60.7¢").
- [x] Pure helpers (scales, downsampling, path building) with unit tests.

Note: only three colors passed the color-blind check together on `surface`, so charts draw at most three lines (the top three outcomes by price) and name the rest.

### 2. Featured panel
- [x] Candidates: the top 5 by 24h volume among the entries the table shows (tab and filters applied), one per question.
- [x] Outcomes:
  - Games with named sides (CHI / JAX) show both sides as two lines; side 1 is 1 − side 0, as the backend already notes.
  - Multi-outcome questions show their top 4 by price, plus "+ N more" linking to the question.
  - Yes/No markets show Yes only.
- [x] Outcome table (price ¢, pays ×, 24h change) next to the chart. The range switch is on `SegmentedControl`.
- [x] Pager: buttons with `aria-label`, ← / → when focused, the position as "2 / 5", and no motion.
- [x] States:
  - loading: a skeleton shaped like the panel
  - chart error, with the reason, inside the panel; the outcome table still shows
  - not enough history ("Chart starts when the market has 2 recordings")
  - no candidates (the panel hides, so the empty table state speaks)
  - stale (dims with the table)

### 3. Table sparklines (if decision 2 is (a))
- [x] Backend endpoint, built in a separate session after your OK, from the app's own recordings. It returns `{marketId: [[t, price], …]}` for live markets, downsampled to about 48 points, and is cached for 5 minutes.
- [x] `src/api/`: a new fetch function and a `useSparklines()` hook. This only adds; nothing existing changes.
- [x] A "7d" column between 24h and Vol 24h. Group rows show none. A row with fewer than 2 points shows "—".

### 4. Rail
- [x] Unchanged from M2 (Largest price gaps, Biggest movers). If the featured panel makes the page feel top-heavy at 1440×900, I'll say so at review rather than move things on my own.

### 5. Cleanup
- [x] The design tokens and DESIGN.md get the chart palette and the "featured panel" and "sparkline" component notes.

### 6. Verify
- [x] Build, lint and tests pass.
- [x] Screenshots:
  - Discover default (featured = top market)
  - featured page 3 of 5
  - Sports-filtered featured
  - featured chart error
  - not enough history
  - a table with sparklines
  - the existing Discover states (loading, error, stale, empty)

  All are diffed against the re-shot baseline. Pages other than Discover should be unchanged.
- [x] Keyboard walkthrough: Tab reaches the pager and range switch before the table; ← / → page; the row arrow keys still work; Enter on an outcome opens it.
- [x] Contrast:
  - chart tokens on `surface`, at 3:1 or better for lines
  - legend text at 4.5:1 or better
  - color-blind simulation of the four chart colors
- [x] Design critique pass on Discover. Material findings get fixed here.

### 7. Hand-off
- [x] Report: screenshots, what changed, what was deleted, open questions, and a suggested commit message. I don't commit.

## Out of scope for M2b

- Section card rows (Upcoming, Highest OI, …), "New Markets" and "Highest Volume" rail panels. Say so if you want any of them, and I'll add them as a decision.
- Team colors (M4).
- Charts on the Event page (M3 restyles its existing chart).
- Phone layouts.
