# Milestone 3c roadmap: fixes from the Discover and Event page critique

Status: **approved 2026-12-07 with all three recommendations (1a, 2a, 3a); built 2026-12-07, all five work items done; build, lint, tests, focus check and screenshots pass; the re-critique and audit follow.** One change from the plan: the ticker became a single roving tab stop (←/→ between items) rather than only hiding the duplicate copy, since the 18 real items were the actual cost (the critique's "24 duplicate stops" were already untabbable).

**After the re-critique (2026-12-07):** Discover 24 → 24, Event 23 → 25, audit 13/20. The re-critique found the ticker's one tab stop could land on an item scrolled off-screen; keyboard focus now stops the strip at its start, and `focus:check` fails any focus that is less than half in view. The owner kept the ticker moving under reduced motion (WCAG 2.2.2 noted, owner's call). Also at the owner's request: questions' fallback outcomes are out of Discover, search and the Outcomes panel. The six remaining non-ticket P1s go to a short M3d before M4. M4 (trading) starts after M3c is committed.

## Goal

Fix the P0 and P1 findings from the impeccable critique of 2026-12-07 (Discover 24/40, Event page 23/40), so that M4's ticket builds on a page whose prices state where they come from and how old they are. Saved critiques, with every finding:

- `.impeccable/critique/2026-12-07T14-02-09Z__frontend-src-components-discover-discoverpage-tsx.md` (D-…)
- `.impeccable/critique/2026-12-07T14-02-09Z__frontend-src-components-event-eventpage-tsx.md` (E-…)

In scope: 1 P0 and 13 P1 findings. The two P1 findings in the trade ticket (E-F5 unreliable book, E-F6 hidden safeguards) go to M4 with the rest of the ticket findings (see the end of this file). P2 and P3 findings stay in the saved critiques for later.

Everything here is presentational. Nothing changes in `src/features/`, `src/api/`, `src/hooks/`, `src/types/` or `src/utils/`; the data needed already reaches the components.

## What I found (checked in the code)

- **Focus rings.** In Tailwind v4, `outline-none` sets `outline-style: none`, and `focus-visible:outline-2` sets only the width, so a keyboard-focused control computes `outline-style: none`. Checked live on the Discover tabs. The pattern is in about 25 places, mostly the shared `ui/` components (button, tabs, select, segmented control).
- **Venue data for Discover cards is already there.** `MarketCard` receives `elsewhereByMarket`, the same data the table uses for its venue chips and gap.
- **`isPriceUnreliable(market)`** (in `features/markets/pricing.ts`) is the existing test for a book with no reliable price. The cards and Compare venues can use it as it is.
- **Every Compare venues row carries `bookTime`,** but nothing renders it.
- **The Event page's stat strip** takes its best ask from the market list's snapshot (`crossVenueView`). The order book under it streams live from the socket, so the two differ by however old the snapshot is.
- **`marketHref` and `isModifiedClick` exist.** Discover's bucket headings already use them as real links that Cmd-click into a new tab.

## Decisions I need from you

1. **The stat strip's best ask (E-F1).**
   - **(a)** Keep the snapshot and say so: "ask on Hyperliquid · as of 13:53:38 UTC (local)" under the number, dimmed when stale.
   - **(b)** Use the live socket ask when the best venue is Hyperliquid. Polymarket and Kalshi stay on the snapshot, so the strip would mix live and snapshot prices.

   *Recommendation: (a).* One source with its time stated is easier to trust than a mix.

2. **One precision for an ask (E-F3).** The same ask shows today as 40.0¢ (strip), 39.95¢ (Compare venues), 39.9¢ (ticket, actually a mid) and 39.950¢ (book).
   - **(a)** Every ask outside the order book shows 2 decimals (39.95¢), the same as Compare venues. The book keeps its grouping control (0.001¢ to 1¢). Mids are labelled "mid".
   - **(b)** 1 decimal everywhere outside the book, and Compare venues drops to 1 decimal too.

   *Recommendation: (a).* All-in costs differ by fractions of a cent between venues, and that difference is the product.

3. **The open outcome row (E-F8).**
   - **(a)** The page's outcome row starts open as now, but its book shows 8 levels per side with "Show full book".
   - **(b)** All rows start closed.

   *Recommendation: (a).* The open row is the outcome the ticket points at, and with 8 levels all 7 outcomes fit on a 900px screen.

## Work

### 1. Focus you can see (D-F1 / E-F60, P0)
- Replace `outline-none` with `outline-hidden` (or add `focus-visible:outline-solid`) in the shared `ui/` components and the ~25 other places.
- A fixture-mode check that focuses one of each control type by keyboard and fails if `outline-style` is `none`.

### 2. Keyboard and links (D-F6, D-F7; also fixes E-F31)
- A "Skip to content" link as the first focusable element in the shell.
- The ticker's duplicated marquee copies get `aria-hidden` and `tabIndex={-1}`, so the ticker costs one pass instead of 12–24 tab stops, and it pauses while focus is inside it.
- Market titles on cards, featured panel, table rows and the rail become `<a href={marketHref(id)}>`, with the existing `isModifiedClick` pattern, so Cmd-click and middle-click open a new tab and a plain click works as today.

### 3. Prices say where they come from and how old they are (D-F3, D-F4, D-F5, E-F1, E-F2, E-F3)
- **Discover cards and featured table:** a venue badge in the price when the best ask isn't on Hyperliquid ("PM 15.0¢"), and a gap badge when the market is linked. The featured column is renamed "Best ask"; the chart legend says "Hyperliquid".
- **Discover freshness:** the "Updated hh:mm:ss UTC (local)" stamp moves to the filter bar beside Sort; the footnote stays at the bottom.
- **Event strip:** the source and time line from decision 1.
- **Compare venues:** each venue row shows "book 13:53:38 UTC" under its name in fg-3, amber when older than 60 seconds.
- **One precision** for asks, from decision 2, in a small formatter next to the components.

### 4. Unreliable books look unreliable (D-F2, E-F4)
- **Discover cards:** "No usable book" with a warning icon instead of a bare "—"; the 24h change and the sparkline are muted; Wide spread and Lookalike badges as in the table.
- **Compare venues:** the Hyperliquid row gets a warning icon and a muted all-in; the verdict says the book is unreliable and what a fill would average, instead of "Only Hyperliquid quotes…".

### 5. The Event page doesn't move out of view (E-F7, E-F8, E-F9)
- **Picking Yes or No on another outcome** opens that outcome's row on the picked side's book and shows a line by the row: "Ticket and Compare venues now show Kansas City Chiefs · Buy No ↑", with a link that scrolls up.
- **The open row's book** follows decision 3.
- **Lookalike warning:** moves from the bottom right to under the stat strip as an amber Callout, off the legacy classes. The `event-lookalikes` fixture has no lookalikes today, so I capture one that does (GET requests only).

## Checks

- `npm run build`, `npm run lint`, `npm test`, plus unit tests for the new formatter and state logic.
- Fixture screenshots: baselines updated; new shots for a visible focus ring, a card with an unreliable book, a card priced on Polymarket, the venue book times, and a lookalike.
- A keyboard walkthrough of both pages.
- **Impeccable:** the craft-floor rules read before editing, and at the end `impeccable critique` on both pages again (its "Since last run" list checks each finding ID above) plus `impeccable audit` for accessibility.

## Moved to M4 (the ticket rebuild)

E-F5 unreliable book in the ticket, E-F6 visible safeguards and network badge, E-F34 disabled mainnet button outranking the real action, E-F35 mids vs asks, E-F36 off-system radii, colors and type, E-F37 input with no focus ring, E-F38 saving computed against a partial fill, E-F51 Sell is a span, E-F52 payout in green and % vs ¢, E-F56 10px "soon", E-F57 callout inside the ticket, E-F58 11px helper text.
