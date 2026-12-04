# Milestone 3 roadmap: Event page (read side)

Status: **decisions approved (all four as recommended); starts after M2b.** Step 0 (fixtures) moves to M2b, which needs the re-capture first. I tick the boxes as each step lands, so this file shows where M3 stands at any point.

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
- [ ] Re-capture with `npm run fixtures:capture`. Re-pick any market that drifted (tight, wide, unreliable, settled-linked) and note it in `capture.mjs`.
- [ ] Remove unreferenced fixture files, then re-shoot the baseline from the current (M2) code so M3's diff shows only M3.

### 1. Primitives (`src/components/ui/`)
- [ ] `Stat`: label, mono value, note, optional extra (a change value). Portfolio and the trader dashboard reuse it later.
- [ ] `Collapsible`: Radix Collapsible, restyled. It replaces the `<details>` folds and keeps them keyboard-operable.
- [ ] `LinkTypeBadge`: "Source" (Hyperliquid itself), "Identical", "≈ Comparable" (amber, with the note in a `Tooltip`).
- [ ] `LiveBadge`:
  - a green dot and "Live" while the socket is fresh
  - amber "Reconnecting" or "Stale", with the last update in UTC
  - neutral "Snapshot" before the socket connects

  States come from the existing `SocketStatus`; nothing new is computed.
- [ ] `BookQuality` badge: tight / wide / unreliable, plus the existing hint text from `BookQualityNote`.

*Uses `radix-ui`, which is already installed. No new dependency.*

### 2. Header and stats
- [ ] Breadcrumb on `<a href>`s, so Cmd-click opens Discover with the question's filters. The "Uncategorized" crumb becomes a non-link label.
- [ ] Title, meta badges (status, payout, venues, times in UTC with local time in the tooltip, volume, deployer), and Watch / Copy link as `Button`s.
- [ ] Stat strip on `Stat`, with the copy and gap fixes above.
- [ ] Book-quality note under the strip: wide gets a hint, unreliable gets a warning `Callout`, tight shows nothing (as today).

### 3. Venue comparison
- [ ] The table on `Table`, with the same columns: venue, match, best ask, avg fill, slippage, fees, all-in, cost now, filled, action. Mono numbers, right-aligned.
- [ ] Size presets on `SegmentedControl` and the contracts field on `Input`, with the same values and limits.
- [ ] Cheapest row: outline and "Cheapest" badge. The verdict line ("Hyperliquid is cheapest for 500 Yes at 18.20¢ all-in") becomes an info `Callout`.
- [ ] The comparable note moves into the `LinkTypeBadge` tooltip, with the first line kept visible under the venue name. That needs your OK at review if it reads worse.
- [ ] States: loading rows; a venue that fails shows its error in its row; "Only Hyperliquid quotes this market" when nothing is linked.

### 4. Price chart
- [ ] Restyle the hand-built SVG with tokens: line, grid, volume bars, crosshair, readout. No chart library.
- [ ] Range buttons on `SegmentedControl`.
- [ ] Units per decision 2.
- [ ] States: a skeleton shaped like the chart; error with the reason (it already retries on its own); empty ("No price history yet"); and the existing gap note for settled markets.

### 5. Order book
- [ ] Bid and ask tables on `Table`: dense 28px rows, mono, depth bars kept (`--depth`).
- [ ] Yes/No side switch on `SegmentedControl`. Best bid / best ask / spread on `Stat`.
- [ ] `LiveBadge` in the panel header. While reconnecting or stale, the book dims to 80% (the M2 rule) and the badge shows the last update in UTC.
- [ ] States: skeleton; snapshot error with the reason; "No resting orders" per side; "Settled markets have no order book" (as today).

### 6. Rules, spec and About
- [ ] Resolution rules per decision 3. The loading, error and "no template" messages stay.
- [ ] Market spec and question spec as `Collapsible`s with a key/value list (mono values).
- [ ] "About this market" as a `Panel`. Times on `TimeValue` (UTC first).

### 7. Page grid and cleanup
- [ ] Grid `minmax(0,1fr) 360px` with a sticky rail. The ticket keeps its current look until M4.
- [ ] Delete the Event-only legacy CSS left unused: `ev-*`, `breadcrumb*`, `meta-chip*`, `stat*`, `kv*`, `fold*`, `vc-*`, `match--*`, `best-badge`, `verdict`, `price-chart-*`, `book-*`, `depth-cell*`, `live-*`, `order-book*`, `change-badge*`. A rule stays if M4/M5 components still use it (`side-toggle`, `detail-*`, `card*`, `legacy-dark`); M8 removes what's left.

### 8. Verify
- [ ] Build, lint and tests pass. Any new pure function (for example the rules-preview line count) gets a unit test.
- [ ] Fixture screenshots, new and existing:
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
- [ ] Keyboard walkthrough: Tab through header, comparison controls, chart ranges, book side switch and folds; Enter and Space toggle folds; "/" still focuses search.
- [ ] Contrast check on every new text/background pair, including the dimmed book.
- [ ] Design critique pass on the Event page. Material findings get fixed in this milestone.

### 9. Hand-off
- [ ] Report: screenshots, what changed, what was deleted, open questions, and a suggested commit message. I don't commit.

## Out of scope for M3

- The ticket rail (M4), lookalikes and linking tools (M5), Portfolio (M6), and the other pages (M7).
- Trader activity on the Event page. DESIGN.md lists it under the linking tools, but no component renders it there today, so adding it would be new behavior.
- Phone layouts.
- The chart's data, ranges and recording rules, and anything else in `features/` or `api/`.
