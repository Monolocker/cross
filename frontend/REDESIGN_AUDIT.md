# Redesign audit (Milestone 0)

**December 18, 2026 · M14.4.** [Current closeout results and manual checklist](M14_REVIEW.md) · [Decision history](ROADMAP_M14.md) · [Remaining evidence](OPEN_FINDINGS.md). The redesign is ready for owner review. The visual suite now covers 128 states at two widths, including both wallet picker states. Earlier migration and font references are historical. The current design uses the system UI face with tabular figures.

Snapshot of the frontend at commit `aebb183` ("clean up dead components…"), written before any visual change. It lists every component, the CSS it depends on, the UI primitives it builds by hand, and how it migrates to Tailwind v4 + shadcn/ui. The rules the migration follows are in [../DESIGN.md](../DESIGN.md); product truth is in [../PRODUCT.md](../PRODUCT.md).

**M14 implemented (2026-12-15).** [Review and remaining evidence](M14_REVIEW.md). Sections 1–4 describe the migration starting point, with later component updates marked by milestone. The current theme is in [section 5](#5-tailwind--shadcn-setup-done-in-m0). [Section 8](#8-migration-plan-proposed-order) records the completed milestones.

## 1. Where things stood at M0

A first dark redesign already landed (commits `581bced` … `aebb183`): every page uses the dark tokens in `src/styles/app.css`, and the old light components are re-tinted with `.legacy-dark` overrides. So the app is not light-themed any more, but the jank the brief describes is real:

| Problem | Evidence |
|---|---|
| Two stylesheets fighting | `src/index.css` (1,344 lines, old light theme: Arial, 49 unique hex colors, rem sizes) loads first; `src/styles/app.css` (2,615 lines, dark tokens) loads second and overrides it. 119 `.legacy-dark …` rules exist only to re-color index.css. |
| Shared class names defined twice | 115 of index.css's 161 class names are styled again in app.css (most through `.legacy-dark`) (e.g. `side-toggle-button`, `detail-note`, `book-table`, `price-chart-*`, `order-ticket-*`, `account-table`, `wallet-*`). Which rule wins depends on load order and specificity. |
| No type scale | 21 distinct font sizes: 12px ×34, 13px ×25, 11px ×22, 0.85rem ×18, 0.9rem ×12, 0.8rem ×11, 14px ×8, 15px ×5, 0.75rem ×5, 16px ×2, and 10, 18, 20, 24, 26, 28px, 1.75rem, 0.8em once each. |
| No radius scale | 12 distinct radii: 3, 4, 5, 6, 7, 8, 9px, 50%, 999px, `--radius` (12px), `--radius-sm` (8px), 0. |
| No shared primitives | ~14 button classes, 4 tab/segment systems, 6 table systems, ~14 notice/callout classes and ~12 badge classes (section 4). |
| Desktop-only | 2 media queries (both `max-width: 800px`, in index.css). At 390px the page overflows to 837px wide and the Discover table collapses to a sliver (see `tests/screenshots/baseline/*@390.png`). The owner prefers desktop-only for now. |
| Hand-rolled routing | `App.tsx` keeps the view in React state and listens to `popstate`. Only `?market=` and `?trader=&window=` are in the URL; Portfolio, Leaderboard, Deployers and Settings have no URL, so refresh or a shared link always lands on Discover (section 6). |
| No keyboard layer | No "/" to focus search, no Esc handling, no arrow-key table navigation anywhere. |
| Copy rule broken once | `event/EventPage.tsx:224` labels the price "Market-implied chance" (the rule is "implied probability"). |

Good things to keep: the token set in app.css is coherent and passes AA almost everywhere (section 7), every number already uses JetBrains Mono, tables already right-align numbers, book-quality, live/stale, lookalike and identical/comparable treatments all exist, and loading skeletons exist on Discover, Leaderboard and Deployers.

## 2. Stylesheets

### src/index.css (old light theme, 1,344 lines)
Styles the components that predate the dark redesign: market metadata, `detail-*`, `side-toggle*`, order book (`book-*`, `depth-cell`, `live-*`), price chart (`price-chart-*`), `elsewhere-*`, `lookalike-*`, `suggestion*`, `lookup-*`, feed strip internals (`feed-row`, `feed-track`, `feed-viewport`, the scroll animation), `order-ticket-*`, `trading-key-*`, `wallet-*`, `account-*`, `close-panel-*`, `leaderboard-*`, `trader-*`, `time-utc`/`time-local`. Arial body font and a light `body` background (overridden by app.css).

### src/styles/app.css (dark redesign, 2,615 lines)
| Lines | Section |
|---|---|
| 1–60 | Tokens (`:root`): surfaces, lines, text-1…4, accent, up/down/warn, venue colors, fonts, radii, page width |
| 61–116 | Base: body, focus ring, `.muted` `.small` `.mono` `.num` `.up` `.down` `.warn` `.visually-hidden` |
| 117–398 | Shell: header, nav, search, wallet, feed strip |
| 399–712 | Page frame and shared pieces: `page`, `page-head`, `card*`, `button*`, `icon-button`, `link-button`, `pill`, `tag`, `chip*`, `segmented*`, `tabs`/`tab`, `callout*`, `stat*`, `kv`, `fold*`, `breadcrumb*`, `skeleton*` |
| 713–1163 | Discover: filters, the market table (`dt-*`), loading, rail |
| 1164–1711 | Event page: header, grid, sticky ticket, venue comparison (`vc-*`), ticket (`outcome*`, `trade-*`), folded sections |
| 1712–1986 | `.legacy-dark` re-tints for PriceChart, OrderBookPanel, LookalikesSection, ElsewhereSection and its linking panels |
| 1987–2488 | Portfolio, Leaderboard, Deployers, positions/orders/history tables, ClosePanel, OrderTicket, TraderAddress, TraderActivity, TraderPnlChart |
| 2489–2615 | Settings |

### src/styles/tailwind.css (new in M0)
Tailwind's theme and utilities in cascade layers, `tw-animate-css`, and an `@theme inline` block that maps every app.css token into Tailwind names (section 5). Tailwind's default palette, radii, type sizes and fonts are removed, so only our tokens exist as utilities.

## 3. Component inventory

Legend for CSS columns: **old** = classes defined only in index.css; **both** = defined in index.css and redefined in app.css; **new** = app.css only. "Primitives" lists what the component builds by hand that a shared component should own. "Target" is the milestone and shared primitives it moves to (milestones as proposed in section 8).

### Shell
| Component | Lines | Renders | CSS | Primitives built by hand | Target |
|---|---|---|---|---|---|
| `App.tsx` | 267 | View state, URL sync (popstate), page switch, "Loading market…" / "Market unavailable" state | new: `shell*`, `page`, `card`, `empty-state`, `button--secondary` | page frame, empty state, button | M1: shell layout, router decision, `EmptyState` |
| `AppHeader.tsx` | 81 | Brand, nav (4 pages), search, testnet pill, wallet, settings icon | new: `shell-*`, `pill--warn`, `icon-button` | nav links, icon button, pill | M1: primary nav (Discover, Portfolio) + secondary menu (Leaderboard, Deployers, Settings), `NetworkBadge`, shadcn `DropdownMenu` |
| `NavSearch.tsx` | 92 | Search input + result popover | both: `nav-search*` | input, popover list, no keyboard nav | M1: shadcn `Command`/`Popover`, "/" shortcut, arrow keys, Esc |
| `WalletButton.tsx` | 80 | Connect / account / picker | old: `wallet-icon`; both: `wallet-*` | buttons ×5, popover picker | M1: `Button`, `DropdownMenu` |
| `FeedTicker.tsx` | 157 | Auto-scrolling feed strip, pauses on hover | old: `feed-row`, `feed-track`, `feed-viewport` (+ animation); both: `feed-*` | none (keep as is) | M1: restyle only; behavior unchanged |

### Discover
| Component | Lines | Renders | CSS | Primitives built by hand | Target |
|---|---|---|---|---|---|
| `discover/DiscoverPage.tsx` | 389 | Tabs (All, Price gaps, Watchlist), category chips, deployer/closes/sort selects, table, rail (price gaps, movers) | new: `filter-bar`, `chip*`, `select-field*`, `tabs`, `discover-*`, `rail-*`, `skeleton*`, `notice` | tabs ×2, chips, selects ×5, skeletons, notices | M2: `Tabs`, `FilterChip`, `Select`, active-filter chips, `Skeleton` |
| `discover/DiscoverTable.tsx` | 294 | Market table grouped by question, best-venue cell, gap badge, venue chips, "Show all" | new: `dt*`, `venue-chip*`, `tag--warn`, `gap`, `rules`; both: `num` | table, row buttons, tags | M2: shared `DataTable` (sticky header, sorting, arrow keys), `VenueBadge`, `GapBadge` |
| `ChangeBadge.tsx` | 17 | "+5.4 pts" up/down | both: `change-badge`; new: `up`/`down` | badge | M2: `Badge` variant |

### Event page
| Component | Lines | Renders | CSS | Primitives built by hand | Target |
|---|---|---|---|---|---|
| `event/EventPage.tsx` | 390 | Breadcrumb, header, meta chips, stat strip, venue comparison, chart, book, rules/spec/links folds, ticket rail, "About this market" | new: `ev-*`, `breadcrumb*`, `meta-chip*`, `stat*`, `kv*`, `fold*`, `callout--warn`, `card*`, `legacy-dark` | buttons ×3, folds (details), stat strip, chips | M3: page grid (main + sticky rail), `Stat`, `Collapsible`, `Badge`; fix "Market-implied chance" → "implied probability" M12 shares side and size across the workspace, pairs depth with history and separates settlement. |
| `event/VenueComparison.tsx` | 267 | Venue rows: price, match badge, cost to buy N, size presets, cheapest highlight | new: `vc-*`, `match--*`, `venue-badge`, `best-badge`, `segmented*`, `inline-field`, `side-pill`, `verdict`; both: `num` | table, segmented control, input, badges ×7, button | M3: `DataTable`, `SegmentedControl`, `Input`, `LinkTypeBadge`, `VenueBadge`, cheapest highlight M12 sorts full break-evens ascending, separates inspection from ranking and exposes settlement differences on hover and focus. |
| `event/TradePanel.tsx` | 161 | Venue tabs (HL / PM soon / KS soon), Buy/Sell tabs, outcome buttons, contracts input, summary, "Mainnet orders not enabled yet", "Open the testnet ticket" | new: `trade-tab*`, `outcome*`, `segmented--full`, `stacked-field`, `summary`, `callout--*`, `button--primary/block` | tabs ×4, outcome buttons, input, button ×5 | M4 (done): `Panel`, `Input`, `Button`, `Callout`, `TicketSafeguards`; no venue tabs, no team colors M12 groups side, size, payout and the Testnet handoff in one Buy ticket with indicative limits below it. |
| `PriceChart.tsx` | 310 | Hand-built SVG price + volume chart, range toggle, hover readout | old: `price-chart`, `side-toggle`; both: `price-chart-*`, `detail-*`, `side-toggle-button*` | toggle group, readout | M3: restyle SVG with tokens, `SegmentedControl` for ranges |
| `OrderBookPanel.tsx` | 314 | Snapshot then live socket book, side toggle, live badge, best bid/ask/spread, depth bars | old: `book-side`, `book-summary`, `depth-cell`, `live-dot`, `order-book-body*`, `side-toggle`; both: `book-table`, `live-*`, `market-metadata`, `order-book`, `detail-*` | table ×2, toggle, live badge, stats | M3: `DataTable` (dense), `SegmentedControl`, `LiveBadge`, `Stat`; depth bars kept (`--depth`) |
| `BookQualityNote.tsx` | 43 | Wide spread hint / unreliable warning | both: `book-note*` | notice | M3: `BookQuality` badge + note (tight / wide / unreliable treatments kept) |
| `TimeValue.tsx` | 25 | UTC + local time | old: `time-utc`; both: `time-local` | none | M1: restyle only |
| `LookalikesSection.tsx` | 58 | Similar markets with differing rules | old: `lookalike-header/list`; both: `lookalike*`, `detail-*`, `side-toggle-button` | button, list | M3c (done): warn `Callout` under the stat strip. M5: copy names the source ("Hyperliquid", "Deployer xyz") through `lookalikeSource` in `links/linking.ts` (E-F38) |
| `ElsewhereSection.tsx` | 209 | Venue links list (settled markets only since the M5 extension), remove | old: `elsewhere-*`, `match-badge`, `side-toggle`; both: `elsewhere-*`, `detail-*`, `section-heading` | buttons ×3, badges, panel | M5 (done): management list on the design system, no prices (decision 2a); "Open on …" (`VenueSiteLink`, backend `url`, decision 3b); remove through `ConfirmDialog` (4a); tools open the `LinkingSheet` (1a) |
| `SuggestionsPanel.tsx` | 140 | Candidate matches per venue with rules | old: `elsewhere-header`, `suggestion-rules`; both: `suggestion*` | table, buttons, panel | M5 (done): in the `LinkingSheet`; `Table` of outcome pairs with asks in ¢, `RulesCompare`, already-linked `Callout`, skeleton/error/empty states |
| `ManualLinkPanel.tsx` | 160 | Paste a market, look it up, confirm | old: `lookup-*`, `side-toggle`, `suggestion-rules`; both: `lookup-result*`, `suggestion*` | input, toggle, buttons ×3 | M5 (done): in the `LinkingSheet`; venue `SegmentedControl`, labelled `Input` with helper text, radio list of results (ask in ¢, status, closes UTC), `RulesCompare` |
| `LinkConfirmForm.tsx` | 85 | Pick identical/comparable, write note, confirm | old: `suggestion-note`; both: `suggestion-*`, `detail-note*` | radio inputs, button | M5 (done): radio cards, labelled textarea with `aria-invalid` and a visible reason, the exact write on the button, success and error `Callout`s |

### Portfolio and trading
| Component | Lines | Renders | CSS | Primitives built by hand | Target |
|---|---|---|---|---|---|
| `AccountPage.tsx` | 403 | Portfolio: stats, tabs (Positions, Open orders, Trade history, Order history), side/market filters, testnet ticket fold | none of its own (M6) | none | M6 (done): `PageHeader`, `NetworkBadge`, `Callout`, `Stat` in one `Panel`, `Tabs` in the URL, `Select` + `ActiveFilter`, `EmptyState`, `Skeleton` M12 opens the ticket first on an Event handoff and keeps the reference separate from the draft. |
| `portfolio/PositionsTable.tsx` | 117 | Positions, Value sort, Sell | none | none | M6 (done): `Table`, `SortableHead`, `Badge`, `Tooltip`, `Button`; formats in `portfolio/format.ts` (tested) |
| `portfolio/OpenOrdersTable.tsx` | 154 | Open orders with per-row Cancel and result | none | none | M6 (done): `Table`, `Badge`, `Button`, `Callout` |
| `portfolio/HistoryTables.tsx` | 127 | Trade and order history | none | none | M6 (done): `Table`, `Badge` |
| `portfolio/SellDialog.tsx` (was `ClosePanel.tsx`) | 257 | Confirm Sell / Close All with exact orders and slippage | none | none | M6 (done): `Dialog` (new `ui/dialog.tsx`; focus on Cancel, Esc closes except while sending), `Input`, `Button`, `Callout`, `NetworkBadge`; what it signs unchanged |
| `OrderTicket.tsx` | 326 | Testnet ticket: market search, side, price, size, review, send, results | old: `order-ticket-*` (9), `trading-key-*`; both: `order-ticket-*` (12), `wallet-*` | buttons ×12, inputs ×5, select, preview | M4 (done): `Input`, `SegmentedControl`, `Button`, `Callout`, `TicketSafeguards`; max order value and price band enforced M12 gates review on a fresh successful Testnet read and current approval. The existing validator and submission path stay intact. |

### Leaderboard, Deployers, Settings
| Component | Lines | Renders | CSS | Primitives built by hand | Target |
|---|---|---|---|---|---|
| `LeaderboardPage.tsx` | 309 | Window switch, stat strip, ranked table with 24h moves and row details, rail | none of its own (M7) | none | M7 (done): `PageHeader`, `WindowSwitch`, `StatStrip`, `Table` + `SortableHead`, `AddressChip`, `Tooltip`, `Callout` with Retry, `RowsSkeleton` |
| `TraderDashboard.tsx` | 269 | Breadcrumb, header with window switch, stat strip, PnL chart beside stats, activity | none of its own (M7) | none | M7 (done): `StatStrip`, `Panel`, `Callout`, `EmptyState`, `Skeleton`, tab in the URL |
| `TraderPnlChart.tsx` | 132 | Step chart of cumulative PnL | none of its own (M7) | none | M7 (done): drawn at width like `LineChart`, round ticks (`trader/pnlAxis.ts`), keyboard readout |
| `TraderActivity.tsx` | 288 | Tabs: all, open, orders, resolved | none of its own (M7) | none | M7 (done): `Tabs`, `Table`, `Badge`, `TimeCell`, `EmptyState` |
| `AddressChip.tsx` (was `TraderAddress.tsx`) | 104 | Short address, copy, explorer link | none of its own (M7) | none | M7 (done): icon `Button`s with `Tooltip`s, quiet in rows |
| `DeployerDirectory.tsx` | 254 | Sortable deployer table, quality bar, category badges | none of its own (M7) | none | M7 (done): `StatStrip`, `Table` + `SortableHead`, `Badge`, `Tooltip` legend |
| `SettingsPage.tsx` | 157 | Wallet panel, trading key, rail | none of its own (M7) | none | M7 (done): `PageHeader`, `Panel`, `Badge`, `Button`, `Callout`, `settings/Facts.tsx` |
| `TradingKeyPanel.tsx` | 126 | Approve / check / test / forget key | none of its own (M7) | none | M7 (done): `Panel`, `Badge`, `Button`, `Callout`; expiry UTC first with time left (`settings/expiry.ts`) |

## 4. Primitives re-implemented today

| Primitive | Hand-built variants today | Replace with |
|---|---|---|
| Button | `button` (+ `--primary`, `--secondary`, `--danger`, `--sm`, `--block`, `--on`), `icon-button`, `link-button`, `side-toggle-button`, `shell-nav-link`, `breadcrumb-link`, `dt-title`, `chip`, `cat-chip`, `outcome`, `trade-tab`, `tab`, `segmented-item`, `trader-address-button`, `wallet-*`, `elsewhere-remove` | `ui/button.tsx` (shadcn, restyled): primary, secondary, ghost, buy, sell, danger, icon; sizes sm/md/lg |
| Tabs / segments | `tabs`+`tab` (Discover, Portfolio), `trade-tabs`+`trade-tab` (ticket), `segmented`+`segmented-item` (Leaderboard, Trader, VenueComparison, TradePanel), `side-toggle`+`side-toggle-button` (book, chart, Elsewhere, Lookalikes, TraderActivity, ManualLink) | `ui/tabs.tsx` (shadcn Tabs) and one `SegmentedControl` (shadcn ToggleGroup) |
| Table | `dt` (Discover, Leaderboard, Deployers), `book-table`, `account-table` (positions, orders, history), `leaderboard-table` (TraderActivity), `vc` (VenueComparison), `suggestion-pairs` | one `DataTable` on shadcn `Table`: sticky header, `aria-sort` sorting, right-aligned numeric columns, row hover, optional arrow-key row navigation, dense variant |
| Notice / callout | `callout` (+`--warn`, `--info`, `--error`, `--neutral`), `notice`, `detail-note` (+`--error`), `card-message` (+`--error`), `book-note` (+`--wide`, `--unreliable`), `rail-note` (+`--error`), `trading-key-error`, `trading-key-message`, `wallet-error`, `elsewhere-note`, `suggestion-note`, `trade-note`, `vc-note`, `vc-error` | `Callout` (info, warn, error) + `InlineError` |
| Badge / pill | `pill` (+`--warn`), `status-pill` (+`--ok`), `tag` (+`--warn`, `--accent`), `meta-chip` (+`--warn`), `match` (+`--identical`, `--comparable`, `--source`), `match-badge`, `venue-badge`, `venue-chip`, `best-badge`, `side-pill`, `change-badge`, `live-badge`, `account-badge` | shadcn `Badge` with variants: neutral, venue, link type, book quality, live/stale, warning, up/down |
| Panel | `card` (+`--padded`), `card-head`, `card-title`, `card-subtitle`, `card-footer`, `card-footnote`, `fold`, `detail-section`, `suggestions-panel`, `close-panel`, `order-ticket` | `Panel` (one level, no nesting) + shadcn `Collapsible` for folds |
| Input / select | `select-field` (+`--end`), `inline-field`, `stacked-field`, `lookup-input`, raw `<input>` in OrderTicket, ClosePanel, TradePanel, VenueComparison, LinkConfirmForm, NavSearch | shadcn `Input`, `Select`, `Label`, `RadioGroup`, `Textarea` |
| Stat | `stat`, `stat-label`, `stat-value`, `stat-note`, `stats` (+`--flush`), `kv` (+`--compact`, `--stats`), `market-metadata` | `Stat` + `KeyValue` |
| Loading | `skeleton` (+`--short`, `--wide`), `skeleton-row`, `dt-skeleton` (Discover, Leaderboard, Deployers only) | shadcn `Skeleton`, shaped per view, on every data view |
| Overlay | NavSearch result list, WalletButton picker, ClosePanel, linking panels (all inline, no Esc, no focus trap) | shadcn `Popover`, `Command`, `DropdownMenu`, `Dialog`/`Sheet` |

## 5. Tailwind + shadcn setup (done in M0)

- `tailwindcss` 4.3.5 + `@tailwindcss/vite` 4.3.5; shadcn's base dependencies `clsx` 2.1.1, `tailwind-merge` 3.7.3, `class-variance-authority` 0.7.1, `tw-animate-css` 1.4.0. No shadcn component is added in M0. M1 added `radix-ui` 1.8.1, `cmdk` 1.1.1 (shadcn's Command) and `lucide-react` 1.87.0 (icons), all pinned; the shadcn CLI also tried to install an unrelated npm package named `cn` and rewrote the `cn()` import to it, so that package was removed and every primitive was rewritten by hand against `@/lib/utils`.
- `@/…` → `src/…` in `vite.config.ts`, `tsconfig.app.json` and `tsconfig.json` (the shadcn CLI reads the latter).
- `components.json`: style new-york, CSS `src/styles/tailwind.css`, components in `src/components/ui`, utils `@/lib/utils` (`cn()`), shadcn hooks in `src/lib/hooks` (kept out of `src/hooks`, which this redesign must not change). Verified with `npx shadcn@4.24.0 add button --dry-run`.
- `tsconfig.app.json` now states `"strict": true` (the code already compiled under `--strict`).

### Current tokens (M8, unchanged through M14)

`src/main.tsx` imports only `src/styles/tailwind.css`. Its `@theme static` block emits the tokens, including those read from SVG attributes and CSS rather than utility classes. Preflight sets border-box sizing and zero margins. Tailwind scans `src/` and `index.html`, where the body classes set the defaults for both the app and Radix portals. The root font size stays at the browser default.

| Purpose | Current theme tokens | Examples |
|---|---|---|
| Surfaces and borders | `--color-bg`, `--color-surface`, `--color-raised`, `--color-line` and variants | `bg-surface`, `border-line` |
| Text | `--color-fg` through `--color-fg-4` | `text-fg-3` |
| Interactive and selected | `--color-primary` and its text, foreground, soft, tint and line variants | `bg-primary`, `outline-primary` |
| Direction and warnings | `--color-up-*`, `--color-down-*`, `--color-warn-*` | `text-up-text`, `bg-warn-soft` |
| Venues and chart marks | `--color-venue-{hl,pm,ks}` and soft variants, `--color-series-{1,2,3}` | `bg-venue-pm-soft`, `var(--color-series-1)` |
| shadcn aliases | `--color-background`, `--color-foreground`, `--color-popover`, `--color-ring` and peers reference the same palette | `bg-popover` |
| Type | `--font-sans`, `--font-mono`, `--text-{xs,sm,base,lg,xl}` with line heights | `font-mono tabular-nums`, `text-base` (13px / 20px) |
| Corners and page width | `--radius-control` (4px), `--radius-panel` (6px), `--container-page` (1440px) | `rounded-control`, `max-w-page` |
| Previous data | `--opacity-stale` (95%) with visible status text | `opacity-stale` |

### Cascade order during the migration (M0–M7)
All Tailwind CSS sits in cascade layers (`theme`, `base`, `components`, `utilities`); index.css and app.css are unlayered, and **unlayered rules beat layered ones regardless of specificity**. So a legacy class always wins over a utility on the same element. A component migrates in one step: it swaps its legacy classes for utilities/primitives, and the legacy rules it used are deleted in the same commit.

### Verification that nothing changed at M0
- Built CSS with the Tailwind import commented out has the identical hash to the pre-M0 build (`index-DieMih9v.css`).
- **Computed styles**: every element on 11 pages (Discover, five Event pages, Trader, Portfolio, Leaderboard, Deployers, Settings), compared between a no-Tailwind build and the M0 build, ignoring custom properties: **0 differences across 11,106 elements at 1440×900**. At 390×844 the only difference is a 0.016px width on the feed label on one page (font-load timing).
- Screenshots: the baseline was shot from a build byte-identical to the pre-M0 build (same `index-BRuJzeQT.js` and `index-DieMih9v.css`). The M0 build's 28 shots match it at `--threshold 8`. The only sub-threshold differences are 1–2-level channel deltas on rounded corners, which also appear between two runs of the same build.
- Tailwind's automatic source detection is limited to `src/` (`source('../')`); left on, it scanned the docs and fixture JSON and added ~3 kB of unused utilities.

### Tailwind base reset (preflight): measured in M0, on since M1
Measured by building with preflight on and diffing computed styles against the current build at 1440×900. It would change:

| Change | Where | Visible effect |
|---|---|---|
| `line-height: normal` → `1.5` on everything (~10,000 elements) | all text | every row and stat taller: Discover +1,330px (+6%), Leaderboard +326px, Event page +27 to +45px, kv lists 16→19.5px rows |
| `list-style: disc` → `none` | `ul.rail-bullets` (Settings, Leaderboard rails) | bullets disappear |
| `text-decoration: underline` → `none` | `a.trader-address-link` (100 rows) | explorer links lose their underline |
| button padding 1px 6px → 0 | `icon-button`, `<option>` | settings icon button and select options tighter |
| `<p>` / `<h2>` margins → 0; `h2` weight 700 → 400 | `p.muted`, `p.elsewhere-muted`, one `h2` | paragraphs touch neighbors; one heading loses bold |
| `svg` `display: inline` → `block`, `vertical-align: middle` | icons | icon alignment shifts |
| `appearance`, `tab-size`, `text-size-adjust` | all | none visible |

Side-by-side Settings comparison: `tests/screenshots/notes/preflight-settings.png`.

**M1:** preflight is imported (`layer(base)`). A "Preflight compatibility" block in app.css gives unmigrated components back what they relied on: `body { line-height: normal }` (migrated components set line-height through the `text-*` scale), `.empty-state h2` weight, `p.muted` / `p.elsewhere-muted` margins, `.rail-bullets` bullets, `.trader-address-link` underline. Re-measured with the same computed-style diff on 10 pages: what remains is invisible (`tab-size`, `text-size-adjust`, `appearance`, `<option>` padding, icon `vertical-align`) plus one chart svg that became `display: block` and lost its 3px inline gap. The legacy `button { font: inherit }` and `body` rules in index.css were deleted: unlayered element rules beat Tailwind utilities (they made the new buttons ignore `text-*`), and preflight already does both.

## 6. Routing

**Today.** `App.tsx` holds `view`, `selectedMarketId`, `selectedTrader`, `traderWindow` in React state, reads `?market=` and `?trader=&window=` once on load (helpers in `src/features/markets/url.ts`, `src/features/trader/url.ts`), pushes/replaces history entries by hand, and re-reads them on `popstate`. Portfolio, Leaderboard (without a trader), Deployers and Settings are not in the URL.

URLs that must keep working: `/`, `/?market=<id>`, `/?trader=<0x…>` (defaults to `window=30d`), `/?trader=<0x…>&window=<24h|7d|30d|all>`.

**Options for the shell (decided: A, with `?view=`):**

| Option | Gains | Costs |
|---|---|---|
| A. No router; extract a small typed location module next to the shell (recommended) | Every page gets a URL (e.g. `?view=portfolio`, or paths) so refresh, Back and sharing work; zero dependencies; existing `url.ts` helpers stay untouched | ~80 lines we own; no route-level code splitting or loaders (not needed for five views) |
| B. TanStack Router | Typed, validated search params (fits `?market`, `?trader`, `&window` well), route-level code splitting, devtools | New dependency and the largest bundle cost of the three; file-based routes need its Vite plugin or a hand-written route tree; more concepts for five views |
| C. React Router v7 (library mode) | Familiar, path routes, `useSearchParams` | New dependency; search params untyped; for an app this size it gives about what A gives |

Path URLs (`/portfolio`) read better than `?view=` but need an SPA fallback on whatever serves the built app (Vite dev and preview already do). With option A I would use `?view=` unless you confirm the host can fall back to `index.html`.

**M1:** option A with `?view=` is in `src/components/shell/location.ts` (tested in `location.test.ts`). `/?view=portfolio|leaderboard|deployers|settings` are new; `/`, `/?market=`, `/?trader=&window=` behave as before. Header links are real `<a href>`s (Cmd/Ctrl-click opens a new tab). Back/Forward drive the page from the URL. Closing a trader dashboard now returns to `?view=leaderboard` instead of the bare URL.

## 7. Contrast and token findings

Measured on the incumbent tokens (WCAG ratios):

- `fg`/`fg-2`/`fg-3`, `primary`, `primary-text`, `up*`, `down*`, `warn` pass AA on every surface.
- `fg-4` (#7c8492) passed on `bg` (5.05) and `surface` (4.72) but failed on `raised` (4.38) and `raised-2` (4.12). **M1: lightened to #8a92a0**: `bg` 6.07, `surface` 5.67, `raised` 5.27, `raised-2` 4.95, `primary-soft` 4.51.
- Polymarket's venue color `--pm` was the warning amber. **M1: Polymarket is cyan #5ec8e0 on #0f2a30** (7.8:1). Leaderboard rank 3 (bronze) used `--pm-soft` and now has its own value until M7.
- **M3b:** row Yes/No buttons: `up-text` on `up-soft` 8.97, `down-text` on `down-soft` 7.79, `primary-foreground` on `up` 9.74 and on `down` 6.72. The soft fills are 1.16 / 1.08 against `surface`: the label, not the edge, identifies the button. `series-2` on `surface` 5.97.
- Team colors work as fills (white on Lions #0076B6 = 4.9, white on Falcons #A71930 = 7.4) but not as text on the background (Falcons red on `bg` = 2.6).

## 8. Migration plan (proposed order)

Each step: build the shared primitives it needs in `src/components/ui/`, move the components onto them, delete the legacy CSS they no longer use, run build/lint/test, re-shoot the fixture screenshots, run the Impeccable passes, commit.

| Step | Scope | Impeccable passes |
|---|---|---|
| M1 Shell + foundations (done) | Preflight on; type scale and radii adopted; `Button`, `Badge`, `Tabs`, `SegmentedControl`, `Input`, `Panel`, `Callout`, `Skeleton`, `DropdownMenu`, `Command`; header (primary/secondary nav, network badge, wallet), search with "/", feed strip restyle, `TimeValue`; routing per section 6 | critique shell |
| M2 Discover (done) | Filters in the URL (`?tab=&category=&deployer=&closes=&sort=`); `Table` (sticky header, `aria-sort` headers for Vol 24h / 24h / Closes, roving-tabindex arrow keys), `Select`, `FilterChip` + removable active filters, `Tooltip`, `PageHeader`; `VenueBadge`, `GapBadge` (contrast steps, no hue), `ChangeValue`; rail as `Panel`s; loading, empty (per tab), error with Retry, and stale (> 60s, table dimmed to 80%) states; footer time UTC first. Discover-only legacy CSS deleted (38 rules) | critique discover, contrast, keyboard |
| M2b Discover charts (done) | Chart series tokens (3, validated), `LineChart` and `Sparkline` (hand-built SVG, `src/components/charts/`), featured panel (top 5 by 24h volume in the current view, manual pager, 1D/1W/1M, "Pays" multiple), 7d sparkline column from `GET /sparklines`; new `src/api` reads `useSparklines`, `usePriceHistories` | critique discover, contrast, keyboard |
| M2c Discover buckets (done) | Featured markets left out of the list; whole-panel click on the featured panel; category buckets of `MarketCard`s (6 per category, title links to `?category=`), Watch star on cards (existing watchlist toggle); card and table sparklines green/red by 7d direction with a fading fill; no featured panel on Price gaps | critique discover, keyboard |
| M2d Category sub-filters (done) | Sports by sport, Crypto and Tradfi by asset: chip row with sport icons and Hyperliquid coin logos (monogram fallback), counts, "+ N more"; `sport=`/`asset=` in the URL; backend `sport`/`competition` on `GET /markets` (1860b26) | keyboard, contrast |
| M3 Event page (read side) (done) | Breadcrumb links (category, sport or asset), header and stat strip on `Stat`, venue comparison on `Table` (cheapest outlined, `LinkTypeBadge`), price chart in cents with keyboard readout, mirrored order book with `LiveBadge`, rules preview (6 lines + Show full), `Fold`s for spec, question and links, About beside the rules; ~650 lines of Event-only legacy CSS and `ChangeBadge` deleted | keyboard, contrast, critique |
| M3b Event page: every outcome (done) | Outcomes panel for question outcomes (chart of up to 3 with a Compare menu, outcome table with Yes/No buttons, rows opening to both books and a Yes+No chart); picking an outcome replaces the page's outcome and URL without remounting; ticket Yes/No as buttons; Compare venues follows the side (backend `side` on `/execution`); order book price grouping and fixed decimals; "Part of a question" fold removed | keyboard, contrast, critique |
| M3c Focus and price trust (done) | Critique P0 + P1s on Discover and the Event page: visible focus rings everywhere (`focus-visible:outline-solid`) and a `focus:check` script; skip link; ticker as one roving tab stop; market titles and rows as real links (`MarketLink`); asks at 2 decimals with their venue (`AskValue`), gap/lookalike/wide flags on cards, "Best ask" in the featured table; Discover's Updated stamp beside Sort; the stat strip's as-of line, venue book times; unreliable Hyperliquid books left out of "cheapest" and shown as "No usable book"; picked-outcome confirmation, 8-level book in outcome rows; lookalike warning as a Callout under the strip (legacy `.lookalike*` CSS deleted); after the re-critique, the ticker stops at its start on keyboard focus (the focused item was off-screen) and `focus:check` also fails a focus that is out of view; questions' fallback outcomes removed from the UI (owner's request) | focus check, critique, audit |
| M3d Price age and flags (done) | The P1s left outside the ticket after the M3c re-critique: Discover says how old its asks are ("Asks as of … at the oldest" in the filter bar, each ask's check time in its tooltip; the list time moved to a tooltip); the featured panel shows the cards' flags (`MarketFlags`); the card's Watch star stays filled when any of its outcomes is watched and names them; the Event page labels its mids ("Hyperliquid mid", "Implied prob. (mid)") and the Compare menu shows asks; slippage of 1¢ or 10% is amber and the verdict says how far a fill walks the book; the book-quality note and Best No say they come from the book check, with its time | focus check, critique |
| M4 Trade tickets (done) | Max order value (900 USDC, buys) and the price band (±0.05: market slippage, limit price past the opposite best) enforced in `checkTicket` (owner-approved logic change, decision 1b); a shared Safeguards block in both tickets; the Event ticket as an honest Hyperliquid cost panel (asks on the side buttons, the comparison's warnings, break-even in ¢, book time, "Trade on Testnet" primary, Sell disabled, no venue tabs); the testnet ticket on `Input`, `SegmentedControl`, `Button` and `Callout` with the order in words at review, out of `.legacy-dark`; "Skip to ticket" and Compare's Ticket action focus the ticket; team-color rule dropped (3b); legacy ticket CSS deleted; fixture wallet stub (read-only), Portfolio in `focus:check`. After M4 (owner's priorities, 2026-12-08): Compare venues' verdict leads the page (venue and break-even in Title mono, strip at Heading size, Ticket primary only when Hyperliquid is cheapest; E-F5) and one Hyperliquid ask per side (the walk for the priced side; E-F3). Every other open finding is in `OPEN_FINDINGS.md` | focus check, critique, audit |
| M5 Venue links and linking tools (done) | Venue links fold rebuilt as a list without prices (decision 2a); linking tools in a right-hand `Sheet` with both rule texts side by side (1a); "Open on Polymarket / Kalshi" from a backend `url` on each quote, an equal action on every Compare venues row (3b); remove through a styled `ConfirmDialog` (4a); the verdict's "Link a venue" opens the sheet; lookalike copy (E-F38); fixture shots for every tool state, writes refused; the sheet in `focus:check`; legacy `elsewhere-*`, `suggestion*`, `lookup-*` CSS deleted | critique, audit |
| M5 extension: Venues, auto links, venue-only outcomes (done) | Compare venues renamed "Venues" with a row per venue (linked, auto-matched, not linked with "Find on …"), a row menu (Review, Remove) and the bottom fold removed (decision 4a); Auto-matched badge and review flow through PATCH (1a, 3a); NFL/NBA game and football auto-matching in the backend, off unless `CROSS_AUTO_LINK=1` (2b); venue marks under every outcome and a "Not on Hyperliquid" group of venue-only participants (5a); Discover chip tooltips say auto-matched; fixture shots for each state from recorded venue events, writes (now PATCH too) refused; `focus:check` covers the row menu and Find | critique, audit |
| M6 Portfolio (done) | Made-up testnet activity for the fixture wallet (1a); Sell / Close all in a centered `Dialog` with the orders in words, the book time UTC first and Refresh, the signed orders unchanged (2a); one-click Cancel with a per-row state and result (3a); Positions with each number in its own column at ¢ and $ to two decimals, exact values in tooltips (4a); the tab in the URL (5a); stats on `Stat`, filters on `Select` + `ActiveFilter`, loading skeletons, error `Callout` with Retry, empty states; legacy `account-*`, `history-*`, `close-panel-*`, `tab*`, `select-field`, `card-message*` CSS deleted (`stats`/`stat*`/`pnl*` stay for the Leaderboard); fixture shots of every state; Portfolio in `focus:check` by keyboard | critique portfolio |
| M7 Leaderboard, Trader, Deployers, Settings (done) | `WindowSwitch` (`SegmentedControl` + "since <date>", 1a); all 100 ranked rows under the sticky header (2a); plain ranks (3a); Details as one sum line (4a); **24h rank movement** (owner's request: backend `previousRank` / `movementSince`, green up and red down arrows with the places); `AddressChip` replacing TraderAddress (5a); Trader dashboard on `StatStrip`, a step `TraderPnlChart` with round ticks and keyboard readout, activity `Tabs` in the URL, prices in ¢ (6a); Settings panels with badges and the expiry UTC first plus time left, amber under an hour (7a); Deployers sortable with the quality bar on status tokens (8a); the shell header in two rows below 640px (9a, PF-5); no re-capture, made-up rank movement and the M6 fixture key for the shots (10a). Every legacy class rule is gone: `index.css` is one reset and `app.css` the tokens and `body`, for M8 to fold into `tailwind.css` | polish |
| M8 Cleanup (done) | One stylesheet with direct Tailwind tokens (1a), body utilities (2a) and `max-w-page` (3a). Both legacy stylesheets deleted. Closed five presentation findings covering stale side and window labels, unavailable Portfolio balances, network visibility and contrast. See [M8](ROADMAP_M8.md). | critique, audit, polish, focus check |
| M9 Desktop exploration (done) | [Standalone prototypes](explorations/m9/README.md). A and B stop at Discover per 1b. C covers Discover through a locked ticket and five supporting sketches. The owner selected C’s composition with A’s numerical alignment and B’s recognizable markets. No production changes in M9. | [Critique and audit](explorations/m9/REVIEW.md), fixture comparison, keyboard and recovery checks |
| M10 Shell and visual identity (done) | [Production shell](ROADMAP_M10.md) with the crossed mark, five destinations, compact feed, network and wallet. Global search pairs the outcome with its event, ID and 24h volume. Shared controls and table headings follow the selected direction. Discover ordering and the Event ticket remain intact. | M8 control, critique, audit, polish, keyboard and fixture comparisons |
| M11 Discover (done) | [Production Discover](ROADMAP_M11.md) leads with a 500-contract comparison on an eligible outcome, with featured charts one click away. Crypto, Econ and Tradfi keep both views when only Hyperliquid is available. The lead identifies the HIP-4 deployer and uses blue market artwork. Discover and Event comparisons use venue logos alongside names. The compact list keeps alternatives, watch controls and numeric alignment. Filtered coverage and the global rail now have explicit scope. | M10 control, request counts, delayed responses, keyboard, critique, audit, polish and fixture comparisons |
| M12 Event and execution (done) | [Production workspace](ROADMAP_M12.md) with one position, a shared comparison policy, explicit inspection and a Hyperliquid estimate. Event hands off an in-memory reference to a separate Testnet ticket. Expired approval, failed or old books and changed actions invalidate confirmation. | M11 control, 359 tests, keyboard, stress checks, critique and screenshot review |
| M13 Supporting workspaces (done) | [Portfolio, Leaderboard, Trader, Deployers and Settings](ROADMAP_M13.md) use the M10 shell and give each primary task its own layout. Ranking, chart and sort controls have additional keyboard checks. Approval status follows the existing expiry clock. | M12 control, 361 tests, keyboard, simulated failure and recovery, desktop comparison gallery |
| M14 Consolidation (owner review) | [Roadmap](ROADMAP_M14.md) and [verification](M14_REVIEW.md). Search state, feed and chart keyboard access, quote and link context, compact desktop widths and loading stability. Removed the unused StatStrip. |

## 9. Fixtures and visual checks (done in M0)

- `tests/fixtures/capture.mjs` saves real responses from the running backend (79 routes) into `tests/fixtures/backend/`, the testnet `spotMetaAndAssetCtxs` the ticket reads, and mainnet `l2Book` snapshots for the socket stub into `tests/fixtures/hyperliquid/`, plus `manifest.json` (route → file, chosen market ids, capture time). It never calls `POST /links` or `DELETE /links/{id}`.
- Markets captured: tight sports binary `53183` (ATL v DET), tight price `53892`, wide `49844`, unreliable `49300`, multi-outcome question 200 outcomes `1488`/`1489`, settled + linked to Kalshi and Polymarket `23276`, settled with an active Polymarket link `39901`, lookalikes `49388`; leaderboard for all four windows; top trader `0x64ff…7f38` for all four windows; deployers, feed, health, `/elsewhere`, `/testnet/outcomes`; suggestions for questions 200 and 769; Kalshi and Polymarket lookups.
- **Gap:** no *open* market had a Polymarket or Kalshi link at capture time (all 21 linked markets are settled), so the venue comparison can only be shown with Hyperliquid alone on open markets.
- **M2 re-capture:** with the owner's yes, one open market was linked through the app's own `POST /links` (link 35: outcome `1488`, Buffalo Bills in the 2027 NFL winner question, to Polymarket, comparable), so the gap badge, two-venue cells and the Price gaps tab have real data. Kalshi had no match for it. Markets that drifted were re-picked: tight price `53910`, wide `53907`, unreliable `58047`. No open market has lookalikes at this capture (`49388` settled). 28 unreferenced fixture files were removed and the baseline was re-shot from M1 code against the new fixtures. M2 adds Discover shots for the Price gaps tab, a filtered view, an empty watchlist, loading, error and stale (21 views in all).
- **M2b re-capture:** brings in Kalshi link 36 (outcome `1488` ↔ `KXSB-27-BUF`), so `1488` compares three venues. Re-picked for drift: tight price `53902`, wide `53915`, unreliable `58157`, lookalikes `58790`. `capture.mjs` also saves 1w candles for the outcomes the featured panel can show (top entries overall, Sports and the other screenshot filters; 1d/1w/1m for the busiest), the `/sparklines?range=7d` response, and has an `--add <path>` mode that merges one route into the manifest. 137 routes; 26 unreferenced files removed; baseline re-shot from M2 code first. M2b adds shots for featured page 3, featured chart error and not-enough-history (24 views). M2c adds filtered buckets and a category page (26 views); its baseline is the M2b commit.
- **M3:** no re-capture (M2d's is a day old). New shots: `event-loading`, `event-chart-error`, `event-rules-expanded`. The book's reconnecting state is checked by a one-off script, not a baseline shot: a page-level WebSocket route cannot be removed between shots, so it would close the socket for every later shot. Baseline re-shot from M3 code (66 shots).
- **M3b:** `capture.mjs` now also captures every outcome of `multiOutcome`'s question (detail, links, elsewhere, all four ranges, both books, both-side estimates) and their socket books. Added on 2026-12-05 with `--add`, a day after the main capture; their capture-time fields (`fetchedAt`, `bookTime`, `checkedAt`, candle times by whole intervals) were moved back to the frozen clock so nothing reads as later than "now". Socket books for the new outcomes are built from their backend book fixtures. The shot script resets the scroll before a full-page shot (sticky table headers), except shots marked `keepScroll` (an open menu). New shots: `event-outcomes-compare`, `-line-off`, `-trade-no`, `-chart`, `event-book-grouped`, `event-outcome-picked`, `event-outcome-no`, `event-outcome-no-unavailable` (Polymarket's row swapped for the backend's "cannot price No" error, built from the fixture in Node), `event-ticket-no`.
- **M3c:** no re-capture. No live market has lookalikes (0 of 325), so `event-lookalike-warning` adds a synthetic one to the tight-price market (53915 → 53927, differing in settlement seconds and price description) with a `MARKETS_URL` route override. New shots: `event-lookalike-warning`, `event-book-full` ("Show full book" pressed), `event-focus-ring` (keyboard focus on an outcome's Yes button), `shell-skip-link`. `tests/fixture-mode/focus-check.mjs` (`npm run focus:check`) tabs through four views and fails on a stop with no outline or box-shadow on it or its two nearest ancestors. Baseline re-shot from M3c code (92 shots; a few images whose only difference was text re-rasterization were left at their earlier baseline). Removing fallback outcomes shortened every multi-outcome Event shot by one row and the soccer tables by their Fallback rows.
- **M3d:** no re-capture. New shots: `discover-featured-wide` (the first featured market's book made wide with a `MARKETS_URL` override, since no featured market had one) and `discover-watched-non-lead` (Nottingham Forest, 55681, seeded in the watchlist while Brighton leads the card). The high-slippage comparison is already in `event-wide` (53902: 7.69¢ best ask, 9.66¢ average at 500).
- **M2d re-capture:** fixtures re-captured after the backend gained `sport`/`competition`, plus Hyperliquid coin icons for every asset in the list (`tests/fixtures/hyperliquid/coins/`, served by `install.mjs`; anything uncaptured is a 404 and shows a monogram). M2d adds Soccer, BTC, Tradfi expanded and icon-fallback shots. Drift at this capture: the tight and wide price picks swapped books (53915 is now tight, 53902 wide); 58790 settled and no market has lookalikes, so `event-lookalikes` shows a settled market without them until one appears. Baseline re-shot from M2d code (60 shots).
- `tests/fixture-mode/install.mjs` generates a playwright-cli `run-code` installer that serves the fixtures via `page.route`, refuses writes (503), stubs `wss://api.hyperliquid.xyz/ws` via `routeWebSocket` (fixed book per coin, empty book otherwise, `pong`), serves testnet `/info`, blocks `/exchange`, and freezes `Date` at capture time.
- `tests/fixture-mode/screenshots.mjs` shoots 123 views as of M14 × {1440×900, 390×844} (full page up to 8,000px tall; Chromium repeats tiles above ~16k). It opens Chrome with `tests/fixture-mode/cli.config.json`, which pins grayscale text antialiasing, no sub-pixel glyph positioning, no GPU, sRGB, timezone America/Chicago and locale en-US. Without those, whole pages occasionally re-rasterized their text between runs.
- `tests/fixture-mode/png-diff.mjs` compares two folders (`--threshold` per-channel tolerance, `--diff-dir` writes magenta diff images).
- **M8** added `event-side-loading`, `portfolio-positions-error` and `trader-window-loading` using delayed or failed responses. No recapture. A fresh M7 build served as a separate control for the 91 existing views at both widths.
- **M10** added `search-buffalo`, `search-asset-fallback`, `shell-feed-error` and `shell-wallet-menu`. The latter two use a failed fixture response and the read-only wallet. Run both widths by default or use `--width 1440` and `--width 390` in separate sessions. The keyboard suite now follows a filtered search into Event and back, moves through the feed and checks wallet menu focus return. No fixture recapture.
- **M11** added 13 views at both widths. Category checks cover the three chart switches, the Econ comparison and the recorded oil estimate with a reduced market list. Fresh, tied, partial and failed execution estimates and pending, unavailable and empty links use local fixture overrides. Featured charts exercises the existing data. The Dec 4 recording has one linked outcome in the 287 displayed. All three of its execution books are old. Keyboard checks include switching, paging, row navigation and returning from Event.
- **M12** adds eight views at both widths, including repeat review of an existing venue link. Event fresh, tie and partial cases use the same synthetic book overrides as Discover. Inspection and the settlement tooltip use the recording. Handoff and Testnet book failure use the read-only fixture wallet. Keyboard coverage now includes review for automatic and existing links, settlement notes, ticket side and size, Inspect, Testnet search, explicit side and quantity, and return to Event. The 19 routes and states covered 1,030 focus stops.
- **M13** adds focused ranking help and keyboard inspection of the PnL curve. The approved Settings fixture now represents one day of validity. The 19 keyboard paths include 1,030 stops and exercise both Leaderboard help buttons, chart navigation and both Next event sort directions. Additional isolated simulations checked unavailable data, reconnect, refusal, key expiry in an open tab, focus recovery, cancel success and the M12 handoff up to Review. No recorded responses changed.
- **M14** adds empty search and keyboard feed details at both widths. 1,010 stops in 19 keyboard paths passed. 242 of 246 images match at threshold 8. PF-6, M11-8 and intermittent Settings text (M14-1) remain untouched. See the [image review](M14_REVIEW.md#visual-review).
- **M13 baselines** in `tests/screenshots/baseline/` cover 242 images. Reviewed 78 changes including the Portfolio content behind the wallet menu and Event handoff, plus four new images. 239 match. The same three historical references still differ and remain untouched. The full command exits 1.
- M12 reviewed 238 captures, updated 76 existing Event and ticket references and added 16. The two PF-6 and one M11-8 references remain held, giving 235 matches and a nonzero diff exit. M11 reviewed 222 captures, updated 100 existing images including the Event logo follow-up and added 26. Both PF-6 references and the M11-8 narrow dialog reference remain unchanged. M10 reviewed 196 captures, updated 184 existing images and added eight. Two unchanged narrow views matched. Both PF-6 desktop references remain untouched.

Run these checks from `frontend/` with the backend off. Wait for the preview server to start before taking screenshots.

```bash
npm run build && npx vite preview --port 4173 --strictPort &
npm run screenshots          # -> tests/screenshots/latest/
npm run screenshots:diff     # vs baseline, diff images in tests/screenshots/diff/
npm run focus:check          # keyboard paths in fixture mode
```

Refreshing the recorded responses is a separate step. `npm run fixtures:capture` requires a running backend. M8, M10, M11, M12, M13 and M14 used the existing fixtures.
