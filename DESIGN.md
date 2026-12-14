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
  venue-hl: "#9db5ff"
  venue-hl-soft: "#1e2a4a"
  venue-pm: "#5ec8e0"
  venue-pm-soft: "#0f2a30"
  venue-ks: "#d3d7de"
  venue-ks-soft: "#262a31"
  series-1: "#00a888"
  series-2: "#9887ef"
  series-3: "#e76624"
typography:
  title:
    fontFamily: "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: "32px"
  heading:
    fontFamily: "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: "24px"
  body:
    fontFamily: "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "20px"
  dense:
    fontFamily: "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
  label:
    fontFamily: "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: "16px"
    letterSpacing: "0.04em"
  number:
    fontFamily: "'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, monospace"
    fontFeature: "'tnum' 1"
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

M8 completed the frontend migration. [`frontend/src/styles/tailwind.css`](frontend/src/styles/tailwind.css) owns the design tokens, shadcn aliases, feed animation and shared focus ring. Preflight supplies the reset. The body utilities in `frontend/index.html` give the app and portalled controls the same dark surface, text color and Body type. Product truth lives in [PRODUCT.md](PRODUCT.md).

## Overview

**Creative North Star: "The Quiet Terminal"**

Cross is a trading tool, not a showroom. It reads like a good terminal: dark, dense, calm, every number in the same place every time. Reference points are Hyperliquid's app, Polymarket, Kalshi and bet.hypurr.fun (its news-feed strip and leaderboard): take their information density and clarity, never their branding.

Calm means color carries meaning and nothing else. Green and red say up/down and buy/sell, amber says "be careful", the accent says "you can press this" or "this is selected". Everything else is greyscale on near-black. Decoration that does not help a trader read a number or trust it is removed.

The comparison is the product. Wherever a market appears, its cross-venue price, gap and cost-to-buy should be one glance away, and the data's freshness and book quality are always shown next to the number they qualify.

**Key Characteristics:**
- Dark, near-black surfaces separated by hairlines, not shadows.
- Tables as the primary layout pattern.
- Inter for words, JetBrains Mono with tabular figures for every number.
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
- **Hyperliquid** (#9db5ff on #1e2a4a), **Polymarket** (#5ec8e0 on #0f2a30), **Kalshi** (#d3d7de on #262a31). Use these colors for venue identity. Discover and Event comparison panels pair a 20px venue logo with the full name. The SVG is decorative. Compact price badges elsewhere retain the short codes.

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

**The One Amber Rule.** Amber belongs to warnings. Polymarket used to share it; since Milestone 1 Polymarket is cyan (#5ec8e0), so amber on screen always means "be careful".

## Typography

**UI Font:** Inter (with system-ui, -apple-system, Segoe UI, sans-serif)
**Number Font:** JetBrains Mono (with ui-monospace, SF Mono, Menlo, monospace), always with `font-variant-numeric: tabular-nums`

**Character:** A neutral grotesk for words and a monospaced face for every figure, so columns of prices, sizes and PnL line up digit for digit.

### Hierarchy (the five sizes; nothing else)
- **Title** (600, 24px / 32px, `text-xl`): page titles and an Event page's headline number: Venues' winning break-even (after M4, critique E-F5; the stat strip is Heading size).
- **Heading** (600, 16px / 24px, `text-lg`): section and panel headings.
- **Body** (400, 13px / 20px, `text-base`): default UI text, table cells on comfortable tables.
- **Dense** (400, 12px / 16px, `text-sm`): dense table cells, meta lines, hints.
- **Label** (500, 11px / 16px, 0.04em tracking, `text-xs`): table headers, field labels, badges. Table headers and the feed label use uppercase with 0.06em tracking.

### Named Rules
**The Mono Number Rule.** Every number (prices, sizes, PnL, volume, percentages, times, addresses) is JetBrains Mono with tabular figures, right-aligned in tables.

**No fallback outcomes.** A multi-outcome question's fallback (the catch-all that pays when no named outcome does) is left out of Discover, search and the Outcomes panel (owner's call, 2026-12-07; `components/market/fallback.ts`). A direct link to one still opens its Event page, and Portfolio still shows any position held in one.

**The Cents Rule.** Prices are cents (63¢). A market price is labelled "implied probability", never "probability" or "chance", and only where the existing logic already shows it (binary payouts with usable books). An ask outside the order book always has two decimals ("17.93¢", `formatAsk` in `components/market/askFormat.ts`, M3c decision 2), so the same ask reads the same on Discover, the stat strip, Venues and the outcome buttons; mids, charts and the implied probability keep one. An ask that isn't on Hyperliquid carries its venue badge ("PM 15.00¢", `AskValue`), and so does Hyperliquid's when it beat linked venues ("HL 14.08¢", owner 2026-12-11), so every row of a linked market says where its best ask is; a market with no links keeps a plain ask. Every ask says when it was read in its tooltip ("Ask as of 21:35:10 UTC (3:35:10 PM)"): a Hyperliquid ask from its book check, a linked venue's from its last quote (`askTime` in `components/market/askTime.ts`, M3d). **One ask per side on an Event page** (critique E-F3): the side Venues prices takes Hyperliquid's ask from the execution walk wherever the page shows it (strip, outcome row, ticket side button, Compare, the ticket's warnings), the other side keeps the book check (`withLatestWalk` in `event/latestAsk.ts`); only the live order book differs, and says it streams. A label names one kind of number: where a mid stands beside asks, it says so ("Implied prob. (mid)", "Hyperliquid mid").

**The UTC Rule.** Times show UTC first and the viewer's local time second (the existing `TimeValue` behavior).

## Layout

- **Desktop-only for now.** Designed for 1280–1920px wide browser windows, content max width 1440px (`max-w-page`, shared by the shell, pages and loading states) with 24px side gutters. Phone widths (390px) are screenshot-tracked so regressions are visible, but mobile layouts are not a goal until the owner asks for them.
- **8px grid.** Spacing steps are 8 / 16 / 24 / 32px; 4px is allowed only inside dense components (badge padding, icon gaps, table cell padding).
- **Tables are the main pattern**: sticky headers, right-aligned numbers, row hover (`row-hover`), clear sort indicators, 32px rows (28px allowed for the order book).
- **Discover (M11)**. Market tabs share a row with open outcomes, distinct linked outcomes in the same filtered set and the oldest ask (UTC then local, amber past ten minutes). Deployer, closing time, category, subfilters and sort still drive the list. Pending or failed link reads leave Hyperliquid available with an explicit source and an unknown gap count. Label incomplete coverage and stale snapshots. Only a successful read can establish zero links.
  - **All markets** shares one full-width space between Compare venues and Featured charts. A comparison previews one outcome and keeps every question in the list. Crypto, Econ and Tradfi keep both views available for open binary outcomes even when no external venue is linked. All and Sports fall back to charts when no linked comparison qualifies. Price gaps opens directly on the table. Watchlist keeps its own charts.
  - **Browsing** uses six grouped entries per category in the active sort, with a link to the full category. Keep Sports, Crypto, Econ and Tradfi. Uncategorized markets remain searchable. Categories, Watchlist and Price gaps use the detailed table. Show teams before the league and preserve thresholds and dates. Below the lead, the sticky “Across all markets” rail keeps global gaps and movers, 260px wide at 1280 and 300px from 1400.
- **Event page** (M3): main column plus a 360px sticky right rail holding only the order ticket, so the sticky rail fits the window. Top to bottom in the main column: breadcrumb (Discover / category / sport or asset / question, each a link that opens Discover filtered), header (question, then one row of neutral badges, each its own fact: status, payout, links, "Event"/"Resolves by" with times UTC then local, "Vol 24h: $518K", "Deployer: out", label `fg-3` and value `fg`, owner's call after M4; Watch and Copy link), the stat strip (Heading-size values, so Venues' verdict is the main column's largest number; best Yes, best No, gap, implied probability noted "Hyperliquid mid"; a missing Best No says "No reliable price in the last check" or "No bids in the last check", since the strip is the snapshot and not the live book) each ask's note ("ask on Hyperliquid") with a "?" `HelpTip` saying when it was read and that the live book can differ (owner's call after M4; it was a line under the strip), and a visible amber "· over 10 min old" when it is (M3c decision 1: the strip is a reading while the book streams), then the book-quality note and the lookalike warning. **A settled market's strip** shows what each side paid instead (V-F13, 2026-12-11): "Yes paid $0.00 / per contract" and "No paid $1.00 / per contract · the winning side", the losing side muted (`settledPayouts` in `event/settledPayouts.ts`: the winner $1 and the rest $0, or with no winner the settle fraction and its complement); no stale asks. Then **venue comparison**, price chart and order book (or, for an outcome of a multi-outcome question, the Outcomes panel, M3b), then resolution rules beside "About this market" and the market spec fold, which follows the page's outcome (the venue links moved into Venues, M5 extension). The ticket names the outcome above its Yes/No pair, which are buttons; Venues follows the chosen side ("Buy No"). A venue that cannot price the chosen side shows the backend's reason muted (`fg-3`) in its row; a failed request stays `down-text`. The comparison sits above the chart (M3 decision 1): comparing venues is what Cross is for, the stat strip already shows the price, and the chart is the least actionable section. Below 1024px the rail stacks under the main column (not a target, but it keeps the phone screenshots readable).
- **Leaderboard** (M7): `PageHeader` ("Realized PnL after fees on HIP-4 outcome markets.") with the window switch at the right (`leaderboard/WindowSwitch.tsx`: a `SegmentedControl` 24h / 7d / 30d / All-Time, and under it "since Nov 27, 2026 21:39 UTC (3:39 PM CST)", or "Each trader's full history"); a `StatStrip` (Ranked traders, Left out, Discovered, Pending); then the ranked table beside a 320px rail ("How traders are ranked", "Trader dashboards"). The table shows all 100 rows under the sticky header (decision 2): rank in mono (1–3 in `fg` semibold, the rest `fg-3`, no medal colors, decision 3), the **24h move** (owner's request, M7: a green `ArrowUp` and the places gained in `up-text`, a red `ArrowDown` and the places lost in `down-text`, a faint "–" for no change, "New" in `fg-3` for a trader not ranked then; compared with the same window as it stood 24 hours earlier, the backend's `previousRank`; the words, "Up 3 places (rank 7 then)", are sr-only text and a tooltip, not a tab stop), the `AddressChip`, Net PnL (signed, up/down, `aria-sort` descending), Volume, Markets, W–L, Win rate and a ghost Details toggle. An open row adds one sum line under it: "Trading … + Settlements … + Conversions … − Fees … = Net …" in up/down colors, then the won/lost/open market counts (decision 4). Footer: "Top 100 of N ranked traders · arrows compare with <time> UTC" and "Updated <UTC> (<local>)". While another window loads the table stays at `opacity-stale`. The switch replaces the date with “Loading 30d · Showing 7d” so the previous counts and ranks still have a period. Loading is skeleton rows, a failure an error `Callout` with Retry.
- **Trader dashboard** (M7 decision 6, M8): while a new period loads, the switch names both windows and each stat, chart and warning keeps the period of the response on screen. The page starts with a breadcrumb (Leaderboard / Trader), the title "Trader" with the `AddressChip` under it and the window switch at the right; warn `Callout`s when the history doesn't cover the window or live data failed; a `StatStrip` (Net PnL, Volume, Accuracy, Biggest win with its market as a link); the cumulative PnL chart (`TraderPnlChart.tsx`: a step line in `series-1` at the container's width, dashed grid on round ticks from `trader/pnlAxis.ts`, a dashed `fg-4` zero line, a readout above with the value at the crosshair or the latest, ←/→/Home/End step through it) beside a 360px Stats panel (label and mono value rows on hairlines); then Activity in a `Panel` with `Tabs` (All, Open, Orders, Resolved, each with its count) whose tab is in the URL (`&tab=open|orders|resolved`, All bare; `readTraderTab` / `withTraderTab` in `shell/location.ts`; changing the window keeps it). Market names are links; prices in ¢ to two decimals; Buy/Sell and Won/Lost/Even are `Badge`s; times UTC on top, local under. Not tracked (404) is an `EmptyState` with "Back to the Leaderboard"; another failure has Retry.
- **Deployers** (M7 decision 8): `PageHeader`, a `StatStrip` (Deployers, Open markets, Questions, Volume · 24h), then one `Panel` with the table: Deployer (the name is the keyboard target; the whole row filters Discover; the active one is `primary-soft` with a `selected` "Filtering Discover" badge), Markets, Questions, Vol 24h (the default sort, largest first), Book quality (a 6px bar in `up` / `warn` / `down` / `fg-4` segments with 2px gaps, the counts in words under it), Top categories (neutral `Badge`s with counts), Next event (UTC then local; soonest first when chosen, none always last) and Busiest market. Markets, Vol 24h and Next event sort (`deployers/sortDeployers.ts`). The footer is the bar's legend, each class a focusable swatch with its spread rule in a tooltip.
- **Settings** (M7 decision 7): `PageHeader` with the `NetworkBadge`; a main column of two `Panel`s and a 320px rail ("How the trading key works", "Testnet only, for now"). Wallet: title, one `fg-3` line, a `Badge` (Connected `up`, Not connected / Connecting… neutral), label and value rows (`settings/Facts.tsx`), secondary Disconnect, or one secondary button per detected wallet. Trading key: `Badge` Approved `up` / Not approved neutral; Approve is the primary button; once approved, Key, Name, Approved and **Expires** (UTC then local, never hidden) with the time left under it (`settings/expiry.ts`: "in 23h 12m" in `fg-3`, "Expires in 40m" in `warn-text` under an hour, "Expired: approve a new key to trade" in `down-text`), then Check and Test (secondary) and Forget key (`danger`). What the wallet will show while approving is an info `Callout`; results are info `Callout`s, errors error `Callout`s.
- **Portfolio** (M6): page header with the `NetworkBadge`; with no trading key in the tab, a warn `Callout` ("No trading key in this tab", "Approve one in Settings"); a stat strip in one `Panel` split by hairlines (Positions value at mark with “+ N unpriced” for a partial total, “—” when every mark is missing or positions are unavailable, and $0.00 for a confirmed empty account (`portfolio/positionTotals.ts`, M8), Unrealized PnL signed in up/down "at mark, before fees", Open positions, Open orders; four across, two by two on a phone); then `Tabs` (Positions, Open orders, Trade history, Order history, each with its count) whose tab is in the URL (`?view=portfolio&tab=orders|trades|history`, Positions bare; `readPortfolioTab` / `portfolioHref` in `shell/location.ts`; switching tabs replaces the URL rather than adding a Back step). Over each table: Side and Market `Select`s, a removable `ActiveFilter` chip per filter and "Clear filters" (filters are page state and reset per tab), and on Positions a secondary "Close all N" at the right (N = positions with contracts available). One `Panel` holds the table and a footer line on what the numbers are (mark price, before fees; history is Hyperliquid's latest 2,000 entries). With no wallet the page is an `EmptyState` whose action is the header's own wallet control. Loading is skeleton rows; a failed request is an error `Callout` with Retry; an empty tab says what will show there; a filter that hides everything offers "Clear filters".
- **Shell (M10)**. At 1024px and up a 52px row contains the crossed mark and CROSS, primary navigation (Discover and Portfolio), secondary navigation (Leaderboard, Deployers and Settings), search, network badge and wallet. The active page uses `fg` with a 2px primary underline. Event stays under Discover and Trader under Leaderboard. The standalone favicon repeats the mark in the current `primary` and `fg` colors on `bg`. At 640–1023px, navigation moves to its own row to keep the network and wallet visible (M8). Below 640px (PF-5, M7 decision 9), the brand, badge and wallet stay on top. The second row holds Discover, Portfolio, a "More" `DropdownMenu` for secondary pages (showing the current page name) and a search button that opens a third row. The feed below it is 28px tall on desktop and 32px below 1024px. Keep the two desktop rows at 82px including their rules. Hairlines separate items. Icons identify news, sports and trending markets. Tickers pair the symbol with a signed move. A source failure count stays beside Feed. The strip pauses on hover and returns to the start on keyboard focus so the focused item stays in view. A "Skip to content" link is the first tab stop (shown only on focus) and moves focus to `<main>`. The ticker is one tab stop (a roving tabindex: ←/→/Home/End move between items, which stop the strip); its duplicate marquee copy is `aria-hidden` and untabbable.
- **No cards inside cards.** A panel holds content directly; grouping inside a panel uses hairlines and spacing.

## Elevation & Depth

Flat. Depth comes from tonal steps (`bg` → `surface` → `raised` → `raised-2`) and 1px hairlines, never from shadows. The one exception is floating UI (menus, popovers, dialogs, toasts), which may use a single small shadow so it separates from the content under it.

## Shapes

Two radii: **control** 4px (buttons, inputs, badges, segments) and **panel** 6px (panels, dialogs, popovers). Pills are fully rounded only for status dots and count badges. Borders are 1px hairlines. Use `rounded-control` and `rounded-panel`.

## Components

Built on shadcn/ui primitives restyled with these tokens (shipping shadcn's default look is a failure), living in `frontend/src/components/ui/`.

- **Buttons**: primary (Signal Blue fill), secondary (`surface` fill, `fg-2` text, `line-strong` border), ghost (text only), buy (green), sell (red), danger. 32px tall, 36px for trade actions. Disabled buttons say why (title or adjacent text).
- **Tabs and segmented controls**. Active tabs use `fg` with a 2px Signal Blue underline, like the page navigation. Desktop tabs have a 24px gap. Segments retain the `primary-soft` selection fill.
- **Page headers and filters**. Use Title with tight tracking, Dense metadata and right-aligned actions. Use `surface` with a hairline for selects. Category and sub-filter chips are transparent at rest, with `primary-soft` and `primary-text` on selection. Removable filters keep their border and ×.
- **Market search**. A 32px field opens up to eight results in a right-aligned 34rem list on desktop. Show the outcome or matchup first where the source clearly separates it. Retain the full question, date, threshold or competition and market ID. The accessible name includes the outcome even if supplied separately. Use the existing asset logo, monogram or sport icon at 20px beside the text. Align 24h volumes to the right in tabular mono. Keep the busiest traded markets as the empty-query suggestions.
- **Tables**: one shared table with sticky header, sortable columns (`aria-sort`), right-aligned numeric columns, keyboard row navigation with arrow keys where rows open something. Use `bg-sunk` behind headings. On desktop reserve 12px plus a 4px gap for the sort arrow on sortable columns. Place it before a numeric heading so the last character lines up with the values and the column stays still when the sort changes.
- **Inputs**: `bg-sunk` well, hairline border, Signal Blue focus ring, always a visible `<label>`. Numeric inputs use the number font.
- **Panels**: `surface` fill, hairline border, 6px radius, 16px padding, heading in the Heading size.
- **Badges**: label size, control radius. Variants: neutral, venue (HL/PM/KS), link type ("identical", "comparable" + note), book quality, live/stale, warning.
- **Book quality** (keep all three treatments): tight (≤ 2¢ spread) shows the price normally; wide (2–10¢) shows the price plus a spread hint; unreliable (> 10¢, empty or one-sided) greys the price out and shows an amber warning. On the Event page the wide hint and the unreliable warning are dated, because they come from the book check while the order book below streams: "… in the book check at 21:35:10 UTC (3:35:10 PM). The live order book below can differ." (amber with ", over 10 min old"; M3d decision 3).
- **Live / stale badge** (`LiveBadge`): green dot + "Live" while the socket streams; amber "Reconnecting (n)" while it is down, with "last update" in UTC then local; neutral "Snapshot" or "Connecting" before the first live update. While reconnecting the book stays on screen at `opacity-stale`.
- **HelpTip** (`ui/help-tip.tsx`): a 20px "?" button (`CircleHelp`, `fg-3`, `fg` on hover, focus ring) that opens a `Tooltip` on hover or keyboard focus. For how-it-adds-up detail behind a visible term, never for a warning: anything amber stays on the page.
- **Sheet** (`ui/sheet.tsx`, M5 decision 1a): a panel over the page from the right, up to 760px wide, full width on a phone, on a `bg/70` scrim. Header: Heading-size title, one `fg-3` line under it, optional actions (a `SegmentedControl`) beside the title on wide screens and under it on narrow ones, then Close (X). The body scrolls; the page behind does not. Radix Dialog: focus moves in and stays in, Esc or the scrim closes it, and focus goes back to whatever opened it (the sheet keeps the opener, since it opens from state rather than a Radix trigger). A field marked `data-autofocus` takes the first focus (the lookup input). The one surface besides menus that may carry a shadow. For work that needs room the page can't give in place, never for a message.
- **Dialog** (`ui/dialog.tsx`, M6 decision 2a): Radix Dialog for a small form that confirms an action, centered, up to 560px, on the `bg/70` scrim; panel radius, the raised border and one shadow. Title (Heading size) and one `fg-3` line, the `NetworkBadge` beside the title when it sends orders. Focus starts on Cancel and returns to the opener; Esc closes it except while it is sending; a click on the scrim never closes it. Used for Sell / Close all.
- **Confirm dialog** (`ui/alert-dialog.tsx`, M5 decision 4a): Radix AlertDialog for a destructive step. The title names the thing and where ("Remove the Kalshi link for Buffalo Bills?"), the body says what the other market is and what stops happening, then Cancel (secondary, focused first) and the `danger` action, which says "Removing…" while pending; while pending nothing closes it (Cancel disabled, Esc ignored), and a failure shows in an error `Callout` inside it. Cancel returns focus to the button that asked; after the removal, focus goes to a status line saying what was removed. Never `window.confirm`.
- **Stat** (`ui/stat.tsx`): label (Label size, `fg-3`), value (mono, Title size by default; Heading size on the Event page's strip, which yields to Venues' verdict, and in dense panels), an optional note and an extra beside the value (a 24h change). A value that is not usable ("—") is `fg-3`. Several sit in one `Panel` split by vertical hairlines.
- **Fold** (`ui/collapsible.tsx`): a `Panel` whose header is a button (Heading-size title, faint meta, a chevron that turns), on Radix Collapsible. Replaces `<details>`.
- **Link type** (`LinkTypeBadge`): "Source" for Hyperliquid itself, "Identical", or amber "≈ Comparable" whose note is in a tooltip (focusable) and in sr-only text; the note's first sentence also stays visible under the venue name.
- **Order book**: one panel, Live badge in the header with the price grouping (0.001¢ / 0.01¢ / 0.1¢ / 1¢ segments, 0.001¢ = every level as sent) and the Yes/No segments, best bid / best ask / spread as `Stat`s, then bids and asks side by side, mirrored so the prices meet in the middle (Total, Size, Orders, Price | Price, Orders, Size, Total). 28px rows, mono, bid prices `up-text` and ask prices `down-text` (buy/sell), depth as a row fill in `up-soft` / `down-soft` growing outward from the middle on one scale for both sides. Every price carries the grouping's full decimals ("99.100¢" at 0.001¢, "17¢" at 1¢) so a column lines up; grouping rounds bids down and asks up, so a grouped price is never better than the orders in it. A side with fewer levels keeps 28px rows (each table sits in a stretching cell). Inside an outcome row (M3b) the panel header becomes a thin strip: Live badge left, grouping right, and the book shows the top 8 levels per side with a "Show full book (N bids, M asks)" toggle under it (M3c decision 3), so picking an outcome doesn't push the rest of the page out of view.
- **Price chart** (Event page): the line chart's rules with a volume strip under the price (bars `line-strong`, the hovered one `fg-3`), one line in `series-1`, y axis in ¢ for every market (M3 decision 2; the implied probability stays in the stat strip). The readout above shows the price, trades and volume at the crosshair or the latest.
- **Outcomes panel** (Event page, an outcome of a multi-outcome question, M3b): replaces Price history and Order book, below Venues. Header: "Outcomes", the question and its outcome count, a 1D/1W/1M/All range and the Compare menu. Then a multi-line chart (the line chart's rules, at most 3 lines, the page's outcome always on, colors stay with their outcome until it is turned off) and the outcome table. Below 660px the table scrolls sideways; an outcome's name wraps to two lines rather than truncating, so on a phone it reads whole and its mid is still in view (VA-4: it was cut to about seven characters).
- **Compare menu**: a secondary `Button` ("Compare 3") opening a checkbox menu, one item per outcome (swatch, name, Yes ask in `formatAsk`, the same number as its Yes button). Its label reads "3 of 7 selected · up to 3 · keep at least one". The page's outcome is locked on, and while 3 are on the rest are disabled; each says why in its tooltip. Choosing an item keeps the menu open.
- **Outcome table**: one grid shared by the header and every row (`minmax(0,1fr) 160px 88px 200px`), so each heading sits over what it names: Outcome over the names, "Implied prob. (mid)" (or "Price (mid)") right-aligned over the values, 24h left-aligned over the changes, Buy centered over the two buttons. Rows sort by Yes price, the unreliable books after; the question's fallback is not listed (unless it is the page's own market, then last); an unreliable price is a dash with a warning icon. Below ~700px the table scrolls sideways rather than clipping the buttons.
- **Outcome row**: chevron, swatch (series color while charted, a hollow ring when not), name over its venue marks and 24h volume (M5 extension, the owner's reference: `VenueBadge` "HL" then each venue the outcome is linked to, at Label size), price, 24h change, then Yes and No buttons. The whole row surface toggles it; the name is the keyboard button (`aria-expanded`). One row is open at a time, the page's outcome open first. Open, it has tabs "Trade Yes", "Trade No" (that side's order book) and "Chart": the outcome's own price chart with Yes (`series-1`) and No (`series-2`, 1 − Yes) on one chart, with the volume strip.
- **Venue-only rows** (M5 extension, decision 5a): participants only the linked Polymarket and Kalshi events list, in a group under Hyperliquid's rows. A hairline, then an h3 "Not on Hyperliquid · 22 on Polymarket and Kalshi" and one line saying they can't be traded in Cross (pinned left so it reads whole on a phone). Each row: chevron, a blank swatch slot, the name over its venue marks (PM, KS) and 24h volume where Polymarket gives one; the venue mid as implied probability with the venue in its tooltip and sr-only text, only on a usable book (both sides, at most 10¢ apart, the line for an unreliable Hyperliquid book), else "—" (Event critique 2026-12-10); "—" for 24h; in the Buy column the cheapest Yes ask as a venue chip ("PM Yes 24.20¢") and a compact "Open ↗". Opened: each venue's market title, Yes ask and bid, close time UTC then local, and "Open on …". Sorted by the mid shown; six shown, then "Show all 22". Not charted, not in the Compare menu; a team on both venues is one row. The header count adds "· 22 more on Polymarket and Kalshi". Hidden on a settled question.
- **Yes/No buttons** (outcome rows): 96px wide, "Yes 17.9¢" / "No 82.1¢" with each side's ask. Yes is `up-soft` with `up-text`, No `down-soft` with `down-text` (buy/sell); the side the ticket is on is filled (`up` / `down` with `primary-foreground`, `aria-pressed`). Each is labelled with its outcome for screen readers ("Buy No on Kansas City Chiefs, 90.7¢"). Pressing one on another outcome makes it the page's outcome: header, stats, Venues, ticket and URL follow, while the chart, table and scroll position stay put.
- **Rules preview**: the first 6 lines (120px) with a fade to transparent, then "Show full rules" / "Show less" (`aria-expanded`); shown only when the text is longer than that. Screen readers always get the whole text.
- **Lookalike warning**: an amber `Callout` ("Similar markets, different rules") right under the stat strip, not at the bottom. One entry per lookalike: venue and market id in mono, an "Open" link (a `MarketLink`), and a list of what differs, the other market's value first and "this market: …" after it.
- **Network indicator**: always in the header, impossible to miss. Testnet is an amber badge; mainnet gets its own unmistakable treatment.
- **Safeguards** (`ticket/TicketSafeguards.tsx`, in both tickets): a "Safeguards" heading with the `NetworkBadge`, then label/value lines: Order cap "Buys up to 900 USDC", Price band "Fills at most 5¢ past the best price", Minimum "1 USDC per order", Trading key "Expires 03:59:51 UTC (9:59:51 PM), 6h 20m left" (amber with no wallet, no key, or under an hour left). The values come from `features/trading/ticket.ts`, which enforces them (M4 decision 1b: 900 USDC and ±0.05 on testnet), so the words cannot drift from the checks. Never in a tooltip.
- **Event ticket** (`event/TradePanel.tsx`, sticky in the right rail, M4 decision 2b): a `Panel` titled "Hyperliquid ticket" with a Buy / Sell segment (Sell disabled, "soon"); no venue tabs, since Venues compares venues. The outcome's name for a question outcome, then the Yes/No pair as 48px buttons with each side's ask (`formatAsk`, "—" on a book with no reliable price, the time that side was read in the title, from the walk for the priced side), the contracts `Input`, the warnings Venues gives for the same row (unreliable book, high slippage, a partial fill) in one warn `Callout`, then the estimate as label/value rows (avg fill, cost now, fee if it wins, break-even in ¢) with its book time under it, and last, under a hairline, "Payout if Yes" (the chosen side) in Title-size mono `up-text` (the owner's call: the one number a buyer reads first, in buy green), and a plain line when another venue breaks even lower, ending in a "See Venues" link that moves focus to the Venues heading (V-F11; it said "See Compare venues" after the rename). An invalid size says "Enter a number of contracts between 1 and 1,000,000." instead of numbers; while the estimate is for another size (debounce, request) it dims to `opacity-stale` and names the requested and displayed sizes. On a side or outcome change the ticket and Venues show their loading states until the estimate matches both (`estimateForSide` in `event/latestAsk.ts`, M8). "Trade on Testnet" (primary, 36px) opens Portfolio's ticket; a muted line says mainnet orders aren't built and testnet outcomes are their own set. Safeguards last. Settled: the side buttons go and a line says there is nothing to buy. "Skip to ticket" (the second skip link, on Event pages) and Compare's "Ticket" action move focus into it; that action is primary only when Hyperliquid is the cheapest fill (secondary on a dearer row or a book with no reliable price).
- **Portfolio tables** (`components/portfolio/`, M6 decision 4a): `Table`s that scroll sideways inside their panel on a narrow window, except Positions, which below 640px is a stacked list (PF-1): name, side and contracts beside Sell, then Value and PnL as label-over-number pairs, then "Avg entry · Mark · Cost" in one `fg-3` line; a ghost "Value ↓" button over the list keeps the sort. Every number has its own column: prices in ¢ to two decimals, dollars to the cent with a real minus sign, PnL signed and in up/down colors with its ROE under it; the 3- and 5-decimal values Hyperliquid sends are in each cell's tooltip (`priceCents`, `usd`, `percent`, `tone` in `portfolio/format.ts`). **Positions**: Outcome (name, then the side as a neutral `Badge`, contracts, and "N on hold for open sells"), Avg entry, Mark, Cost, Value (the one sort, `aria-sort`, largest first), PnL, then a secondary Sell in `down-text` (disabled, with a title saying why, when every contract is on hold). **Open orders**: Outcome, Order (Buy/Sell side as an up/down `Badge`, "Limit"), Limit, Filled / size, Value (limit × contracts still open), Placed (UTC then local), Cancel. Cancel is one click (decision 3a): the row's button says "Canceling…", then "Canceled", or a `down-text` line under the row says why not; screen readers hear each result from one status line, and an order that left the list keeps a "Canceled: …" line under the table. **Trade history**: Time, Outcome, Trade (Buy/Sell badge, Taker or Maker), Price, Contracts, Value, Fee, Closed PnL (signed, up/down; "—" for an opening fill). **Order history**: Time, Outcome, Order (badge, "Limit · GTC"), Limit, Filled / size, Status (`Badge`: open `selected`, rejected `down`, the rest neutral), Order ID. Times are mono, UTC on top and local under it.
- **AddressChip** (`AddressChip.tsx`, M7 decision 5): the short address in mono (a link to the dashboard where there is one, full address in its title), then two ghost icon buttons with tooltips: Copy (a check in `up-text` for 1.5s, announced) and Open in Hyperliquid explorer (new tab). In table rows (`quiet`) the icons appear on row hover or focus and stay in the tab order.
- **StatStrip** (`ui/stat-strip.tsx`, M7): the M6 stat strip shared: `Stat`s in one `Panel` split by 1px hairlines, four across from 1024px, two by two below.
- **Sell / Close all** (`portfolio/SellDialog.tsx`, decision 2a): a `Dialog` titled "Sell position" or "Close N positions", "A market sell of what is available, at the bids." Then the books' time ("Books as of 21:39:51 UTC (3:39:51 PM)") with Refresh, the Slippage (−) `Input` (empty until the trader types one; "Use −0.05" fills the suggestion; a hint says slippage only caps how far below the best bid), and the orders in words, one per line: "Sell 200 No · France — …", then "No worse than 69.00¢ · the book fills 200 at about 72.80¢ · receives at least $138.00 before fees", or the check's reason (muted until a slippage is typed, then `down-text`). Cancel (secondary, focused first) and "Sell N on Testnet" (the `sell` button). What it signs is unchanged from 29.1: an IOC limit sell of the available contracts at best bid − slippage, through `checkTicket`, from the books fetched when it opened and held until Refresh. The results replace the list (`role="status"`) and Done takes focus. Each result line leads with a `Badge` saying what happened (PF-2, `portfolio/sellResult.ts`, read from the order result's kind, not its text): Sold `up`, Partly sold `warn`, Resting `selected`, Not sold `down` (Hyperliquid refused), Not confirmed `warn` (something else failed; the order may have landed), Not sent neutral (no trading key); then the outcome and side, then Hyperliquid's answer in words.
- **Testnet ticket** (`OrderTicket.tsx`, Portfolio's "Place a Testnet order" fold, decision 4a): search over testnet outcomes (an ARIA combobox: ↑/↓ move the highlighted result, Enter picks, Esc closes; focus stays in the box), then the outcome, three `SegmentedControl`s (side, Buy/Sell, Limit/Market), the side's best bid and ask as links in ¢ that fill the price, labelled `Input`s (price typed as the decimal that is signed, with its ¢ under it; slippage and worst price for market orders; contracts; GTC/IOC), available / held / order value, errors in an error `Callout` with a list, notes in an info `Callout`, the exact signed action in a fold, then "Review order" (primary). Review shows the order in words on an amber panel ("Buy 100 Yes at 0.41 (41.00¢), good till canceled (GTC). Order value 41.00 USDC.") under its outcome and network, with "Send to Testnet" (buy green or sell red, 36px) and Back. Focus moves into the confirmation on Review, back to Review on Back, and to the result after Send. Safeguards sit beside the form.
- **Venue comparison**: each venue's price, link-type badge and cost to buy N contracts side by side, with a Signal Blue outline and a "Cheapest" badge for a ranked winner. The lowest displayed full-size break-even uses 16px semibold `primary-text` even if only one venue quotes. Other break-evens use 13px medium. Keep unreliable books muted. Every column is per $1 contract except Cost now and Filled: best ask, avg fill, slippage, fee now, fee if wins (Hyperliquid's settlement fee), and break-even = (avg fill + fee now) ÷ (1 − fee if wins), the backend's figure and the one "cheapest" ranks by. The formula is a "?" `HelpTip` beside the verdict's "break-even per $1 contract" (on the Break-even column head when there is no lead), and the estimate's assumptions are a "?" beside the panel's subtitle (owner's call after M4: both were footnotes); the dollar fee totals and each venue's fee rule are in the fee tooltips. Never "all-in" for a figure that isn't a sum (critique E-F3, owner's call 2026-12-07). Under each venue name its book time ("Book 21:37:14 UTC (3:37:14 PM)", `fg-3`; amber with " · old" when over a minute old, said in full in its title and to screen readers; it wraps between UTC and local, never inside either). A Hyperliquid book with no reliable price is left out of "cheapest": its row says so with a warning mark, its break-even is muted, and the verdict's sentence turns `warn-text` with a warning mark and says what a fill there would average. Slippage is amber (`warn-text`, with a tooltip saying why) when it is at least 1¢ or at least 10% of the best ask (`isHighSlippage` in `event/venueRows.ts`, M3d decision 4); when the verdict's venue is one of those, the verdict adds "Filling 500 walks the book from 7.69¢ to a 9.66¢ average." **The verdict leads the panel** (critique E-F5): unboxed, on a hairline above the table, a Label line ("Cheapest for 500 Yes", "Only venue quoting 500 Yes", or "Fills all 500 Yes" when Hyperliquid's book is unreliable), then the venue badge and name with its break-even in Title-size mono (`primary-text` when it is the table's cheapest row) and "break-even per $1 contract", then one Body sentence on why (what it saves against Hyperliquid or the next cheapest, a high-slippage walk, the lowest-ask trap). No lead when no venue fills the whole size; the sentence says so (`event/venueVerdict.ts`). Every row has an equal action (M5 decision 3b, so the panel never nudges toward one venue): Hyperliquid's "Ticket" moves focus into the ticket, and another venue's "Open ↗" (`VenueSiteLink`, compact) opens that market on the venue's site; either is primary only on the cheapest row. With no linked venue, the verdict's sentence asks the trader to link one, and the "Find on …" rows below do it. Quick sizes are a `SegmentedControl` (none selected for a typed size) beside the contracts `Input`.
- **Venues** (the comparison, renamed from "Venues", M5 extension decision 4a): the venue links live in it, one row per venue, and the bottom "Venue links" fold is gone. A linked venue's row shows, under its name, the other market's title (one line, full title in the tooltip) and its book time: three lines at most (V-F8, 2026-12-11). The link's note is on its Comparable badge (tooltip and sr-only text). The Match column holds the `LinkTypeBadge` and, beside it, a ghost icon button "More for the Kalshi link" (`DropdownMenu`: "Review link…" for an auto link, then "Remove link…"); focus comes back to that button when the dialog or sheet closes. Under the badge, an amber two-word `CloseGapNote` ("⚠ Closes 39d late", or "early") when the market closes far from this one; it is a tab stop whose tooltip and sr-only text give the sentence and the date it measured. A venue with no link is a row too: name, "Not linked: no Polymarket market is compared for this outcome." under it, and a secondary "Find on Polymarket" in the Match column (both stay in view when a phone scrolls the table sideways), which opens the linking sheet on that venue. Fitting: every column head is on one line (owner, 2026-12-11), without the Label tracking (the one exception), cells sit 8px apart, and a venue's name row wraps its Cheapest badge under the name when space is short, so every column fits a 1280px window; narrower than that the table keeps 820px (the Venue column at least 176px, so names and titles stay readable on a phone, VA-4) and scrolls sideways inside the panel rather than clipping its actions. A failed links request is an error `Callout` with Try again above the table; the last removal's `role="status"` line sits under it. A settled market keeps the list view (`ElsewhereSection.tsx`, in a "Venues" panel where the comparison would be): each link's badge, title, last read and close times, note, "Open on Kalshi ↗" and "Remove link", no prices and no tools.
- **Auto-matched badge** (`LinkTypeBadge` with `source="auto"`, M5 extension decision 1a): neutral, dashed `line-strong` border, "Auto-matched", its tooltip "Matched automatically on team names and dates. No one has compared the rules yet." (also sr-only text). An auto link is always Comparable underneath; the verdict adds "Review the link" when its venue is the cheapest, the assumptions line says auto links count, and Discover's venue chip tooltip adds "auto-matched, rules not reviewed". **Review** opens the linking sheet on that link: an info `Callout` on what was matched, the outcome pairing, "Open on …", the close-date note, both rule texts side by side and the confirm form, whose button reads "Save review of the Kalshi link" (PATCH; the link becomes a person's). Removing an auto link records a rejection, and the dialog says it won't be matched again but can still be linked by hand.
- **Linking sheet** (`links/LinkingSheet.tsx`, M5): a `Sheet` titled "Link {outcome} to another venue", with Suggested / Paste a market as a `SegmentedControl` in its header when suggestions apply. Suggested: per venue, a heading (badge, the venue's event, "Open on …"), a `Table` pairing this question's outcomes with that venue's markets and asks in ¢, the outcomes with no equivalent, then the rules and the confirm form. Every tool says what a link compares, side for side (critique F1): the backend prices Hyperliquid's first side against the venue market's first outcome (its Yes) and the second against the other, so Suggested says "Each row compares Hyperliquid's Yes on that outcome with Yes on the Polymarket market beside it" and Paste a market says "Hyperliquid's ATL is compared with Yes on '…' (Polymarket), and DET with that market's other side" (`hyperliquidSides`). The close-date check (critique F2, `closeGap` in `links/linking.ts`) flags a venue market that closes more than a day before this market's event, more than 30 days after it, or (with no event time) more than 14 days after its resolve-by: an amber line on the result or link (in Venues it names the date it measured, Event critique 2026-12-10), an amber `Callout` in the confirm step with both times, and Identical unavailable with the reason on its card. Paste a market: venue segments, a labelled `Input` with its hint as helper text and "Look up", then the results as a radio list, open markets first (title; side, ask in ¢, close time UTC then local; a closed one muted and marked "Closed" in `warn-text`, with a warn `Callout` once picked), and once one is picked the confirm step scrolls into view: a sentence naming both sides of the link, the rules and the confirm form. Both rule texts sit side by side (`links/RulesCompare.tsx`: "This market" and the venue's, each a scrolling `bg-sunk` well, max 288px; stacked on a phone). A venue this outcome is already linked to gets an info `Callout` in place of the form. Loading is a skeleton with a line saying what is searched; errors are an error `Callout` with Try again.
- **Link confirm form** (`LinkConfirmForm.tsx`): "How do the rules compare?" as two radio cards (Comparable: same in the normal case, different at the edges; Identical: same payout in every scenario), the selected one `primary-soft` with a `primary-line` border; a labelled note (required for Comparable) whose hint turns `down-text` with `role="alert"` and the field `aria-invalid` when Confirm is pressed without one; the button names the exact write ("Confirm 3 links on Polymarket") and says "Saving…" while pending. Confirm with no note focuses the note. Success replaces the form with an info `Callout` (focused) saying what was linked and that Venues now includes it, and the panel keeps showing it rather than "Already linked"; a refused write is an error `Callout` titled "Nothing saved" with the reason (fixture mode refuses every write).
- **Venue site link** (`links/VenueSiteLink.tsx`, M5 decision 3b): "Open on Polymarket" with the external-link icon, `target="_blank"`, `rel="noopener noreferrer"`, accessible name "Open on Polymarket (new tab)". In a table row that already names the venue it shows just "Open ↗". Built from the `url` the backend sends with each quote (Polymarket: `/event/{event slug}/{market slug}`; Kalshi: `/markets/{series}/{series}/{event}`); no link when there is none, and none unless it is https to polymarket.com or kalshi.com (`safeVenueUrl`). In Venues a linked venue with no page says "No link" (`fg-4`).
- **Featured comparison (Discover)**. From open, filtered binary outcomes with an ask on Hyperliquid and a linked ask, select by 24h volume, missing volumes last, then stable ID. Keep that ID across polls while eligible. Reconsider on filter change. Pair the outcome, event, 24h volume, HIP-4 deployer, close and Open market link with a category illustration or local asset mark. Request just the visible estimate for 500 first-side contracts using Event’s query. Open the exact Event without pre-filling a ticket.
  - In Crypto, Econ and Tradfi, prefer an outcome with asks on both Hyperliquid and a linked venue. Otherwise prefer one with a usable Hyperliquid ask, then an open binary outcome without a reliable ask. Use the same volume and ID order within each group. Label missing links and distinguish a failed link lookup. If a single-venue estimate fails, show the timestamped list ask when available and offer a retry. Never derive a fill or a ranking from that ask.
  - Keep the large market artwork in the Signal Blue palette. Fit every asset image into the inner circle, preserve contrast across opaque and transparent artwork and fall back to the initial when the image fails. Small asset icons and venue logos retain their own colors.
  - Keep Hyperliquid, Polymarket and Kalshi in order where linked. Align execution asks, average fills, cost now and break-even on the right. Show book times under venue names, UTC then local. Mark comparable rules and expose settlement notes on hover and focus.
  - Rank full fills by unrounded break-even against the next eligible venue. Use 16px semibold Signal Blue (`primary-text`) for the lowest displayed full-size break-even across all venues, including a sole quote or prices tied at displayed precision. Keep other values in 13px medium, aligned to the same right edge. The visual minimum can include old books and unreviewed links. State the reason when ranking is unavailable. A ranked result requires Hyperliquid and at least one reviewed linked venue. Exclude missing or invalid times, future or over-60-second books, unreliable spreads, missing quotes, failed rows and automatic matches. Show filled size on partials and omit their full cost. A failed refresh or stale snapshot pauses ranking. Keep raw ask gaps separate.
- **Featured charts (Discover)**. Show one of the five busiest entries in the current tab and filters, paged by hand ("‹ 2 / 5 ›", buttons plus ←/→ when focused), never auto-rotating. Only the chart view leaves those entries out of the list below. A click anywhere on it opens its lead outcome, except on its own controls (pager, range switch, outcome rows, which do their own thing); for the keyboard, the title is its one link. Header: title (opens the market), a meta line and the same flags row as the market rows (`MarketFlags`, M3d: the most prominent price on Discover carries the same warnings); body: an outcome table (swatch, name, "Best ask" = the cheapest Yes ask across linked venues as an `AskValue`, "Pays" = 1 ÷ ask before fees, 24h change) beside a multi-line chart with a 1D/1W/1M segmented control captioned "Hyperliquid price" (the chart is Hyperliquid's; the column may not be). Title and outcome rows are `MarketLink`s. Hidden on error or when nothing qualifies, so the table's own state speaks; a skeleton shaped like it while loading.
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
- Don't change behavior in `src/features/`, `src/api/`, `src/hooks/`, `src/types/` or `src/utils/`. A new derived value goes in a small pure function next to the component (or ask first).
- Don't weaken trading safeguards, move the agent key out of sessionStorage, or send a private key to the backend.
- Don't add Next.js, Redux or another state library; ask before adding any dependency not already approved.

## M9 direction and production scope

The owner selected C’s composition, A’s numerical alignment and B’s recognizable markets from the [desktop exploration](frontend/explorations/m9/README.md). [M10](frontend/ROADMAP_M10.md) applies that choice to the production shell, shared controls, tables and search. [M11](frontend/ROADMAP_M11.md) applies it to Discover. The fixed-size comparison is read-only. Event, the ticket and supporting page sketches remain proposals.
