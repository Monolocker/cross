# Milestone 6 roadmap: Portfolio

Status: **approved 2026-12-10: 1a, 2a, 3a, 4a, 5a, 6a.** The Event page critique and audit run first (decision 6); then M6 is built.

## Goal

Move Portfolio (`?view=portfolio`) onto the design system: header, stats, tabs, filters, the four tables, the Sell / Close All confirmation and the empty and error states. It is the page where Cross signs orders (testnet only, with your trading key in this tab), so every change keeps what is signed, and every safeguard, exactly as it is.

Everything here is presentational. Nothing changes in `src/features/`, `src/api/`, `src/hooks/`, `src/types/` or `src/utils/`. New display formats go in small pure functions next to the components, with tests.

## What I found (checked in the code)

- **Still legacy CSS.** `AccountPage`, `PositionsTable`, `OpenOrdersTable`, `HistoryTables` and `ClosePanel` use about 40 old classes (`page-head`, `card`, `stats`, `tab*`, `select-field`, `account-*`, `history-*`, `close-panel-*`, `wallet-*`), and the tables sit in a `.legacy-dark` wrapper. Only the testnet ticket fold was moved in M4.
- **Tabs are hand-rolled.** `role="tab"` buttons without `aria-controls`, a tab panel, or arrow keys. The tab isn't in the URL, so a refresh always lands on Positions.
- **Filters are native `<select>`s** ("Side", "Market"), unlike Discover's `Select` and removable `FilterChip`s.
- **Numbers break the Cents Rule and the type rules.**
  - Prices show three decimals ("41.000¢"; `cents()` in `features/trading/account.ts`).
  - Dollar amounts show five ("$1.50000"; `dollars()`).
  - Headings copy Hyperliquid's layout: "Entry Price → Mark Price", "PNL (ROE %)", "Position Value ↓", with entry and mark in one cell.
  - Numbers aren't set in JetBrains Mono with tabular figures everywhere.
- **Times are local only.** History and open-order times use `toLocaleString()`, and the close confirmation says "Prices as of" a local `toLocaleTimeString()`. The rule is UTC first, local second.
- **Sell / Close All opens inline,** below the table, inside the card. The panel holds:
  - the slippage input;
  - the exact orders it will sign;
  - Refresh prices, Confirm and Cancel.

  It isn't a dialog: no focus trap, focus doesn't move into it, and Esc doesn't close it. On a long table it opens out of view.
- **Cancel on an open order is one click.** It sends at once, and its result appears as one line above the table.
- **No-wallet state** is a card that says "Connect a wallet" but has no button. The wallet control is only in the header.
- **"Close All" is a link styled into a header cell.** The per-row Sell button has its disabled reason only in `title`.
- **Fixture mode can't show the page with data.** The read-only fixture wallet (M4) holds 1,500 test USDC and nothing else, so every tab is empty. The only Portfolio shots are "Connect a wallet" and the ticket.

## Decisions (approved: all (a))

1. **Data for the Portfolio screenshots.**
   - **(a)** Made-up testnet activity for the fixture wallet, written into `install.mjs` the way M4 made up its balance and book. It would cover two positions (one up, one down, one with contracts on hold), one open order, a few fills and order-history rows. The manifest and the shot names say it's made up, and it's testnet only.
   - **(b)** Capture your own testnet wallet's activity. This would put your address and trades in the repo.
   - **(c)** Empty states only.

   *Recommendation: (a).* Without data, none of the tables, the stats or the confirmation can be checked.

2. **Where Sell / Close All confirms.**
   - **(a)** A centered `Dialog` (Radix, already installed, as used by `alert-dialog` and `sheet`).
     - It lists each order in words, with the price floor in ¢, the book time UTC first, slippage and Refresh.
     - The primary button is "Sell N on Testnet", in sell red.
     - Focus starts on Cancel and returns to the button that opened it.
     - Esc closes it, except while sending.
   - **(b)** A right-hand `Sheet` like the linking tools.
   - **(c)** Keep it inline and restyle it.

   *Recommendation: (a).* It's a signed action on a short list, which is what a dialog is for, and the audit plan already says so.

3. **Cancel on an open order.**
   - **(a)** Keep one click: canceling only removes a resting order. The row shows "Canceling…" and then its own result, not a line above the table.
   - **(b)** Confirm each cancel in a small dialog.

   *Recommendation: (a).* Hyperliquid cancels in one click too, and a second step on every cancel makes stale orders likelier to stay.

4. **Positions columns.**
   - **(a)** Cross's own columns: Outcome (with side and contracts under it), Avg entry, Mark, Cost, Value, PnL, Sell.
     - Prices in ¢ with two decimals, dollars with two.
     - Sentence-case headings, mono tabular numbers, PnL in up/down colors with its sign.
     - Value stays the one sort (`aria-sort`).
     - "Close all" becomes a secondary button above the table, with the count.
   - **(b)** Keep Hyperliquid's layout and only restyle it.

   *Recommendation: (a).* It applies the Cents Rule and gives each number its own column. The 3- and 5-decimal values stay available in each cell's tooltip, so nothing is lost.

5. **The tab in the URL.**
   - **(a)** `?view=portfolio&tab=orders|trades|history`, via the shell's `location.ts` (Positions has no parameter, so today's URL keeps working). The filters stay page state.
   - **(b)** No change.

   *Recommendation: (a).* A refresh or Back lands on the same tab.

6. **The Event page critique and audit,** still unticked in the M5 extension.
   - **(a)** Run it before building M6: the P1s are fixed first, the rest parked, as after M4 and M5.
   - **(b)** Skip it and start M6.

   *Recommendation: (a).* The Event page changed a lot in the extension (the Venues rows, auto links, venue-only participants and now the season-winner links) and hasn't been reviewed since.

## Steps (after your answers)

- [x] Fixture data (decision 1) and baseline shots of the current page, so every change shows up in `screenshots:diff`.
- [x] Page header on `PageHeader` with the network badge. Stats on `Stat`: Positions value, Unrealized PnL "at mark, before fees", Open positions, Open orders; "+ N unpriced" as a note.
- [x] Missing trading key as a warn `Callout` with "Approve one in Settings". No wallet: an `EmptyState` with a "Connect wallet" button that opens the header's wallet menu.
- [x] Tabs on `ui/tabs` (arrow keys, tab panels, counts), in the URL (decision 5). Filters on `Select` plus removable `FilterChip`s and "Clear filters".
- [x] Positions on `Table` (decision 4). Number formats come from pure functions next to the table, with tests.
- [x] Open orders on `Table`: Placed time UTC first, then local; per-row Cancel state and result (decision 3).
- [x] Trade and order history on `Table`: times UTC first, then local; buy/sell and status as `Badge`s; Closed PnL in up/down colors. The footer says history is Hyperliquid's latest 2,000 entries.
- [x] Sell / Close All in a `Dialog` (decision 2). The orders signed, the slippage rule and the safeguards are unchanged; only the presentation moves.
- [x] Loading as `Skeleton` rows; errors as an error `Callout` with Retry.
- [x] Delete the legacy Portfolio CSS (`account-*`, `history-*`, `close-panel-*`, `stats`, `tab*`, `select-field`) once nothing uses it.
- [x] DESIGN.md Portfolio section, REDESIGN_AUDIT.md row.

Checks:

- [x] Fixture shots at 1440 and 390: every tab with data, filtered, empty, loading, error, no key, the Sell dialog, Close all, a cancel result. Signed actions stay refused in fixture mode.
- [x] `focus:check` covers the tabs, filters, Sell dialog (open, Esc, focus return) and Cancel.
- [x] Build, lint, frontend and backend tests.
- [x] Critique of Portfolio (and an audit of the dialog's keyboard and screen-reader behaviour).

## Safety

- What Confirm signs stays the same: an IOC limit sell of the available contracts at best bid minus slippage, from books fetched when the dialog opens and held until Refresh. The same goes for `checkTicket`, the max order value, the price band, agent-key expiry and the testnet/mainnet indicator.
- The agent key stays in sessionStorage. Fixture mode refuses every `/exchange` call.

## Out of scope

- Mainnet trading, and Sell on the Event ticket (still "soon").
- Leaderboard, Trader, Deployers, Settings (M7).
- The parked findings in `OPEN_FINDINGS.md`.
