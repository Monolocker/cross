# Milestone 2c roadmap: Discover buckets and a clickable featured panel

Status: **done, waiting on your review.** All four decisions approved as recommended. M3 starts after your review.

## Goal

Three changes you asked for after M2b:

1. Markets in the featured panel are not listed again below it.
2. The featured panel opens the market's Event page from anywhere you click on it.
3. Below the panel, markets are grouped into category buckets (Sports, Crypto, Econ, Tradfi), as on Hyperliquid's outcomes page. Each bucket's title opens that category.

**Behavior stays the same.** Filtering, sorting, grouping, polling and the Event page don't change, and every URL that works today keeps working. The category page is the URL Discover already has (`?category=sports`), so nothing new is routed.

## Decisions I need from you

1. **What leaves the list.**
   - **(a)** All 5 featured markets leave the list. The list stays put while you page.
   - **(b)** Only the market on screen leaves the list, so the list changes every time you page.

   *Recommendation: (a).* A list that reshuffles under the pager is disorienting. The 5 are still reachable through the pager, the search box and their category page. On a category page, the featured 5 come from that category and leave its table the same way.

2. **What the buckets are made of.**
   - **(a)** Cards, as in your screenshot. On **All**, each bucket shows its **6 busiest markets by 24h volume**: 2 rows of 3 cards, in the order of the current Sort. The header reads "Sports 156 ›" and opens `?category=sports`. That category page keeps the full M2 table: sortable, with arrow keys, the 7d column and the featured panel from that category.
   - **(b)** The same buckets as sections of the dense M2 table (a heading row per category, 6 rows each, then "See all 156 ›").

   In both, buckets follow the Deployer and Closes filters, and an empty bucket is hidden. The Price gaps and Watchlist tabs keep the table.

   *Recommendation: (a).* It's what you pointed at, and the full table is still one click away on each category page.

3. **What a card shows.** These are Hyperliquid's cards translated to our rules:
   - **Games and multi-outcome questions** (DEN v MIA, FOMC):
     - one row per outcome with its name, a thin price bar (length = price, colored with the chart series color), "Pays 1.09×" and the Yes ask in ¢ ("91.8¢", never "92%" or "Chance")
     - up to 3 outcomes, then "All N outcomes"
   - **Yes/No markets** (xyz:GOLD above 3,734): the Yes ask in ¢, the 24h change, and the 7d sparkline from M2b.
   - **Footer:** vol 24h · Deployer · closes (UTC).
   - **Clicks:** the whole card opens the Event page of its top outcome, and an outcome row opens that outcome. The price chips are not trade buttons: trading is M4.
   - **Watch star:** a star toggles Watch, as on the Event page. It's App's existing watchlist toggle, passed down as a prop, with no new behavior.
   - **Icons:** no market logos (there's no logo source).

   *Recommendation: as listed, including the star.* Say no to the star and I'll leave it out.

4. **Clicking the featured panel.**
   - A click anywhere on the panel opens the top outcome's Event page. That includes the chart: hovering still reads prices, and a click opens the market.
   - An outcome row opens its own outcome.
   - The pager and the range switch never open the market.
   - For the keyboard, the title stays the panel's single link (a whole panel as one link would read as one huge link to screen readers), and the outcome rows stay buttons.

   *Recommendation: yes, as described.*

## The page, top to bottom (decision 2a)

```
Discover · tabs · filter bar                                   (as M2)
┌ Featured (‹ 1 / 5 ›, whole panel clickable) ┐  ┌ rail (as M2) ┐
└─────────────────────────────────────────────┘  │              │
Sports 156 ›                                      │              │
┌ card ┐ ┌ card ┐ ┌ card ┐                         │              │
┌ card ┐ ┌ card ┐ ┌ card ┐                         └──────────────┘
Crypto 103 ›
…  Econ 4 ›  …  Tradfi 58 ›
```

On `?category=sports`: the featured panel (top 5 sports markets), then the M2 table without those 5.

## Steps

### 1. Exclusion
- [x] A pure helper next to the panel: entries minus the featured candidates, matched by entry key and question. Unit-tested.
- [x] Footer count: "Showing N outcomes (5 featured above)".

### 2. Featured panel clicks
- [x] Panel-level click handler. Pager, range and chart keys stop propagation; the cursor and hover state show the panel is clickable.

### 3. Buckets
- [x] `bucketEntries(entries)` (pure, tested): groups by category in the fixed order Sports, Crypto, Econ, Tradfi, then "Other" if any are uncategorized. It keeps the current sort and takes 6 per bucket.
- [x] `MarketCard` (`src/components/discover/`), as in decision 3: the card is a `Panel`, its rows reuse `featuredOutcomes` and `payoutMultiple`, and its trend reuses `Sparkline`.
- [x] Bucket header: an `<a href="?category=…">` (so Cmd-click opens a tab) with the count. A plain click goes through `onFiltersChange`, the same as the category chip.
- [x] States:
  - loading: card skeletons in bucket shape
  - empty: the M2 empty state with Clear filters
  - error: the M2 error state
  - stale: buckets dim to 80% with the stale callout

### 4. Docs
- [x] DESIGN.md: Discover layout, bucket and card notes.
- [x] REDESIGN_AUDIT.md and this file ticked.

### 5. Verify
- [x] Build, lint and tests pass.
- [x] Screenshots: Discover All (buckets), a category page (table minus featured), filtered buckets, bucket loading, empty, error and stale, all diffed against the M2b shots.
- [x] Keyboard: Tab reaches the featured title, pager, range, then each bucket header and card in order; Enter opens. The table's arrow keys still work on category pages.
- [x] Contrast check on cards and price bars; design critique pass.

### 6. Hand-off
- [x] Report with screenshots and a suggested commit message (one message can cover M2b and M2c if you haven't committed M2b yet). I don't commit.

## Added after review (still M2c)
- [x] Price gaps drops the featured panel; its table shows every gap again.
- [x] Card sparklines (Yes/No cards only) are green when the 7-day line ends higher than it started, red when lower, with a fading fill under the line. Table sparklines stay grey.
- [x] Table sparklines (the 7d column on category pages, Price gaps and Watchlist) get the same green/red treatment. A dash still means no 7d trend yet.

## Out of scope
- Trade buttons on cards (M4), team colors (M4), market logos, "Upcoming" and "Highest OI" rows, phone layouts.
