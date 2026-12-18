---
name: Cross
description: A dark, dense trading terminal for comparing and trading prediction markets across HIP-4, Polymarket and Kalshi.
colors:
  bg: "#0e1014"
  bg-sunk: "#0b0d11"
  surface: "#15181e"
  raised: "#1b1f27"
  raised-2: "#1f2430"
  row-hover: "#181c24"
  line: "#222731"
  line-soft: "#1d2129"
  line-strong: "#2e3440"
  fg: "#e7e9ee"
  fg-2: "#c9cdd4"
  fg-3: "#9aa1ad"
  fg-4: "#8a92a0"
  primary: "#6e8bff"
  primary-text: "#9db5ff"
  primary-soft: "#1e2a4a"
  primary-tint: "#142036"
  primary-line: "#27407a"
  on-primary: "#0b0d12"
  up: "#3fcf8e"
  up-text: "#5fdca2"
  up-soft: "#13291f"
  down: "#f07167"
  down-text: "#f59a92"
  down-soft: "#311816"
  warn: "#f5b54a"
  warn-text: "#e4d3b0"
  warn-soft: "#2e2410"
  warn-line: "#4a3a17"
  venue-hl: "#88f4d9"
  venue-hl-soft: "#0f2c2c"
  venue-pm: "#284ff7"
  venue-ks: "#d3d7de"
  venue-ks-soft: "#262a31"
  series-1: "#00a888"
  series-2: "#9887ef"
  series-3: "#e76624"
typography:
  title:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: "34px"
    letterSpacing: "-0.01em"
  heading:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: "28px"
  body:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  dense:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
  label:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
    letterSpacing: "0.01em"
  badge:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: "16px"
  number:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontFeature: "'tnum' 1, 'lnum' 1"
rounded:
  control: "4px"
  panel: "6px"
spacing:
  half: "4px"
  "1": "8px"
  "2": "16px"
  "3": "24px"
  "4": "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.control}"
    height: "32px"
    padding: "0 12px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.fg-2}"
    rounded: "{rounded.control}"
    height: "32px"
    padding: "0 12px"
  button-buy:
    backgroundColor: "{colors.up}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.control}"
    height: "36px"
  button-sell:
    backgroundColor: "{colors.down}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.control}"
    height: "36px"
  table-row:
    height: "32px"
    padding: "0 8px"
  table-header:
    backgroundColor: "{colors.bg-sunk}"
    textColor: "{colors.fg-3}"
    typography: "{typography.label}"
    height: "32px"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
    padding: "16px"
  input:
    backgroundColor: "{colors.bg-sunk}"
    textColor: "{colors.fg}"
    rounded: "{rounded.control}"
    height: "32px"
    padding: "0 8px"
---

# Design System: Cross

[Compact guide](../DESIGN.md) · Code paths are relative to the repository root.

M8 completed the frontend migration. [`frontend/src/styles/tailwind.css`](../frontend/src/styles/tailwind.css) owns the design tokens, shadcn aliases, feed animation and shared focus ring. Preflight supplies the reset. The body utilities in `frontend/index.html` give the app and portalled controls the same dark surface, text color and Body type. Product truth lives in [PRODUCT.md](../PRODUCT.md).

## Overview

**Creative North Star: "The Quiet Terminal"**

Cross is a trading tool, not a showroom. It reads like a good terminal: dark, dense, calm, every number in the same place every time. Reference points are Hyperliquid's app, Polymarket, Kalshi and bet.hypurr.fun (its news-feed strip and leaderboard): take their information density and clarity, never their branding.

Calm means color carries meaning and nothing else. Green and red say up/down and buy/sell, amber says "be careful", the accent says "you can press this" or "this is selected". Everything else is greyscale on near-black. Decoration that does not help a trader read a number or trust it is removed.

The comparison is the product. Wherever a market appears, its cross-venue price, gap and cost-to-buy should be one glance away, and the data's freshness and book quality are always shown next to the number they qualify.

**Key Characteristics:**
- Dark, near-black surfaces separated by hairlines, not shadows.
- Tables as the primary layout pattern.
- One system UI face for words and numbers; every figure is tabular and lining.
- Five type sizes, an 8px grid, two radii.
- Every data view has a designed loading, empty, error and stale state.
- Desktop-only by the owner's current preference.

## Colors

Near-black neutrals with three meaning colors and one interactive accent. No gradients, no glow, no purple-AI look.

### Primary
- **Signal Blue** (#6e8bff, `primary`): interactive and selected states only: primary buttons, focus rings, the selected tab or segment, links. Text-weight variant **Signal Blue Light** (#9db5ff, `primary-text`); selected-row fills **Signal Wash** (#1e2a4a, `primary-soft`) and **Signal Tint** (#142036, `primary-tint`); selected borders `primary-line` (#27407a). Text on a Signal Blue fill is `on-primary` (#0b0d12).

### Meaning colors
- **Market Green** (#3fcf8e, `up`; text #5fdca2 `up-text`; fill #13291f `up-soft`): price up, positive PnL, buy.
- **Market Red** (#f07167, `down`; text #f59a92 `down-text`; fill #311816 `down-soft`): price down, negative PnL, sell.
- **Caution Amber** (#f5b54a, `warn`; text #e4d3b0 `warn-text`; fill #2e2410 `warn-soft`; border #4a3a17 `warn-line`): warnings only: wide or unreliable books, stale data, lookalikes, testnet, comparable-link notes.

### Venue identity
- **Hyperliquid** (mint #88f4d9 on dark teal #0f2c2c), **Polymarket** (blue #284ff7), **Kalshi** (#d3d7de on #262a31). Each venue's own brand colors (owner's call, 2026-12-17), used for venue identity only: logo marks and the short-code badges. Discover and Event comparison panels and the trade ticket pair a 20px venue logo (`VenueLogo`, decorative SVG) with the full name; compact price badges elsewhere keep the short codes.
- **Badges**: HL is mint text on dark teal (11.3:1). Polymarket's blue fails AA as text on the dark surfaces, so its badge is a solid blue fill with `fg` text (4.9:1); its logo is the blue mark itself (3.0:1 on `surface`, decorative). Kalshi keeps its neutral chip and white mark.
- The mint is Hyperliquid's brand, not the Meaning Rule's green, and the Polymarket blue is not Signal Blue: neither appears outside venue marks and badges.

### Chart series
- **Series 1** (#00a888, `series-1`), **Series 2** (#9887ef, `series-2`), **Series 3** (#e76624, `series-3`): lines and their swatches in multi-series charts, assigned in this order and never cycled. Marks only: legend text, values and labels stay in the text tokens. Checked on `surface` with the dataviz validator: every pair stays apart under deuteranopia, protanopia and tritanopia, and each line is 3:1 or better. No fourth color passed with all three, so a chart draws at most three lines and names the rest ("+ 5 more outcomes in the table below").
- Single-series trend marks are never series colors. The 7d sparkline (market cards and the table's 7d column) is `up` green when the series ends above where it started and `down` red when below (flat under 0.1¢ stays `fg-3`), with a fill fading from 28% to 0 under the line. That is the Meaning Rule's up/down, read from the line itself, so it can disagree with the 24h change beside it.

### Neutral
- **Terminal Black** (#0e1014, `bg`): page background. **Well** (#0b0d11, `bg-sunk`): inputs and recessed areas.
- **Panel** (#15181e, `surface`): the one panel level. **Raised** (#1b1f27, `raised`) and **Raised 2** (#1f2430, `raised-2`): controls, hover, menus. The highlighted item in a menu, select or the search palette is `primary-soft` (a danger item `down-soft`), since `raised-2` on a `raised` menu was about 1.1:1 (Event audit VA-2, 2026-12-11). **Row Hover** (#181c24, `row-hover`).
- **Hairline** (#222731, `line`), **Soft Hairline** (#1d2129, `line-soft`), **Strong Hairline** (#2e3440, `line-strong`): borders and dividers.
- **Ink** (#e7e9ee, `fg`), **Ink 2** (#c9cdd4, `fg-2`), **Ink 3** (#9aa1ad, `fg-3`), **Ink 4** (#8a92a0, `fg-4`): text, strongest to faintest.

### Named Rules
**The Meaning Rule.** Green and red mean up/down or buy/sell; amber means warning; Signal Blue means interactive or selected. Sports outcomes use green and red too: there are no team colors (M4 decision 3b: no team color data exists, and matching teams to side labels would be guesswork). No color is ever decorative.

**The AA Rule.** Every text/background pair meets WCAG AA (4.5:1, or 3:1 for text ≥ 18.66px bold / 24px). `fg-4` was lightened in Milestone 1 (from #7c8492) and now passes on every surface: `bg` 6.1:1, `surface` 5.7:1, `raised` 5.3:1, `raised-2` 5.0:1, `primary-soft` 4.5:1.

**The Series Rule.** Series colors mean "this line is that outcome" and nothing else. They are never meaning colors (no green/red for up/down on a series line) and never text.

**The One Amber Rule.** Amber belongs to warnings. Polymarket used to share it; since Milestone 1 Polymarket has its own color (cyan, then its brand blue #284ff7 since 2026-12-17), so amber on screen always means "be careful".

## Typography

**UI Font:** the platform's system UI face (`system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`): SF Pro on macOS, Segoe UI on Windows, Roboto on Android. No web font is loaded.
**Number Font:** the same face. The body sets `font-variant-numeric: tabular-nums lining-nums` (`frontend/index.html`), and `--font-mono` points at `--font-sans`, so `font-mono` marks a number without changing its face.

**Character:** One familiar face that reads as the trader's own operating system, with bold titles and sentence-case labels. Tabular figures keep columns of prices, sizes and PnL aligned digit for digit. Discover set this direction (2026-12-17) and the rest of the app follows it.

### Hierarchy (the five sizes; nothing else)
- **Title** (700, 26px / 34px, -0.01em tracking, `text-xl`): page titles (`PageHeader` and every page's h1), the featured comparison's market and the Event ticket’s conditional payout. Balance the wrap.
- **Heading** (700, 20px / 28px, `text-lg`): section headings (Discover's bucket headings), dialog and sheet titles, the market name at the top of a trade ticket, and Stat values at `md` size.
- **Body** (400, 14px / 20px, `text-base`): default UI text and table cells on comfortable tables. **Panel titles**, collapsible titles and empty-state titles are Body at 700 (`PanelTitle`), so a panel header never outweighs the page's sections. Market titles in lists and cards are Body at 700 with `text-pretty`; outcome labels stay 400.
- **Dense** (400, 12px / 16px, `text-sm`): dense table cells, meta lines, hints. Market context lines (the competition or series under or beside a title) are italic: `fg-3` in lists and `fg-2` in page headers. They are never Signal Blue, because that color means "interactive".
- **Label** (400, 12px / 16px, 0.01em tracking, `text-sm`): table and column headers, stat labels, field labels and the feed label, all sentence case in `fg-3`. Nothing is uppercase.
- **Badge** (500, 11px / 16px, `text-xs`): badges, keyboard hints and chart axis labels. This is the fifth size.

### Named Rules
**The Tabular Number Rule.** Every number (prices, sizes, PnL, volume, percentages, times, addresses) uses tabular lining figures, right-aligned in tables. Keep `font-mono tabular-nums` on numbers: `--font-mono` is the same system face, so the class marks "this is a number" and keeps the figures aligned if the face ever changes.

**No fallback outcomes.** A multi-outcome question's fallback (the catch-all that pays when no named outcome does) is left out of Discover, search and the Outcomes panel (owner's call, 2026-12-07; `frontend/src/components/market/fallback.ts`). A direct link to one still opens its Event page, and Portfolio still shows any position held in one.

**The Cents Rule.** Prices are cents (63¢). A market price is labelled "implied probability", never "probability" or "chance", and only where the existing logic already shows it (binary payouts with usable books). An ask outside the order book always has two decimals ("17.93¢", `formatAsk` in `frontend/src/components/market/askFormat.ts`, M3c decision 2), so the same ask reads the same on Discover, the stat strip, Venues and the outcome buttons; mids, charts and the implied probability keep one. An ask that isn't on Hyperliquid carries its venue badge ("PM 15.00¢", `AskValue`), and so does Hyperliquid's when it beat linked venues ("HL 14.08¢", owner 2026-12-11), so every row of a linked market says where its best ask is; a market with no links keeps a plain ask. Every ask says when it was read in its tooltip ("Ask as of 21:35:10 UTC (3:35:10 PM)"): a Hyperliquid ask from its book check, a linked venue's from its last quote (`askTime` in `frontend/src/components/market/askTime.ts`, M3d). **One ask per side on an Event page** (critique E-F3): the side Venues prices takes Hyperliquid's ask from the execution walk wherever the page shows it (strip, outcome row, ticket side button, Compare, the ticket's warnings), the other side keeps the book check (`withLatestWalk` in `frontend/src/components/event/latestAsk.ts`); only the live order book differs, and says it streams. A label names one kind of number: where a mid stands beside asks, it says so ("Implied prob. (mid)", "Hyperliquid mid").

**The UTC Rule.** Times show UTC first and the viewer's local time second (the existing `TimeValue` behavior).

## Layout

- **Desktop-only for now.** Designed for 1280–1920px wide browser windows, content max width 1440px (`max-w-page`, shared by the shell, pages and loading states) with 24px side gutters. Phone widths (390px) are screenshot-tracked so regressions are visible, but mobile layouts are not a goal until the owner asks for them.
- **8px grid.** Spacing steps are 8 / 16 / 24 / 32px; 4px is allowed only inside dense components (badge padding, icon gaps, table cell padding).
- **Tables are the main pattern**: sticky headers, right-aligned numbers, row hover (`row-hover`), clear sort indicators, 32px rows (28px allowed for the order book).
- **Discover (M11)**. Market tabs share a row with open outcomes, distinct linked outcomes in the same filtered set and the oldest ask (UTC then local, amber past ten minutes). Deployer, closing time, category, subfilters and sort still drive the list. Pending or failed link reads leave Hyperliquid available with an explicit source and an unknown gap count. Label incomplete coverage and stale snapshots. Only a successful read can establish zero links.
  - **All markets** and Watchlist share a single full-width venue comparison above the list. Price gaps opens directly on the gap table. Default to Trending (24h volume) within each category. Follow with red LIVE, Newest, Happening Soonest and Biggest Movers (24h). LIVE limits comparisons, lists and highlights to open markets with a recent in-progress confirmation from a linked Polymarket event. Keep volume order. A scheduled start or active order book alone never qualifies. Distinguish an unavailable status check from an empty result.
  - **Browsing** uses six grouped entries per category in the active sort, with a link to the full category. Keep Sports, Crypto, Econ and Tradfi. Uncategorized markets remain searchable. Categories, Watchlist and Price gaps use the detailed table. Show teams before the league and preserve thresholds and dates. Below the lead, the sticky “Across all markets” rail keeps global gaps and movers, 260px wide at 1280 and 300px from 1400.
- **Event page (M12)**. Lead with the selected outcome and its event or threshold. Keep Discover breadcrumbs, Watch, Copy link, scalar status where applicable, link coverage, event time in UTC and local time, and 24h volume together. Keep the resolution deadline in About this market. Show the HIP-4 deployer beside Hyperliquid in Compare venues. A compact strip names both best asks, the selected side’s ask gap before fees and the named side’s implied probability where meaningful. Identify the source on the ask time tip. Background quotes warn after ten minutes. The stricter execution cutoff is 60 seconds.
  - **Open markets** put the comparison beside a 348px Hyperliquid estimate. The rail sticks only when it fits with 16px above and below. A grouped question keeps Outcomes below the comparison. A standalone market pairs price history with streaming Hyperliquid depth at 1400px and above. Keep resolution rules, market details and links accessible.
  - **Settled markets** retain the payout, settlement result, rules and linked contract details. Remove the estimate, Testnet action and ticket skip link. Label unavailable settlement details explicitly.
- **Leaderboard** (M13). Place address lookup next to the 24h / 7d / 30d / All-Time switch. Accept any valid trader address and preserve the selected window, including outside the top 100. Give the ranking table the full width. The coverage line shows ranked, excluded, discovered and pending counts. Show the comparison time (UTC then local) above the rows. Focus or hover the two help buttons for ranking rules and movement. When changing periods name both requested and displayed periods and dim the old results with `opacity-stale`. The table shows all 100 rows under the sticky header (decision 2): rank in mono (1–3 in `fg` semibold, the rest `fg-3`, no medal colors, decision 3), the **24h move** (owner's request, M7: a green `ArrowUp` and the places gained in `up-text`, a red `ArrowDown` and the places lost in `down-text`, a faint "–" for no change, "New" in `fg-3` for a trader not ranked then; compared with the same window as it stood 24 hours earlier, the backend's `previousRank`; the words, "Up 3 places (rank 7 then)", are sr-only text and a tooltip, not a tab stop), the `AddressChip`, Net PnL (signed, up/down, `aria-sort` descending), Volume, Fees, Markets, W–L, Win rate and an outlined Details / Hide toggle. An open row adds one sum line aligned under the address: "Trading … + Settlements … + Conversions … − Fees … = Net …" in up/down colors, then the won/lost/open market counts (decision 4). The footer gives the row count, ranked count and update time. Keep skeletons, error and Retry.
- **Trader dashboard** (M13). Lead with the Leaderboard breadcrumb, address actions and period switch. Keep the requested and displayed windows explicit during a change. Show incomplete history and live failures beside the affected results. Net realized PnL after fees, volume, markets, accuracy and wins/losses sit over a step chart with green above zero, red below and a neutral zero line. Arrow keys, Home and End inspect cumulative values with UTC and local time. Escape restores the latest timestamp. Show gross PnL, fees and biggest win with its market link beside the chart, separate from current holdings and open orders. Resolve historical titles on the correct network before falling back to an unavailable label. Keep the ID for identification. Show Activity in a `Panel` with `Tabs` (All, Open, Orders, Resolved, each with its count) with the selected tab in the URL (`&tab=open|orders|resolved`, All bare; `readTraderTab` / `withTraderTab` in `frontend/src/components/shell/location.ts`; changing the window keeps it). Filter by Settlement (All, Open, Won or Lost). Show 30 grouped rows initially and place the page size, range and controls at bottom right. Market names are links; prices in ¢ to two decimals; Buy/Sell and Won/Lost/Even are `Badge`s; times UTC on top, local under. Not tracked (404) is an `EmptyState` with "Back to the Leaderboard"; another failure has Retry.
- **Deployers** (M13). Align deployer, open market, question and 24h volume totals with the heading. A row filters Discover, with a keyboard target on the name and a text badge on the active filter. Lead with identity and operator count, then 24h volume (default descending), markets, questions, book quality, busiest market, categories with counts and next event (UTC then local). Quality bars have text counts and a focusable legend explaining the thresholds. Markets, Vol 24h and Next event show sort icons even when inactive. Next event starts soonest first and missing dates stay last.
- **Settings** (M13). Keep the network beside the title. In a centered 1080px workspace, pair Wallet with Trading key and stack in that order below desktop. Wallet shows connection, account, chain ID, order network and Disconnect. The header, Settings and Portfolio share a centered Connect wallet dialog offering Rabby and MetaMask. Missing providers have install links. Connecting never signs an order. Place the 24-hour duration, tab storage, order permissions and funding restrictions by approval. Show the public key address, name and approved and expiry times in UTC then local. Use a neutral badge before approval, green for approved, amber under one hour and red for expired. Show the remaining interval or the recovery step. Preserve approval details, pending and error messages, Check, Test and Forget key. Forget returns focus to Approve. Show Testnet limits using the ticket’s own labels and values only on Testnet.
- **Portfolio** (M13). Keep the network next to the title. Pair marked position value and unrealized PnL before fees with inline guidance when the tab lacks a trading key. Show zero value for a confirmed empty account, an em dash for missing positions or all missing marks and the unpriced count with any partial total. `Tabs` (Positions, Open orders, Trade history, Order history, each with its count) whose tab is in the URL (`?view=portfolio&tab=orders|trades|history`, Positions bare; `readPortfolioTab` / `portfolioHref` in `frontend/src/components/shell/location.ts`; switching tabs replaces the URL rather than adding a Back step). Each table has Side and Market `Select`s, each with an active tint and an All option and "Clear filters" (filters are page state and reset per tab), and on Positions a secondary "Close all N" at the right (N = positions with contracts available). One `Panel` holds the table and a footer line on what the numbers are (mark price, before fees; history is Hyperliquid's latest 2,000 entries). With no wallet the page is an `EmptyState` whose action is the header's own wallet control. Loading is skeleton rows; a failed request is an error `Callout` with Retry; an empty tab says what will show there; a filter that hides everything offers "Clear filters". Keep tab focus inset. An Event handoff opens the existing Testnet ticket above the balances. Otherwise keep its fold below activity. Closing preserves the draft but stops the selected book subscription and clears confirmation. Require a fresh book and review after reopening.
- **Shell (M10)**. At 1024px and up a 52px row contains the crossed mark and CROSS, primary navigation (Discover and Portfolio), secondary navigation (Leaderboard, Deployers and Settings), search, network badge and wallet. The active page uses `fg` with a 2px primary underline. Event stays under Discover and Trader under Leaderboard. The standalone favicon repeats the mark in the current `primary` and `fg` colors on `bg`. At 640–1023px, navigation moves to its own row to keep the network and wallet visible (M8). Below 640px, the brand, network badge and wallet can wrap above navigation. Keep search in view at 320px with Leaderboard selected. The second row holds Discover, Portfolio, a "More" `DropdownMenu` for secondary pages (showing the current page name) and a search button that opens a third row. The feed below it is 28px tall on desktop and 32px below 1024px. Keep the two desktop rows at 82px including their rules. Spacing separates headlines. Icons identify news, sports and trending markets. Tickers pair the symbol with a signed move. Show the source failure count on the source control. The strip pauses on hover and returns to the start on keyboard focus so the focused item stays in view. A "Skip to content" link is the first tab stop (shown only on focus) and moves focus to `<main>`. Focus the source control to see health and fetch times. Arrow keys move through headlines, Home and End reach the boundaries, and Tab moves to Pause or Resume. Keep a deliberate pause after focus leaves. Keep the duplicate marquee copy hidden from assistive technology and untabbable.
- **No cards inside cards.** A panel holds content directly; grouping inside a panel uses hairlines and spacing.

## Elevation & Depth

Flat. Depth comes from tonal steps (`bg` → `surface` → `raised` → `raised-2`) and 1px hairlines, never from shadows. The one exception is floating UI (menus, popovers, dialogs, toasts), which may use a single small shadow so it separates from the content under it.

## Shapes

Two radii: **control** 4px (buttons, inputs, badges, segments) and **panel** 6px (panels, dialogs, popovers). Pills are fully rounded only for status dots and count badges. Borders are 1px hairlines. Use `rounded-control` and `rounded-panel`.

## Components

Built on shadcn/ui primitives restyled with these tokens (shipping shadcn's default look is a failure), living in `frontend/src/components/ui/`.

- **Buttons**: primary (Signal Blue fill), secondary (`surface` fill, `fg-2` text, `line-strong` border), ghost (text only), buy (green), sell (red), danger. 32px tall, 36px for trade actions. Disabled buttons say why (title or adjacent text).
- **Tabs and segmented controls**. Active tabs use `fg` with a 2px Signal Blue underline, like the page navigation. Desktop tabs have a 24px gap. Segments retain the `primary-soft` selection fill.
- **Page headers and filters**. Use Title (bold, -0.01em tracking), Dense metadata and right-aligned actions. Use `surface` with a hairline for selects. Category and sub-filter chips are transparent at rest, with `primary-soft` and `primary-text` on selection. Removable filters keep their border and ×.
- **Market search**. A 32px field opens up to eight results in a right-aligned 34rem list on desktop. Show the outcome or matchup first where the source clearly separates it. Retain the full question, date, threshold or competition and market ID. The accessible name includes the outcome even if supplied separately. Use the existing asset logo, monogram or sport icon at 20px beside the text. Align 24h volumes to the right in tabular mono. Keep the busiest traded markets as the empty-query suggestions.
- **Tables**: one shared table with sticky header, sortable columns (`aria-sort`), right-aligned numeric columns, keyboard row navigation with arrow keys where rows open something. Use `bg-sunk` behind headings. On desktop reserve 12px plus a 4px gap for the sort arrow on sortable columns. Place it before a numeric heading so the last character lines up with the values and the column stays still when the sort changes.
- **Inputs**: `bg-sunk` well, hairline border, Signal Blue focus ring, always a visible `<label>`. Numeric inputs use the number font.
- **Panels**: `surface` fill, hairline border, 6px radius, 16px padding, heading in the Heading size.
- **Badges**: label size, control radius. Variants: neutral, venue (HL/PM/KS), link type ("identical", "comparable" + note), book quality, live/stale, warning.
- **Book quality**. Tight books (≤ 2¢ spread) show the price normally. Wide books (2–10¢) include a spread hint. For unreliable books (over 10¢, empty or one-sided), withhold unreliable implied probabilities. Event keeps available execution estimates visible and excludes unreliable books from the blue highlight and savings claims. Give “Unreliable book” a dashed underline and explain the issue on hover or focus. Date the background book check so readers can distinguish it from streaming depth.
- **Live / stale badge** (`LiveBadge`): green dot + "Live" while the socket streams; amber "Reconnecting (n)" while it is down, with "last update" in UTC then local; neutral "Snapshot" or "Connecting" before the first live update. While reconnecting the book stays on screen at `opacity-stale`.
- **HelpTip** (`frontend/src/components/ui/help-tip.tsx`): a 20px "?" button (`CircleHelp`, `fg-3`, `fg` on hover, focus ring) that opens a `Tooltip` on hover or keyboard focus. For how-it-adds-up detail behind a visible term, never for a warning: anything amber stays on the page.
- **Sheet** (`frontend/src/components/ui/sheet.tsx`, M5 decision 1a): a panel over the page from the right, up to 760px wide, full width on a phone, on a `bg/70` scrim. Header: Heading-size title, one `fg-3` line under it, optional actions (a `SegmentedControl`) beside the title on wide screens and under it on narrow ones, then Close (X). The body scrolls; the page behind does not. Radix Dialog: focus moves in and stays in, Esc or the scrim closes it, and focus goes back to whatever opened it (the sheet keeps the opener, since it opens from state rather than a Radix trigger). A field marked `data-autofocus` takes the first focus (the lookup input). The one surface besides menus that may carry a shadow. For work that needs room the page can't give in place, never for a message.
- **Dialog** (`frontend/src/components/ui/dialog.tsx`, M6 decision 2a): Radix Dialog for a small form that confirms an action, centered, up to 560px, on the `bg/70` scrim; panel radius, the raised border and one shadow. Title (Heading size) and one `fg-3` line, the `NetworkBadge` beside the title when it sends orders. Focus starts on Cancel and returns to the opener; Esc closes it except while it is sending; a click on the scrim never closes it. Used for Sell / Close all.
- **Confirm dialog** (`frontend/src/components/ui/alert-dialog.tsx`, M5 decision 4a): Radix AlertDialog for a destructive step. The title names the thing and where ("Remove the Kalshi link for Buffalo Bills?"), the body says what the other market is and what stops happening, then Cancel (secondary, focused first) and the `danger` action, which says "Removing…" while pending; while pending nothing closes it (Cancel disabled, Esc ignored), and a failure shows in an error `Callout` inside it. Cancel returns focus to the button that asked; after removal, focus returns to the venue heading. A checkmark and a polite “Polymarket link removed” message sit beside it for six seconds. Screen readers also receive the outcome name. Never `window.confirm`.
- **Stat** (`frontend/src/components/ui/stat.tsx`): label (Label size, `fg-3`), value (mono, Title size by default; Heading size on the Event page's strip, which yields to the comparison, and in dense panels), an optional note and an extra beside the value (a 24h change). A value that is not usable ("—") is `fg-3`. Several sit in one `Panel` split by vertical hairlines.
- **Fold** (`frontend/src/components/ui/collapsible.tsx`): a `Panel` whose header is a button (Heading-size title, faint meta, a chevron that turns), on Radix Collapsible. Replaces `<details>`.
- **Link type** (`LinkTypeBadge`): "Source" for Hyperliquid itself, "Identical", or amber "≈ Comparable" whose note is in a tooltip (focusable) and in sr-only text; the note's first sentence also stays visible under the venue name.
- **Order book**: one panel, Live badge in the header with the price grouping (0.001¢ / 0.01¢ / 0.1¢ / 1¢ segments, 0.001¢ = every level as sent) and the Yes/No segments, best bid / best ask / spread as `Stat`s, then bids and asks side by side, mirrored so the prices meet in the middle (Total, Size, Orders, Price | Price, Orders, Size, Total). 28px rows, mono, bid prices `up-text` and ask prices `down-text` (buy/sell), depth as a row fill in `up-soft` / `down-soft` growing outward from the middle on one scale for both sides. Every price carries the grouping's full decimals ("99.100¢" at 0.001¢, "17¢" at 1¢) so a column lines up; grouping rounds bids down and asks up, so a grouped price is never better than the orders in it. A side with fewer levels keeps 28px rows (each table sits in a stretching cell). Inside an outcome row (M3b) the panel header becomes a thin strip: Live badge left, grouping right, and the book shows the top 8 levels per side with a "Show full book (N bids, M asks)" toggle under it (M3c decision 3), so picking an outcome doesn't push the rest of the page out of view.
- **Price chart** (Event page): the line chart's rules with a volume strip under the price (bars `line-strong`, the hovered one `fg-3`), one line in `series-1` plus the complementary price in `series-2` for two-team binary matchups, y axis in ¢ for every market (M3 decision 2; the implied probability stays in the stat strip). The readout above shows the price, trades and volume at the crosshair or the latest.
- **Outcomes panel** (Event page, an outcome of a multi-outcome question, M3b): replaces Price history and Order book, below Venues. Header: "Outcomes", the question and its outcome count, a 1D/1W/1M/All range and the Compare menu. Then a multi-line chart (the line chart's rules, at most 3 lines, the page's outcome always on, colors stay with their outcome until it is turned off) and the outcome table. Below 660px the table scrolls sideways; an outcome's name wraps to two lines rather than truncating, so on a phone it reads whole and its mid is still in view (VA-4: it was cut to about seven characters).
- **Compare menu**: a secondary `Button` ("Compare 3") opening a checkbox menu, one item per outcome (swatch, name, Yes ask in `formatAsk`, the same number as its Yes button). Its label reads "3 of 7 selected · up to 3 · keep at least one". The page's outcome is locked on, and while 3 are on the rest are disabled; each says why in its tooltip. Choosing an item keeps the menu open.
- **Outcome table**: one grid shared by the header and every row (`minmax(0,1fr) 160px 88px 200px`), so each heading sits over what it names: Outcome over the names, "Implied prob. (mid)" (or "Price (mid)") right-aligned over the values, 24h left-aligned over the changes, Price centered over the two buttons. Rows sort by Yes price, the unreliable books after; the question's fallback is not listed (unless it is the page's own market, then last); an unreliable price is a dash with a warning icon. Below ~700px the table scrolls sideways rather than clipping the buttons.
- **Outcome row**: chevron, swatch (series color while charted, a hollow ring when not), name over its venue marks and 24h volume (M5 extension, the owner's reference: `VenueBadge` "HL" then each venue the outcome is linked to, at Label size), price, 24h change, then Yes and No buttons. The whole row surface toggles it; the name is the keyboard button (`aria-expanded`). One row is open at a time, the page's outcome open first. Open, it has tabs "Book · Yes", "Book · No" (that side's order book) and "Chart": the outcome's own price chart with Yes (`series-1`) and No (`series-2`, 1 − Yes) on one chart, with the volume strip.
- **Venue-only rows** (M5 extension, decision 5a): participants only the linked Polymarket and Kalshi events list, in a group under Hyperliquid's rows. A hairline, then an h3 "Not on Hyperliquid · 22 on Polymarket and Kalshi" and one line saying they can't be traded in Cross (pinned left so it reads whole on a phone). Each row: chevron, a blank swatch slot, the name over its venue marks (PM, KS) and 24h volume where Polymarket gives one; the venue mid as implied probability with the venue in its tooltip and sr-only text, only on a usable book (both sides, at most 10¢ apart, the line for an unreliable Hyperliquid book), else "—" (Event critique 2026-12-10); "—" for 24h; in the Buy column the cheapest Yes ask as a venue chip ("PM Yes 24.20¢") and a compact "Open ↗". Opened: each venue's market title, Yes ask and bid, close time UTC then local, and "Open on …". Sorted by the mid shown; six shown, then "Show all 22". Not charted, not in the Compare menu; a team on both venues is one row. The header count adds "· 22 more on Polymarket and Kalshi". Hidden on a settled question.
- **Outcome pricing controls**. Use the side label and ask with a quiet up or down tint. The priced side also gets a ring and `aria-pressed`. Accessible names identify the action and outcome, such as “Price No on Kansas City Chiefs”. Changing siblings preserves the typed size, chart state and scroll position while the URL and priced position follow.
- **Rules preview**: the first 6 lines (120px) with a fade to transparent, then "Show full rules" / "Show less" (`aria-expanded`); shown only when the text is longer than that. Screen readers always get the whole text.
- **Lookalike warning**: an amber `Callout` ("Similar markets, different rules") right under the stat strip, not at the bottom. One entry per lookalike: venue and market id in mono, an "Open" link (a `MarketLink`), and a list of what differs, the other market's value first and "this market: …" after it.
- **Network indicator**: always in the header, impossible to miss. Testnet is an amber badge; mainnet gets its own unmistakable treatment.
- **Safeguards** (`frontend/src/components/ticket/TicketSafeguards.tsx`, in both tickets): a "Safeguards" heading with the `NetworkBadge`, then label/value lines: Order cap "Buys up to 900 USDC", Price band "Fills at most 5¢ past the best price", Minimum "1 USDC per order", Trading key "Expires 03:59:51 UTC (9:59:51 PM), 6h 20m left" (amber with no wallet, no key, or under an hour left). The values come from `frontend/src/features/trading/ticket.ts`, which enforces them (M4 decision 1b: 900 USDC and ±0.05 on testnet), so the words cannot drift from the checks. Never in a tooltip.
- **Event Buy ticket** (`frontend/src/components/event/TradePanel.tsx`, M12). Keep Hyperliquid and Mainnet estimate in the header. Show the selected outcome, both named sides with Hyperliquid asks, and a typed Contracts input without steppers or presets. Mark the active side with a check, tint and outline. No `bg-sunk` wells on this panel (owner's call, 2026-12-17): the two side buttons sit apart (8px gap) as hairline-outlined buttons on the panel surface (`line-strong`, `fg-4` on hover); the chosen side keeps its tint with a 60% up/down border. The Contracts field is transparent with the `line-strong` hairline and the usual Signal Blue focus edge. Show cost including the opening fee, estimated net on a win and a prominent conditional payout. Retain scalar break-even in place of binary payouts. Suppress full totals for partial fills. Keep execution time, fill prices and fees in the comparison. Show estimated slippage against Hyperliquid mid for the full selected size. The editable maximum defaults to 8.00% and flags estimates above it. Testnet execution limits stay separate. Explain wide spreads with the filled quantity, best ask and average fill on hover or focus. Preserve stale-book and indicative limit warnings. The average cannot certify the worst price. Show Testnet limits and the current key state immediately beneath the ticket.
- **Open Testnet ticket**. From Event, put the open fold above Portfolio activity and focus the Testnet search or connection option. Show the mainnet question, side and size as an in-memory reference with “No verified Testnet match”. After an explicit Testnet outcome and side choice, offer to reuse only a valid whole quantity. Never carry a price or approval. Dismiss keeps the draft. Return restores the Event position and inspection when available. Discard the reference on unrelated navigation, disconnect, account or chain changes.
- **Portfolio tables** (`frontend/src/components/portfolio/`, M6 decision 4a): `Table`s that scroll sideways inside their panel on a narrow window, except Positions, which below 640px is a stacked list (PF-1): name, side and contracts beside Sell, then Value and PnL as label-over-number pairs, then "Avg entry · Mark · Cost" in one `fg-3` line; a ghost "Value ↓" button over the list keeps the sort. Every number has its own column: prices in ¢ to two decimals, dollars to the cent with a real minus sign, PnL signed and in up/down colors with its ROE under it; the 3- and 5-decimal values Hyperliquid sends are in each cell's tooltip (`priceCents`, `usd`, `percent`, `tone` in `frontend/src/components/portfolio/format.ts`). **Positions**: Outcome (name, side and total contracts), Available, On hold, Avg entry, Mark, Cost, Value (the one sort, `aria-sort`, largest first), PnL, then a secondary Sell in `down-text` (disabled, with a title saying why, when every contract is on hold). **Open orders**: Outcome, Order (Buy/Sell side as an up/down `Badge`, "Limit"), Limit, Filled / size, Value (limit × contracts still open), Placed (UTC then local), Cancel. Cancel is one click (decision 3a): the row's button says "Canceling…", then "Canceled", or a `down-text` line under the row says why not; screen readers hear each result from one status line, and an order that left the list keeps a "Canceled: …" line under the table. **Trade history**: Time, Outcome, Trade (Buy/Sell badge, Taker or Maker), Price, Contracts, Value, Fee, Closed PnL (signed, up/down; "—" for an opening fill). **Order history**: Time, Outcome, Order (badge, "Limit · GTC"), Limit, Filled / size, Status (`Badge`: open `selected`, rejected `down`, the rest neutral), Order ID. Times are mono, UTC on top and local under it.
- **AddressChip** (`frontend/src/components/AddressChip.tsx`, M7 decision 5): the short address in mono (a link to the dashboard where there is one, full address in its title), then two ghost icon buttons with tooltips: Copy (a check in `up-text` for 1.5s, announced) and Open in Hyperliquid explorer (new tab). In table rows (`quiet`) the icons appear on row hover or focus and stay in the tab order.
- **Workspace totals** (M13). Use `Stat` where a figure needs a caption. Trading workspaces pair related figures. Directories keep counts in the heading or above the table. M14 removed the unused four-column `StatStrip`.
- **Sell / Close all** (`frontend/src/components/portfolio/SellDialog.tsx`, decision 2a): a `Dialog` titled "Sell position" or "Close N positions", "A market sell of what is available, at the bids." Then the books' time ("Books as of 21:39:51 UTC (3:39:51 PM)") with Refresh, the Slippage (−) `Input` (empty until the trader types one; "Use −0.05" fills the suggestion; a hint says slippage only caps how far below the best bid), and the orders in words, one per line: "Sell 200 No · France — …", then "No worse than 69.00¢ · the book fills 200 at about 72.80¢ · receives at least $138.00 before fees", or the check's reason (muted until a slippage is typed, then `down-text`). Cancel (secondary, focused first) and "Sell N on Testnet" (the `sell` button). What it signs is unchanged from 29.1: an IOC limit sell of the available contracts at best bid − slippage, through `checkTicket`, from the books fetched when it opened and held until Refresh. The results replace the list (`role="status"`) and Done takes focus. Each result line leads with a `Badge` saying what happened (PF-2, `frontend/src/components/portfolio/sellResult.ts`, read from the order result's kind, not its text): Sold `up`, Partly sold `warn`, Resting `selected`, Not sold `down` (Hyperliquid refused), Not confirmed `warn` (something else failed; the order may have landed), Not sent neutral (no trading key); then the outcome and side, then Hyperliquid's answer in words.
- **Testnet ticket** (`frontend/src/components/OrderTicket.tsx`, M12). The Portfolio fold keeps keyboard search, side, Buy/Sell, Limit/Market, time in force, quote picking, slippage, holdings, order value and exact action inspection. Keep field names stable. Put hints and errors after the field and associate them by ID. Reveal field errors after interaction or Review. Keep safeguards beside the form and provide a Settings link for missing approval.
  - **Review and recovery**. Show the last successful Testnet book fetch time. A missing response, failed fetch or gap over 15 seconds pauses Review and Send with Retry book. A one-sided response still goes through the validator. Recheck approval and freshness on interaction. Lose confirmation on a changed checked action, changed approval or unusable book. Require another Review after recovery. Keep the network, outcome, order sentence, Back and Send together. Focus follows Review, Back and the result.
- **Compare venues (M12)**. Sort full displayed break-evens low to high. Keep ties stable and put partial or missing prices last. Sorting never changes the inspected venue or the order destination. Pair each logo with its full name. Use muted inline text for “Deployer: out” with the current market’s deployer. Keep the time below. Align Best ask, Avg fill, Cost now and Break-even on the right. Show book times and partial quantities. Use neutral match labels with a direct Review action for unreviewed links. Keep venue names visible during side changes while replacing the prices. Inspect shows the fill and fee totals. Hyperliquid exposes Fee calculation on hover or focus. Linked venues retain slippage per contract, fees and contract rules. The neutral “Settlement rules differ” control reveals the full per-venue notes on hover or focus. Offer linking for a confirmed missing venue and Retry links for a failed lookup.
- **Comparison trust**. Discover and Event share `frontend/src/components/market/venueEstimate.ts`. Signal Blue at 16px highlights every lowest displayed full break-even from a reliable book, including a tie or sole quote. Keep winner and runner-up commentary out of the comparison panels. Preserve status messages for incomplete or stale comparisons. Require reliable, current, full Hyperliquid and reviewed external fills on the exact outcome, side, size and link. Reviewed comparable links need a visible warning. Exclude stale reads, failed quotes, missing prices, invalid or future times and books over 60 seconds old. Rank before rounding and report a tie at displayed precision. Consolidate common old-book warnings. Discard previous sides and outcomes immediately. During size changes label any previous result and pause ranking. Announce intentional position or inspection changes without reading each poll aloud.
- **Venue management**. Keep the Review action visible on unreviewed links. The row menu always offers Review link and Remove link. Show the close-date check during review and creation. Keep venue rows clear of date-gap warnings. Show the linked title, external venue link and contract rules under Inspect. Venue-only outcomes remain separate from selectable HIP-4 positions.
- **Auto-matched badge** (`LinkTypeBadge` with `source="auto"`, M5 extension decision 1a): neutral, dashed `line-strong` border, "Auto-matched", its tooltip "Matched automatically on team names and dates. No one has compared the rules yet." (also sr-only text). An auto link is always Comparable underneath; the Event row says “Unreviewed” and offers Review. Both comparisons exclude automatic links from ranking. **Review** opens the sheet with the outcome pairing, venue link, any close-date difference and both rule texts. Automatic links show how the match was found and an Approve link button. Existing manual or reviewed links open with the saved level selected and offer Save review. Removing an auto link records a rejection, and the dialog says it won't be matched again but can still be linked by hand.
- **Linking sheet** (`frontend/src/components/links/LinkingSheet.tsx`, M5): a `Sheet` titled "Link {outcome} to another venue", with Suggested / Paste a market as a `SegmentedControl` in its header when suggestions apply. Suggested: per venue, a heading (badge, the venue's event, "Open on …"), a `Table` pairing this question's outcomes with that venue's markets and asks in ¢, the outcomes with no equivalent, then the rules and the confirm form. Every tool says what a link compares, side for side (critique F1): the backend prices Hyperliquid's first side against the venue market's first outcome (its Yes) and the second against the other, so Suggested says "Each row compares Hyperliquid's Yes on that outcome with Yes on the Polymarket market beside it" and Paste a market says "Hyperliquid's ATL is compared with Yes on '…' (Polymarket), and DET with that market's other side" (`hyperliquidSides`). The close-date check (critique F2, `closeGap` in `frontend/src/components/links/linking.ts`) flags a venue market that closes more than a day before this market's event, more than 30 days after it, or (with no event time) more than 14 days after its resolve-by: show the warning at lookup and creation. In a review, use an information callout with both times. Keep Identical unavailable with the reason on its card. Paste a market: venue segments, a labelled `Input` with its hint as helper text and "Look up", then the results as a radio list, open markets first (title; side, ask in ¢, close time UTC then local; a closed one muted and marked "Closed" in `warn-text`, with a warn `Callout` once picked), and once one is picked the confirm step scrolls into view: a sentence naming both sides of the link, the rules and the confirm form. Both rule texts sit side by side (`frontend/src/components/links/RulesCompare.tsx`: "This market" and the venue's, each a scrolling `bg-sunk` well, max 288px; stacked on a phone). A venue this outcome is already linked to gets an info `Callout` in place of the form. Loading is a skeleton with a line saying what is searched; errors are an error `Callout` with Try again.
- **Link confirm form** (`frontend/src/components/LinkConfirmForm.tsx`): "How do the rules compare?" as two radio cards (Comparable: same in the normal case, different at the edges; Identical: same payout in every scenario), the selected one `primary-soft` with a `primary-line` border; when adding a link, a labelled note (required for Comparable) whose hint turns `down-text` with `role="alert"` and the field `aria-invalid` when Confirm is pressed without one; the button names the exact write ("Confirm 3 links on Polymarket") and says "Saving…" while pending. Confirming a new Comparable link without a note focuses the field. Reviews have no note field. Keep an existing personal note when reaffirming the same level. Warn before a level change replaces a personal note. For Comparable reviews that need new text, send the known timing difference or the selected comparison description. Success replaces the form with an info `Callout` (focused) naming the linked venue and explaining how to review the match again; a refused write is an error `Callout` titled "Nothing saved" with the reason (fixture mode refuses every write).
- **Venue site link** (`frontend/src/components/links/VenueSiteLink.tsx`, M5 decision 3b): "Open on Polymarket" with the external-link icon, `target="_blank"`, `rel="noopener noreferrer"`, accessible name "Open on Polymarket (new tab)". In a table row that already names the venue it shows just "Open ↗". Built from the `url` the backend sends with each quote (Polymarket: `/event/{event slug}/{market slug}`; Kalshi: `/markets/{series}/{series}/{event}`); no link when there is none, and none unless it is https to polymarket.com or kalshi.com (`safeVenueUrl`). In Venues a linked venue with no page says "No link" (`fg-4`).
- **Featured comparison (Discover)**. Page manually through up to five open binary outcomes within the current filters. Reserve room for market counts, coverage and the responsive comparison while loading. Order by individual 24h volume, missing volumes last, then stable ID. Keep every featured market in the list below. The list sort is independent. Use previous and next buttons, position and count, and left and right arrow keys while focused. Keep the chosen ID across refreshes while it qualifies.
  - Pair the outcome, event, 24h volume, HIP-4 deployer, close and Open market link with a category illustration or local asset mark. Request just the visible estimate for 500 first-side contracts using Event’s query. Open the exact Event without pre-filling a ticket.
  - Keep the large market artwork in the Signal Blue palette. Fit every asset image into the inner circle, preserve contrast across opaque and transparent artwork and fall back to the initial when the image fails. Small asset icons and venue logos retain their own colors.
  - Keep Hyperliquid, Polymarket and Kalshi in order. Underline linked venue names with a dashed line. Show review status and settlement details on hover or focus. Distinguish missing links from a failed lookup. If a single-venue estimate fails, show the timestamped list ask when available and offer a retry. Never derive a fill from that ask.
  - Align execution asks, average fills, cost now and break-even on the right. Show book times under venue names, UTC then local. Use 14px bold Signal Blue (`primary-text`) for the lowest displayed full-size break-even, including a sole quote or prices tied at displayed precision. Keep other values in 14px medium. This highlight can include old books and unreviewed links. Omit the ranking verdict. Show filled size on partials and omit their full cost.
- **Sub-filter row** (Discover, M2d): once Sports, Crypto or Tradfi is picked, a second row of `FilterChip`s under the category chips: "All sports", then each sport (by outcome count, Other last) or each asset (busiest by 24h volume first). Each chip carries an icon before its label and its count; 8 show, then "+ N more". One pick at a time, kept in the URL (`sport=`, `asset=`), shown in "Filtered by", cleared by picking another category. Econ has none.
- **Sport icons**: our own one-color line drawings at 16px in the chip's ink (American football, soccer ball, basketball; a controller for eSports, a trophy for any other sport). Decorative: the label beside them names the sport.
- **Asset logos**: Hyperliquid's coin icon (the one its app shows) at 16px, `alt=""` since the ticker sits beside it; a monogram tile (`raised-2`, mono first letter) when it fails to load. Logos are their owners' marks, shown only to identify the asset. HIP-3 assets drop their dex prefix in the label ("GOLD", not "xyz:GOLD").
- **Grouped market rows (Discover)**. One question per row group. Keep the mark and title together, then context, deployer and any gap, lookalike or wide-book warnings. Up to three quoted alternatives align by outcome, 7d trend, 24h change, Pays and best ask. Keep volume, close and the star at the right. Unusable books keep their warning and a neutral trend. A filled blue star removes all watched siblings, an empty star watches the lead. Title and “All outcomes” open the lead. Each price row opens its own outcome. Use real links for new tabs and copy link. Up and Down step between question titles.
- **Bucket heading**: Heading size, the category name, its outcome count (the chip's number) in mono `fg-3` and a `primary-text` chevron, as an `<a href>` so Cmd-click opens a tab.
- **Line chart**: hand-built SVG at the container's real width, y axis in ¢ on the right, first/last time in UTC, dashed `line` grid, 2px lines, a gap in the data is a gap in the line. The legend above the plot is the readout: each series' latest price, or its price at the crosshair (pointer, or ←/→/Home/End when the chart has focus; Esc returns to latest).
- **Sparkline**: about 80×24 in the table, 128×44 on market cards, both up/down colored with a fading fill (see Chart series). The last point is a dot, no axes, one unbroken line even across a gap in the recordings (owner, 2026-12-11: broken runs and stray dots made rows look unalike; the price charts keep their gaps), and an accessible label ("7-day trend, up: 58.1¢ to 60.7¢"). A dash when there are fewer than 2 points.
- **States**: keep previous data legible at 95% opacity (`opacity-stale`, M8) while the adjacent text explains the delay. Every data view has a skeleton loading state shaped like its content, an empty state that says what to do next, an error state with the reason and a retry, and a stale state that dims the data and says how old it is.
- **Keyboard**: "/" focuses search, Esc closes panels and dialogs, arrow keys move through tables where it makes sense. Focus rings are always visible (2px Signal Blue, 2px offset; inputs and the search box 1px at 0 offset with a `primary` border). In Tailwind v4 `outline-none` sets `--tw-outline-style: none`, which `focus-visible:outline-2` inherits, so every ring also sets `focus-visible:outline-solid`. `npm run focus:check` tabs through Discover, the Event page, Portfolio (tabs, filters, Cancel, the Sell dialog), Portfolio's testnet ticket, the Leaderboard (window switch, Details, the address chip's icons showing on focus), the Trader dashboard (tabs in the URL), Deployers and Settings and fails on any stop without a visible ring; on the ticket it first places an order by keyboard alone and fails if focus falls to `<body>`.

## Do's and Don'ts

**Do**
- Use only the tokens in this file (Tailwind exposes nothing else: its default palette, radii and sizes are removed).
- Right-align numbers and set them in the number font with tabular figures.
- Put the freshness and book quality next to the number they qualify.
- Keep the order ticket's safeguards and the network indicator visible at all times.
- Keep every URL that works today working.

**Don't**
- Don't use gradients, glow, glassmorphism or purple-AI styling.
- Don't use shadows for depth on in-page content.
- Don't nest a panel inside a panel.
- Don't use color decoratively, or amber for anything but warnings.
- Don't call a price a "probability" or "chance".
- Don't add a sixth type size, a third radius, or off-grid spacing.
- Don't change behavior in `frontend/src/features/`, `frontend/src/api/`, `frontend/src/hooks/`, `frontend/src/types/` or `frontend/src/utils/`. A new derived value goes in a small pure function next to the component (or ask first).
- Don't weaken trading safeguards, move the agent key out of sessionStorage, or send a private key to the backend.
- Don't add Next.js, Redux or another state library; ask before adding any dependency not already approved.

## M9 direction and production scope

The owner selected C’s composition, A’s numerical alignment and B’s recognizable markets from the [desktop exploration](../frontend/explorations/m9/README.md). [M10](../frontend/ROADMAP_M10.md) applies that choice to the production shell, shared controls, tables and search. [M11](../frontend/ROADMAP_M11.md) applies it to Discover. [M12](../frontend/ROADMAP_M12.md) extends the comparison to Event and connects its read-only estimate to a separate Testnet ticket. [M13](../frontend/ROADMAP_M13.md) adapts Portfolio, Leaderboard, Trader, Deployers and Settings to their individual tasks.

[M14](../frontend/M14_REVIEW.md) keeps venue sources and raw ask times visible. Keyboard chart steps announce value and time without announcing pointer motion or polls. At 1024px keep Inspect and Next event visible. At narrow widths wrap activity tabs, stack depth tables and confine horizontal scrolling to wide data regions.
