# Milestone 4 roadmap: the trade tickets

Status: **built 2026-12-07** (approved with 1b, 2b, 3b and 4a; the owner set the testnet values for 1b at 900 USDC and ±5¢). The owner chose "M4 ticket only" after the M3d re-critique: the five P1s outside the ticket (Discover D-F1; Event E-F1, E-F2, E-F3's remaining layout, E-F5) stay in the saved critiques. Outbound venue links (E-F4) wait for M5.

## Goal

Rebuild both tickets on the design system and make them as trustworthy as the rest of the Event page: the price a ticket shows is an ask, a bad book is called bad, the action that works is the main one, and the safeguards are in view. Saved critiques, with every finding:

- `.impeccable/critique/2026-12-07T16-11-54Z__frontend-src-components-event-eventpage-tsx.md` (E-…)

The two tickets:

- **Event page ticket** (`event/TradePanel.tsx`, the sticky rail): an estimate of what N contracts cost on Hyperliquid, with a hand-off to the testnet ticket. Mainnet order placement is not built.
- **Testnet ticket** (`OrderTicket.tsx`, a fold on Portfolio): searches testnet outcomes, builds a limit or market order, reviews it, signs it with the trading key and sends it to testnet.

Both are still legacy CSS (`card`, `outcome*`, `trade-*`, `order-ticket-*`, `stacked-field`, `button--*`). Everything here is presentational. Nothing changes in `src/features/`, `src/api/`, `src/hooks/`, `src/types/` or `src/utils/`, unless you choose 1b below.

## What I found (checked in the code)

- **Two of the four safeguards don't exist in code.** PRODUCT.md, DESIGN.md and CLAUDE.md list four: max order value, a price band around best bid/ask, agent-key expiry and the network indicator. `features/trading/ticket.ts` enforces only:
  - Hyperliquid's 1 USDC minimum;
  - the USDC balance on buys, and contracts held on sells;
  - a slippage band on market orders (suggested ±0.05; the user can type more, with a note).

  There is no maximum order value, and a limit order can be priced anywhere from 0.00001 to 0.99999. Key expiry is enforced: an expired key is dropped (`agentStore.ts`). The network shows in the header badge and the ticket heading.
- **The Event ticket can't place orders,** and it can't hand the page's market to the testnet ticket: testnet outcomes are a different set from the mainnet markets the page shows. "Open the testnet ticket" goes to Portfolio with nothing prefilled.
- **The Event ticket's numbers:**
  - the side buttons show the mid (`formatPrice(side.price)`): "Yes 17.9¢" next to a 17.93¢ ask everywhere else (E-F6);
  - on an unreliable book they show a bright green "Yes 19.3¢" while the strip shows dashes and a fill averages 98.63¢ (E-F6, E-F7);
  - "Break-even" is a percentage (18.0%) while Compare venues now says 17.95¢ (E-F13).
- **The Event ticket's actions:**
  - its largest element is the disabled "Mainnet orders not enabled yet"; the working path is the secondary button below it (E-F10);
  - "Sell" is a plain span styled as a tab (E-F48).
- **The Event ticket's legacy styling:** "Pays if Yes wins" is green (green means up or buy), the "cheaper elsewhere" note is a Signal Blue callout nested in the card (E-F56), "soon" is 10px (E-F54), and the helper line is 11px (E-F55).
- **Team colors:** DESIGN.md says sports outcome buttons use each team's color. No team color data exists anywhere, in the frontend or the backend (E-F43).
- **Fixture mode has no wallet,** so the testnet ticket (rendered only when a wallet is connected) has never been screenshotted. Fixture mode already serves the testnet `/info` calls and refuses `/exchange`.

## Decisions I need from you

1. **The two missing safeguards.**
   - **(a)** M4 shows, in words, the safeguards that exist: network, the 1 USDC minimum, the available balance, the market-order slippage band and the key's time left. PRODUCT.md and DESIGN.md are corrected to say that max order value and a limit price band are not enforced yet. Enforcing them becomes its own task, with values you set.
   - **(b)** M4 also adds them to `checkTicket` in `features/trading/ticket.ts`, with tests. This is a logic change outside the presentational layer, and I'd need two values: a maximum order value (e.g. 1,000 USDC) and a band around best bid/ask for limit orders (e.g. ±5¢).

   *Recommendation: (b), if you have the values.* A ticket that signs real orders shouldn't wait on a redesign milestone for its own rules. If you'd rather keep M4 purely visual, (a) is honest about what's enforced today.

2. **What the Event ticket is, while mainnet orders aren't built.**
   - **(a)** It's the cost panel it already is, made honest:
     - side buttons show the ask (`formatAsk`), or "—" with a warning on an unreliable book;
     - the comparison's unreliable-book and high-slippage warnings are carried in above the estimate;
     - its book time sits under the estimate;
     - Break-even is in ¢, as in Compare;
     - "Trade on Testnet" is the primary button; the mainnet notice becomes a muted line;
     - a read-only safeguards list sits under the estimate;
     - "Sell" is a disabled tab marked "soon";
     - on a settled market the side buttons go.
   - **(b)** The same, but the panel is smaller: no venue tabs (Polymarket and Kalshi "soon" move to Compare venues' action cells, which already say "In-app soon").

   *Recommendation: (b).* Three tabs where two are disabled spend the rail's top on what you can't do.

3. **Team colors (E-F43).**
   - **(a)** A static map of team colors, with the text color that passes AA on each, in `market/teamColors.ts`, for the leagues in the data (NFL, NBA, Premier League). It's used on the outcome buttons of two-team match markets only; futures ("NBA winner") keep green and red.
   - **(b)** Drop the rule from DESIGN.md and keep green and red everywhere.

   *Recommendation: (b) for now.* About 80 hand-kept colors is real upkeep. Matching teams to side labels ("NE", "Buffalo Bills") is guesswork without backend data, and a wrong color on a buy button is worse than green.

4. **Where the testnet ticket lives.**
   - **(a)** It stays in Portfolio's fold, rebuilt on `Input`, `SegmentedControl`, `Button` and `Callout`, with a safeguards block above "Review order". The review step shows the exact order in words (side, price, size, worst cost, time in force).
   - **(b)** It moves into a side sheet that opens from the Event page's "Trade on Testnet" (shadcn `Sheet` on the installed `radix-ui`, no new dependency). It still searches testnet outcomes, since they can't be matched to the page's market.

   *Recommendation: (a).* A sheet on the Event page would suggest you're trading the market on screen, and you aren't.

## Work

### 1. Event ticket on the design system (E-F6, E-F7, E-F10, E-F13, E-F48, E-F54–F56)
- `TradePanel` rebuilt on `Panel`, `Button`, `Input`, `SegmentedControl` and `Callout`, following decision 2.
- Side buttons show asks via `formatAsk`, with an "as of" tooltip.
- Warnings come from what the page already has (`isPriceUnreliable`, `isHighSlippage`, the row's `bookTime`).
- No green on "Pays", no nested callout, no 10px or 11px text.
- The ticket's legacy CSS is deleted.

### 2. Safeguards in view (E-F11, decision 1)
- A pure `ticketSafeguards(network, agent, funds)` next to the tickets returns the lines to show. Example: "Testnet · minimum 1 USDC · market orders fill at most 0.05 past the best price · trading key expires 14:02 UTC (8:02 AM), in 6h".
- The line shows in both tickets.
- With 1b, it also shows the maximum and the band.

### 3. Testnet ticket on the design system (decision 4)
- `OrderTicket` on `Input`, `SegmentedControl` (side, buy/sell, limit/market), `Button` and `Callout`.
- Errors and notes as lists in callouts; results in words.
- The safeguards block from step 2.
- Its legacy `order-ticket-*` and `trading-key-*` CSS is deleted where nothing else uses it.

### 4. Reaching the ticket (E-F28)
- A "Skip to ticket" link after the skip link on Event pages. The ticket's DOM order stays (moving it would change the reading order of the whole page).
- The Compare row's "Ticket" action moves focus into the ticket.
- On an unreliable row it becomes a secondary button (E-F9).

### 5. Team colors (decision 3)
- (b): DESIGN.md's rule is removed.
- (a): the map and button styling.

## Checks

- `npm run build`, `npm run lint`, `npm test` and `npm run focus:check`, plus unit tests for `ticketSafeguards` (and for `checkTicket`'s new rules with 1b).
- **Fixture flake:** `discover-watched-non-lead@1440` reloads the page to seed the watchlist and sometimes lands every line of text a sub-pixel off (a whole-page diff with no content change). Seed the watchlist before the first load instead (an init script removed after the shot).
- **Fixture mode:** a read-only wallet stub answers `eth_accounts` with a fixture address and refuses every signing request. With it, Portfolio's testnet ticket can be screenshotted. Test code only.
- **Fixture screenshots:**
  - baselines updated;
  - new shots: the Event ticket on an unreliable book, on a wide book with high slippage, on a settled market, and with focus inside it;
  - the testnet ticket empty, with a limit order reviewed, and with errors (below the minimum; with 1b, above the maximum and outside the band).
- `focus:check` gains the Portfolio ticket.
- **Impeccable:** read craft-floor before editing. Afterwards run `impeccable critique` on the Event page and `impeccable audit` on both tickets.

## Not in M4

- The five non-ticket P1s from the M3d re-critique (D-F1, E-F1, E-F2, E-F3's table order, E-F5).
- Outbound venue links (E-F4, M5).
- Mainnet order placement (not built; it needs its own milestone).
- ClosePanel as a dialog (M6) and TradingKeyPanel's restyle (M7). The key's expiry shows in the tickets from step 2.
- Keyboard shortcuts for side and size (E-F50).
