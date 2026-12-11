# Milestone 7 roadmap: Leaderboard, Trader, Deployers, Settings

Status: **approved 2026-12-11: every recommendation (1a–10a), plus the owner's addition: green up and red down arrows when a trader moves on the Leaderboard.** Built 2026-12-11.

## Goal

Move the last four pages onto the design system: the Leaderboard (`?view=leaderboard`), a trader's dashboard (`?trader=0x…&window=7d`), Deployers (`?view=deployers`) and Settings (`?view=settings`). After M7, only M8's cleanup is left: deleting `index.css` and the rest of `app.css`.

Everything here is presentational. Nothing changes in `src/features/`, `src/api/`, `src/hooks/`, `src/types/` or `src/utils/`. New display formats go in small pure functions next to the components, with tests.

Settings is where the trading key is approved, checked, tested and forgotten. What the key signs, where it is kept (sessionStorage) and its expiry stay exactly as they are, and the expiry stays visible.

## What I found (checked in the code and the baseline shots)

- **Still legacy CSS.** The eight components use about 60 old classes:
  - `page-head`, `stats`/`stat*` and `card*`;
  - `dt*` and `segmented*`;
  - `lb-*`, `rank*`, `rail-*`, `ev-*`, `breadcrumb*` and `kv*`;
  - `trader-*`, `side-toggle*`, `leaderboard-*`, `quality-bar*` and `cat-chip*`;
  - `settings-*`, `wallet-option*`, `status-pill*`, `callout--*` and `button--*`.

  The tables sit in `.legacy-dark` wrappers. Once these pages move, `stats`, `stat*` and `pnl*` (kept in M6 for the Leaderboard) can go too.
- **Hand-built controls.**
  - The 24h / 7d / 30d / All-time switch is a hand-rolled `segmented` group on both the Leaderboard and Trader pages.
  - The trader's activity tabs are a `role="tablist"` of `side-toggle` buttons with no arrow keys or tab panel.
  - Skeletons, empty states and errors are hand-built. Errors have no Retry.
- **Numbers break the rules.**
  - The trader's Open and Orders tabs show prices as "45.0%" (`formatProbability`). The Cents Rule says "45.00¢".
  - Leaderboard and dashboard headings ("NET PNL ▾", "PNL / VALUE") follow no shared pattern.
- **Times break the UTC Rule.**
  - Settings shows the key's Approved and Expires times in local time only (`toLocaleTimeString` / `toLocaleString`).
  - The trader's Orders "Placed", Resolved "Last fill" and the Leaderboard's "Updated" show UTC with no local time.
- **The Leaderboard is 100 rows on one page** (5,600px tall at 1440). Its header isn't sticky, so by row 30 the columns have no names.
- **The top three ranks have gold, silver and bronze chips.** Bronze still borrows a stopgap color from M1. Color in this system carries meaning (up/down, warn, venues), and rank 1–3 is not one of those meanings.
- **The address chip** has "Copy" and "Explorer ↗" as small text controls beside every address: 200 extra tab stops on the Leaderboard.
- **The trader's chart** is the pre-M2b SVG. Its axis ticks are uneven ("+$32.5K, +$20K, +$7.4K, −$5.2K"), and it has no crosshair readout like the price chart's.
- **Deployers.**
  - A row click filters Discover. Only the name is a button, so this works from the keyboard.
  - The book-quality bar's four colors are legacy values, and its legend is the text under it.
- **Settings** has hand-built status pills ("Connected", "Approved") and native buttons, and "Forget key" is in `button--danger`. The rail repeats how the key works.
- **PF-5** (parked in M6): the shell header overflows a 390px window on every page. It is shell work, not one page's.

## Decisions

1. **The window switch (24h / 7d / 30d / All-time).**
   - **(a)** The M1 `SegmentedControl` on both pages, with the window start under it: "since Nov 27, 21:39 UTC (3:39 PM)". All-time says "each trader's full history". The window stays in the URL as it is today.
   - **(b)** A `Select`.

   *Recommendation: (a).* It's four short options that are always visible, and the audit plan names it.

2. **Leaderboard length.**
   - **(a)** Keep all 100 rows, with a sticky header (the shared `Table` already has one).
   - **(b)** Show 25, with "Show 25 more".
   - **(c)** Pages of 25.

   *Recommendation: (a).* A ranked list reads top to bottom, and the sticky header fixes the lost-columns problem. (b) saves scrolling but hides rank 26 and below from Find in page.

3. **Ranks 1–3.**
   - **(a)** Plain mono numbers for every rank, ranks 1–3 in `fg` and the rest in `fg-3`. No medal colors.
   - **(b)** Keep gold, silver and bronze as three new tokens.

   *Recommendation: (a).* Color here means up/down, warn or a venue, and the Net PnL column already ranks visibly.

4. **Row details on the Leaderboard** (Trading, Settlements, Conversions and Fees adding up to Net, plus won/lost/open markets).
   - **(a)** Keep the per-row "Details" toggle. The expanded row becomes one sum line in mono ("Trading +$1.2K + Settlements … − Fees $70 = Net +$25.7K"), in up/down colors.
   - **(b)** Drop it, since the trader page has these numbers.

   *Recommendation: (a).* Conversions can be large, and the breakdown is why the ranking can be trusted.

5. **The address chip** (Leaderboard rows, the Trader header, and anywhere else an address shows).
   - **(a)** An `AddressChip`:
     - the short address in mono, as a link to the dashboard where it has one;
     - an icon button "Copy address" that says "Copied" for 1.5s;
     - an icon link "Open in Hyperliquid explorer ↗";
     - both with tooltips.

     In table rows the two icons show on row hover and on focus; they stay in the tab order.
   - **(b)** Keep the text "Copy" and "Explorer ↗".

   *Recommendation: (a).*

6. **The trader page.**
   - **(a)**
     - Breadcrumb, then the address chip as the title.
     - The stat strip from M6 (one `Panel` split by hairlines).
     - The cumulative PnL chart on the M2b `LineChart` (step line, even ticks, a crosshair with the time UTC first).
     - The Stats panel beside it.
     - Activity as `Tabs` (All, Open, Orders, Resolved, each with its count), with the tab in the URL (`&tab=open|orders|resolved`, All bare, like Portfolio).
     - Prices in ¢.
   - **(b)** The same, but the tab stays page state.

   *Recommendation: (a).* It matches Portfolio, so a refresh or Back keeps the tab.

7. **Settings.**
   - **(a)**
     - Main column:
       - the Wallet `Panel`, with a `Badge` (Connected `up`; Not connected neutral) and a secondary Disconnect;
       - the Trading key `Panel`, with a `Badge` (Approved `up`; Not approved neutral), Approve as the primary button, Check and Test as secondary, and Forget as the `danger` variant;
       - "Expires" shown UTC first, local second, plus "in 23h 12m". Under an hour it turns amber.
     - The rail: "How the trading key works" and "Testnet only", as `Panel`s.
     - The approval steps (what the wallet will show) as an info `Callout`.
   - **(b)** One column, with the rail's text folded into the panels.

   *Recommendation: (a).* It keeps the layout people know. Amber under an hour makes the expiry harder to miss, which is the safeguard's point.

8. **Deployers.**
   - **(a)**
     - The shared `Table`, sortable by Markets, Vol 24h and Next event.
     - The book-quality bar drawn with the M3 book-quality tokens (the same colors as the book-quality note), with its legend as a tooltip and sr-only text.
     - Categories as neutral `Badge`s with counts.
     - The whole row still filters Discover. The name stays the keyboard target, and the active deployer gets a `selected` "Filtering Discover" badge.
   - **(b)** Restyle only, with no sorting.

   *Recommendation: (a).* Sorting is all presentational (the rows are already in memory).

9. **PF-5, the shell header at 390px.**
   - **(a)** Fix it in M7, as the last step. Below 640px, the secondary nav (Leaderboard, Deployers, Settings) moves into a "More" `DropdownMenu`, and search collapses to its icon (the "/" shortcut still works).
   - **(b)** Leave it for M8.

   *Recommendation: (a).* Every phone shot from M7 on would otherwise be 990px wide, which hides real layout problems in the new pages.

10. **Fixture data.**
    - **(a)** No re-capture. The shots use the captured leaderboard, top trader and deployers, plus the M6 made-up trading key for Settings' approved state.
    - **(b)** Re-capture first.

    *Recommendation: (a).* The captured data already covers every state but "key approved", and M6's fixture key gives us that.

## Steps (ticked as work lands)

- [x] Shared pieces:
  - `AddressChip` (decision 5);
  - a `WindowSwitch` built on `SegmentedControl` with its "since" line (decision 1);
  - the M6 stat strip extracted as `StatStrip` from `AccountPage`.
- [x] Leaderboard:
  - `PageHeader`, the stat strip, and `Table` with a sticky header and `aria-sort` on Net PnL;
  - ranks (decision 3) and Details as a sum line (decision 4);
  - the rail as `Panel`s;
  - skeleton, empty and error-with-Retry states, and the footer time UTC then local.
- [x] Trader:
  - breadcrumb, header and stat strip;
  - the chart on `LineChart` with a step line;
  - the Stats panel;
  - activity `Tabs` in the URL (`shell/location.ts` or `features/trader/url` read-only, with helpers next to the component), prices in ¢, and times UTC then local;
  - the not-tracked, loading and error states.
- [x] Deployers: `Table` with sorting, the quality bar, category badges, the active row, and the states (decision 8).
- [x] Settings: the Wallet and Trading key panels, the badges, the expiry line, the `Callout`s and the rail (decision 7). What is signed is unchanged.
- [x] Shell at 390 (decision 9, if (a)).
- [x] Delete the legacy CSS these pages no longer use, including `stats`, `stat*` and `pnl*`.
- [x] Docs: the DESIGN.md page and component entries, the `REDESIGN_AUDIT.md` rows, and M7 marked done.
- [x] New shots:
  - `leaderboard-details`, `leaderboard-30d`, `leaderboard-loading`, `leaderboard-error`;
  - `trader-open`, `trader-orders`, `trader-not-tracked`;
  - `deployers-sorted`, `deployers-active`;
  - `settings-connected`, `settings-key-approved`, `settings-key-expiring`.

  The four existing shots are re-shot.
- [x] Checks:
  - build, lint and tests;
  - `screenshots:diff` (accept only these pages and the shell);
  - `focus:check` gains `leaderboard` (window switch, Details, address chip) and `settings` (keyboard only) cases;
  - then an Impeccable critique and polish pass. P1s are fixed; the rest are parked in `OPEN_FINDINGS.md`.

## Owner's addition: rank movement

- [x] The backend's `/leaderboard` gives each row `previousRank`: its rank in the same window as it stood 24 hours earlier (the same completeness rule and net PnL, fills up to 24 hours ago), and the response gives `movementSince`. `null` means the trader wasn't ranked then. One extra query per window per minute (the 60s cache). Tests in `backend/tests/test_leaderboard.py`.
- [x] The Leaderboard shows a green ↑ with the places gained, a red ↓ with the places lost, "–" for no change and "New", with the words for screen readers and in a tooltip.
- [x] Fixture shots use made-up movement from a fixed pattern (`install.mjs`), since the captured leaderboards predate the field.

## Out of scope

- Settled markets that show as "Market #48109" on the trader page. The backend has no title for them, so this is a data gap, not a style one. I'll note it in `OPEN_FINDINGS.md`.
- Leaderboard ranking rules, windows and what counts as a win (backend).
- Mainnet trading, and any change to the key flow or what it signs.
- PF-3, PF-4 and PF-6 from M6 (still parked).
