# Milestone 3 roadmap: Event page (read side)

Status: **done, waiting on your review.** All four decisions approved as recommended. Step 0 was the M2d re-capture (`3a87702`). Where the build departs from this plan, it says so under "Changed from the plan" at the end.

## Goal

Rebuild the reading half of the Event page on the M1/M2 primitives:

- header
- stat strip
- venue comparison
- price chart
- order book
- rules and spec
- "About this market"

A trader should be able to answer three questions without scrolling: what the market is, what it costs where, and how good the book is.

**Behavior stays the same.** These all live in `src/features/`, `src/api/` and `src/hooks/`, and none of them change:

- the venue cost estimates and their size presets
- candle ranges
- the live book socket and its reconnects
- the rules template
- watch and copy link

Only the presentation changes.

**Not in M3:**

- The order ticket rail (`TradePanel`, `OrderTicket`) is M4. It keeps its current look but moves into the new page grid.
- Lookalikes and the linking tools (the "Venue links" fold: `ElsewhereSection`, `SuggestionsPanel`, `ManualLinkPanel`, `LinkConfirmForm`) are M5. They stay as they are, below the new sections.

**Done means:**

- `npm run build`, `npm run lint` and `npm test` pass.
- New fixture screenshots of each Event page state.
- A keyboard walkthrough works.
- A contrast check and a design critique pass are done.
- A report to you with screenshots and a suggested commit message (you commit).

## Decisions I need from you before I start

1. **Section order.** Today the page runs header → stats → **venue comparison** → chart → order book. DESIGN.md says header → price and **chart** → venue comparison → order book.
   - *Recommendation: keep the comparison above the chart and update DESIGN.md to match.* Comparing venues is what Cross is for, the stat strip already shows the price, and the chart is the least actionable section.
2. **Chart units.** The chart labels its axis in percent ("32.9%") when a market's prices are implied probabilities, and in cents otherwise (an earlier decision, 19.3). Everywhere else in the app a price is in cents.
   - *Recommendation: cents on the axis and in the hover readout for every market.* The implied probability stays in the stat strip, labelled "Implied probability". Only the formatter the chart is handed changes. `pricesAreProbabilities` stays as it is.
3. **Resolution rules.** The full rules text is open by default and runs about 40 lines, which pushes the order book's neighbour far down the page.
   - *Recommendation:* show the first 6 lines with a fade, plus a "Show full rules" button. That's a presentational open/closed state; the text itself is untouched.
4. **Re-capture the fixtures first.** Kalshi link 36 (Bills ↔ `KXSB-27-BUF`) exists only in the live database, so today's fixtures can't show a three-venue comparison. Re-capturing also picks up any drift in the other chosen markets. That means re-picking any that went wide or settled, as in M2, and re-shooting the baseline from today's code before I start.
   - *Recommendation: yes.* It's read-only against the backend. If the separate Kalshi auto-matching work has finished and you've approved any new links by then, the re-capture includes them.

## Fixes that follow existing rules (no decision needed)

- "Market-implied chance" becomes **"Implied probability"** (`EventPage.tsx:224`, a copy rule from the brief).
- The gap stat turns amber at 1.5¢ or more. It gets the M2 `GapBadge` treatment instead (contrast steps, no hue).
- **Cheapest venue:** today it's an accent fill on the whole row plus an accent "Cheapest" badge. Per DESIGN.md it becomes a Signal Blue outline and a "Cheapest" badge, with no fill.
- **"Settled" banner:** amber today, but settling is not a warning. It becomes a neutral `Callout` that names the winner ("Settled: Yes won").
- The order book's "updated 8:37:48 AM" is local time only. It becomes UTC first, local second.
- `ChangeBadge` is replaced by M2's `ChangeValue`, and `ChangeBadge.tsx` is deleted (Discover no longer uses it).

## The page, top to bottom

```
Discover / Sports / 2027 USA National Football League (NFL) winner          (breadcrumb)
Buffalo Bills — 2027 USA National Football League (NFL) winner     [Watch] [Copy link]
Binary · Linked on 3 venues · Resolves by Feb 21, 2027 12:00 UTC (6:00 AM CST) · Vol 24h $292K · Deployer: out

┌ Best Yes ──────┬ Best No ───────┬ Yes price gap ─┬ Implied probability ┐   ┌ ticket rail (M4) ┐
│ 18.0¢ ask on PM│ 81.8¢ ask on HL│ +0.2¢ PM → HL  │ 18.2%  +0.5 pts     │   │ sticky           │
└────────────────┴────────────────┴────────────────┴─────────────────────┘   │                  │
┌ Compare venues ─────────────────── [Buy Yes] [100|500|1,000|5,000] [500] ┐   ├ About this market┤
│ HL Hyperliquid  Cheapest   Source        18.18¢ … 18.20¢ all-in [Ticket] │   │ id, deployer,    │
│ PM Polymarket   ≈ Comparable (note)      18.00¢ … 18.74¢ all-in          │   │ coins, times UTC │
│ KS Kalshi       ≈ Comparable (note)      18.00¢ … …                      │   └──────────────────┘
└──────────────────────────────────────────────────────────────────────────┘
┌ Price history ─────────────────────────────────────────── [1D|1W|1M|All] ┐
│ chart in ¢ · volume strip · hover readout · "Latest 18.2¢ · Dec 4 14:00 UTC"│
└──────────────────────────────────────────────────────────────────────────┘
┌ Order book ── Live · 14:37:48 UTC ─ [Yes|No] ┐  ┌ Resolution rules (6 lines + Show full) ┐
│ Best bid · Best ask · Spread                 │  ├ Market spec (fold)                     ┤
│ bids | asks, 28px rows, depth bars           │  ├ Venue links (fold, M5 restyles it)     ┤
└──────────────────────────────────────────────┘  └────────────────────────────────────────┘
Lookalikes (M5, unchanged)
```

## Steps

### 0. Fixtures (decision 4, done in M2b step 0)
- [x] Re-capture with `npm run fixtures:capture`. Re-pick any market that drifted (tight, wide, unreliable, settled-linked) and note it in `capture.mjs`.
- [x] Remove unreferenced fixture files, then re-shoot the baseline from the current (M2) code so M3's diff shows only M3.

### 1. Primitives (`src/components/ui/`)
- [x] `Stat`: label, mono value, note, optional extra (a change value). Portfolio and the trader dashboard reuse it later.
- [x] `Collapsible`: Radix Collapsible, restyled. It replaces the `<details>` folds and keeps them keyboard-operable.
- [x] `LinkTypeBadge`: "Source" (Hyperliquid itself), "Identical", "≈ Comparable" (amber, with the note in a `Tooltip`).
- [x] `LiveBadge`:
  - a green dot and "Live" while the socket is fresh
  - amber "Reconnecting" or "Stale", with the last update in UTC
  - neutral "Snapshot" before the socket connects

  States come from the existing `SocketStatus`; nothing new is computed.
- [x] Book quality: `BookQualityNote` restyled in place (wide: a faint spread hint; unreliable: an amber `Callout`; tight: nothing). No separate badge: nothing on the page needed one.

*Uses `radix-ui`, which is already installed. No new dependency.*

### 2. Header and stats
- [x] Breadcrumb on `<a href>`s, so Cmd-click opens Discover with the question's filters. The "Uncategorized" crumb becomes a non-link label.
- [x] Title, meta badges (status, payout, venues, times in UTC with local time in the tooltip, volume, deployer), and Watch / Copy link as `Button`s.
- [x] Stat strip on `Stat`, with the copy and gap fixes above.
- [x] Book-quality note under the strip: wide gets a hint, unreliable gets a warning `Callout`, tight shows nothing (as today).

### 3. Venue comparison
- [x] The table on `Table`, with the same columns: venue, match, best ask, avg fill, slippage, fees, all-in, cost now, filled, action. Mono numbers, right-aligned.
- [x] Size presets on `SegmentedControl` and the contracts field on `Input`, with the same values and limits.
- [x] Cheapest row: outline and "Cheapest" badge. The verdict line ("Hyperliquid is cheapest for 500 Yes at 18.20¢ all-in") becomes an info `Callout`.
- [x] The comparable note moves into the `LinkTypeBadge` tooltip, with the first line kept visible under the venue name. That needs your OK at review if it reads worse.
- [x] States: loading rows; a venue that fails shows its error in its row; "Only Hyperliquid quotes this market" when nothing is linked.

### 4. Price chart
- [x] Restyle the hand-built SVG with tokens: line, grid, volume bars, crosshair, readout. No chart library.
- [x] Range buttons on `SegmentedControl`.
- [x] Units per decision 2.
- [x] States: a skeleton shaped like the chart; error with the reason (it already retries on its own); empty ("No price history yet"); and the existing gap note for settled markets.

### 5. Order book
- [x] Bid and ask tables on `Table`: dense 28px rows, mono, depth bars kept (`--depth`).
- [x] Yes/No side switch on `SegmentedControl`. Best bid / best ask / spread on `Stat`.
- [x] `LiveBadge` in the panel header. While reconnecting or stale, the book dims to 80% (the M2 rule) and the badge shows the last update in UTC.
- [x] States: skeleton; snapshot error with the reason; "No resting orders" per side; "Settled markets have no order book" (as today).

### 6. Rules, spec and About
- [x] Resolution rules per decision 3. The loading, error and "no template" messages stay.
- [x] Market spec and question spec as `Collapsible`s with a key/value list (mono values).
- [x] "About this market" as a `Panel`. Times on `TimeValue` (UTC first).

### 7. Page grid and cleanup
- [x] Grid `minmax(0,1fr) 360px` with a sticky rail. The ticket keeps its current look until M4.
- [x] Delete the Event-only legacy CSS left unused: `ev-*`, `breadcrumb*`, `meta-chip*`, `stat*`, `kv*`, `fold*`, `vc-*`, `match--*`, `best-badge`, `verdict`, `price-chart-*`, `book-*`, `depth-cell*`, `live-*`, `order-book*`, `change-badge*`. A rule stays if M4/M5 components still use it (`side-toggle`, `detail-*`, `card*`, `legacy-dark`); M8 removes what's left.

### 8. Verify
- [x] Build, lint and tests pass. Any new pure function (for example the rules-preview line count) gets a unit test.
- [x] Fixture screenshots, new and existing:
  - three-venue comparison (1488)
  - tight, wide, unreliable
  - settled + linked
  - multi-outcome
  - lookalikes
  - unknown market
  - Event page loading
  - chart error
  - book reconnecting (socket stub closes)
  - rules expanded

  All are diffed against the re-shot baseline. Pages other than the Event page should be unchanged.
- [x] Keyboard walkthrough: Tab through header, comparison controls, chart ranges, book side switch and folds; Enter and Space toggle folds; "/" still focuses search.
- [x] Contrast check on every new text/background pair, including the dimmed book.
- [x] Design critique pass on the Event page. Material findings get fixed in this milestone.

### 9. Hand-off
- [x] Report: screenshots, what changed, what was deleted, open questions, and a suggested commit message. I don't commit.

## Out of scope for M3

- The ticket rail (M4), lookalikes and linking tools (M5), Portfolio (M6), and the other pages (M7).
- Trader activity on the Event page. DESIGN.md lists it under the linking tools, but no component renders it there today, so adding it would be new behavior.
- Phone layouts.
- The chart's data, ranges and recording rules, and anything else in `features/` or `api/`.

## Changed from the plan

- **"About this market" sits beside the rules, not in the rail.** The ticket plus About ran about 780px, taller than a laptop window, so a sticky rail would hide About's bottom until the page ended. The rail is now the ticket only.
- **The order book is mirrored, bids | asks, at full width.** The old side-by-side tables spilled out of their half-width panel (visible in the M2d baseline). Prices meet in the middle and depth grows outward as a row fill.
- **The breadcrumb gained the sport or asset** (Discover / Sports / Football / question), using the M2d sub-filters. Each crumb is a link to Discover filtered to it.
- **While venue links load**, the stat strip says "Checking linked venues…" and the "Linked on N venues" badge waits, instead of claiming "Not linked yet".
- **Book reconnecting has no baseline shot.** Playwright can't remove a page-level WebSocket route between shots, so closing the socket for one shot would close it for every shot after it. I checked it with a one-off script instead: amber "Reconnecting (3)", "last update 21:37:21 UTC", book dimmed.
- **`event-lookalikes` shows no lookalikes.** No market has any at this capture (58790 has settled), so the section can't be shot until one appears. Lookalikes are M5's anyway.
- **Below 1024px the rail stacks under the main column.** Phones aren't a target, but without this the main column shrank to 2px in the 390 shots.
