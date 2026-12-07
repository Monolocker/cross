# Milestone 3d roadmap: the P1s left after the M3c re-critique

Status: **done 2026-12-07 (approved with all four recommendations: 1a, 2a, 3a, 4a).** M4 (the trade ticket) starts after M3d is committed.

## Goal

Fix the six P1 findings outside the ticket from the M3c re-critique (Discover 24/40, Event page 25/40). They're all about trust: the age of a price, the flags on it, and which number is the one you'd pay. Saved critiques, with every finding:

- `.impeccable/critique/2026-12-07T15-14-49Z__frontend-src-components-discover-discoverpage-tsx.md` (D-…)
- `.impeccable/critique/2026-12-07T15-14-49Z__frontend-src-components-event-eventpage-tsx.md` (E-…)

In scope: D-F1, D-F2, D-F3, E-F3, E-F4, E-F7, plus E-F30 ("No bids to price it" while the book has bids), which has the same cause as E-F7. The ticket P1s (E-F1, E-F2, E-F5, E-F6) and their P2s stay in M4. P2 and P3 findings stay in the saved critiques.

Everything here is presentational. Nothing changes in `src/features/`, `src/api/`, `src/hooks/`, `src/types/` or `src/utils/`; new derived values go in small pure functions next to the components.

## What I found (checked in the code)

- **Every market in the list carries `book.checkedAt`,** the time its Hyperliquid book was last checked. Discover's asks come from those checks, so their age is known for each market. Today the page shows only the time the list was fetched ("Updated", with a green dot).
- **MarketCard's flags row** (Gap, Lookalike, Wide spread) is built inline from the entry's members. The featured panel has the same entry, so the row can become a small shared component.
- **The Watch star** on a card toggles `lead.marketId`, the outcome with the highest price. For a match, that's one team or the Draw, and it changes when the favourite does.
- **The Event page's book-quality note** (`BookQualityNote`) and the stat strip's notes read the list snapshot's `book`. The order book below streams live from the socket, so on a thin book the two can disagree (snapshot 0.41¢ bid, live 19.537¢). The note has no time. When there is no ask, the "Asks as of …" line that would date it is hidden.
- **"No bids to price it"** under Best No is the snapshot's reading, so it can be wrong while the live book has bids.
- **Four Yes numbers** for one outcome:
  - the strip's best ask (cross-venue, 2 decimals)
  - "Implied probability" (the Hyperliquid mid)
  - the outcome table's percentage (mid) and its Yes button (ask)
  - the Compare menu's price (mid)
  
  The ticket's mid is M4.
- **Slippage** is in every Compare venues row (`cost.slippage`) in `fg-3`. The verdict never mentions it.

## Decisions I need from you

1. **Discover ask age (D-F1).** Discover shows asks from many book checks, each with its own time.
   - **(a)** One line in the filter bar, beside Sort: "Asks as of 21:35:10 UTC (3:35:10 PM) at the oldest", amber with "over 10 min old", the same rule as the Event strip. Each ask's tooltip gives its own check time. "Updated" becomes "List updated" and its dot goes neutral (D-F5).
   - **(b)** Only per-ask times, in each ask's tooltip, and no page-level line.

   *Recommendation: (a).* One visible number answers "can I trust these?" at a glance, and the tooltip has the detail.

2. **The Watch star on a card (D-F3).**
   - **(a)** The star is filled when any outcome on the card is watched. Clicking a filled star stops watching those outcomes; clicking an empty one watches the lead, as now. Its label names what it watches ("Watch FC Shakhtar Donetsk"), and the name shows in the tooltip.
   - **(b)** The star watches every outcome of the question. A match is one watchlist entry, but the Watchlist tab's count goes up by 3.

   *Recommendation: (a).* It fixes the star emptying when the favourite changes, without changing what the watchlist count means.

3. **The undated book-quality note (E-F7, E-F30).**
   - **(a)** Say the note is a snapshot and when it was taken: "Very wide book (0.41¢ bid / 36.50¢ ask) at 21:35:10 UTC (3:35:10 PM). The live book below can differ." Amber past 10 minutes. "No bids to price it" becomes "No reliable price in the last check".
   - **(b)** Recompute the quality from the live socket book once it's streaming. This means lifting the live book out of `OrderBookPanel` to the page, so the strip and note follow the socket. That's a larger change, and the strip would then mix live Hyperliquid numbers with snapshot Polymarket and Kalshi asks (the same reason M3c decision 1 chose the snapshot).

   *Recommendation: (a).* It stays consistent with the strip's "as of" line.

4. **When slippage is called out (E-F4).**
   - **(a)** Amber when slippage is at least 1¢ or at least 10% of the best ask. When the cheapest row's slippage is amber, the verdict adds a clause: "…, but filling 500 walks the book from 7.69¢ to a 9.66¢ average."
   - **(b)** Amber only above 10% of the best ask, with no change to the verdict.

   *Recommendation: (a).* The critique's suggestion ("the size that keeps slippage under 1¢") would need extra estimate requests per size, which is a data change, so it's not in M3d.

## Work

### 1. Discover says how old its asks are (D-F1, D-F5)
- A pure `askAge(markets)` next to DiscoverPage gives the oldest `book.checkedAt` among the shown markets.
- The line from decision 1 goes in the filter bar.
- "Updated" becomes "List updated", with a neutral dot.
- Each `AskValue` takes an optional check time for its tooltip.

### 2. The featured panel shows the card's flags (D-F2)
- The card's flags row moves into `market/MarketFlags.tsx`, used by MarketCard and by the featured panel's header.

### 3. The Watch star means what it shows (D-F3)
- A pure `watchState(entry, watchedIds)` next to MarketCard returns which members are watched.
- The star and its label follow decision 2.
- The watchlist hook is used as it is (`toggle`/`has`).

### 4. One kind of number per label on the Event page (E-F3)
- "Implied probability" gets a note naming its source: "Hyperliquid mid".
- The outcome table header reads "Implied prob. (mid)".
- The Compare menu shows each outcome's Yes ask with `formatAsk`, matching the Yes buttons.

### 5. Slippage is visible when it matters (E-F4)
- A pure `isHighSlippage(cost)` next to VenueComparison, using the thresholds from decision 4.
- When it's true, the slippage cell is amber (`warn-text`) and the verdict adds the clause.

### 6. The book-quality note says it's a snapshot (E-F7, E-F30)
- The note and Best No's text follow decision 3, with the time shown UTC first, then local.

## Checks

- `npm run build`, `npm run lint`, `npm test` and `npm run focus:check`, plus unit tests for `askAge`, `watchState` and `isHighSlippage`.
- **Fixture screenshots:** baselines updated. New shots for a featured market with a wide book, a card with a watched non-lead outcome, and a high-slippage comparison.
- **Impeccable:** read craft-floor before editing. Afterwards, run `impeccable critique` on both pages, using its "Since last run" list against the IDs above.

## Not in M3d

- The ticket (M4).
- Discover's composition (D-F6, the comparison buried under a one-venue hero).
- The ticker's motion under reduced motion (the owner kept it moving).
- The audit's P2s (search combobox state, chart readout for screen readers, selected-state contrast, Compare venues at 1024px, lazy-loaded pages).

## What changed from the plan

- **Decision 1a:** the "Asks as of … at the oldest" line replaced the Updated stamp instead of sitting beside it. The list's fetch time went into the line's tooltip ("List updated …"), and shows inline only when no ask has a time. The dot shows only when the list is stale (amber). The footers' vague clause ("Hyperliquid asks come from a book check minutes old") is gone, since the line now says it with a time.
- **Names:** `askAge` became `askTime` and `oldestAskTime` (`market/askTime.ts`), because the card, table and featured tooltips need each ask's own time as well. `watchState` became `cardWatch` (`discover/watchState.ts`).
- **Watch star:** stopping watching several outcomes at once uses the hook's `remove(ids)` through a new `onUnwatch` prop on the card, not one `toggle` per outcome (two toggles in the same render would read the same list and lose one).
- **Shots:** the high-slippage comparison needed no new shot; `event-wide` already has it (1.97¢ at 500).
