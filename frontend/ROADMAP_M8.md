# Milestone 8 roadmap: Cleanup

Status: **Complete 2026-12-14.** Implemented approved decisions 1a, 2a and 3a against M7 (`239c327`).

## Goal

Finish the redesign with one app stylesheet, `src/styles/tailwind.css`. Delete `src/index.css` and `src/styles/app.css`, then audit and polish every page. Keep the current colors, density, layout and behavior. Account for every visual change against M7.

## Starting point at M7

- `src/main.tsx` still loads all three stylesheets. Tailwind Preflight already supplies the only rule in `index.css` (border-box sizing) and the zero margin from `app.css`.
- `app.css` still supplies the dark background, foreground, Inter, font smoothing and **14px text with normal line height**. The design system's Body is **13px / 20px**. Text that inherits its size or line height could reflow when the old rules go.
- The charts, sparklines and book depth fills read `--color-*` variables directly. The global focus ring uses `--color-primary`. These variables need to resolve in the production build even where no utility class uses them.
- `--page-width` is defined once and never read. Eleven wrappers repeat `max-w-[1440px]` across the shell, pages and loading states.
- The fixture set has 91 baselines at each width. [PF-6](OPEN_FINDINGS.md#portfolio-pf-after-m6-2026-12-11) records two known desktop differences, `event-outcome-picked@1440` and `shell-skip-link@1440`.

## Decisions

1. **Where the token values live**
   - **(a) Recommended.** Define the values directly under their Tailwind names in `@theme`. Keep shadcn aliases pointing to those values, preserve the existing utility names and ensure the variables used by SVG and CSS are emitted. Keep Tailwind's default palette, fonts, sizes and radii cleared.
   - **(b)** Move the existing `:root` block into the theme layer and keep the current `@theme inline` mapping.

   With (a), changing Signal Blue takes one lookup at `--color-primary`. The app already reads that name. Option (b) makes a smaller diff but retains two names for nearly every token.

2. **Document defaults after deleting the body rules**
   - **(a) Recommended.** Add `bg-bg text-fg font-sans text-base antialiased` to `<body>` in `index.html`. Explicitly include that file in Tailwind's source scan alongside `src/`. Let Preflight handle the reset.
   - **(b)** Put the same utilities on `<html>` except for `text-base`, which stays on `<body>` to preserve the root font size.

   Both cover Radix menus, sheets and dialogs mounted outside `#root`. Option (a) keeps the defaults together and leaves the root font size alone so rem-based spacing stays put. Check inherited text against M7 and use the appropriate type token locally where needed.

3. **The 1440px page width**
   - **(a) Recommended.** Replace the unused variable with `--container-page: 1440px` and use `max-w-page` in all eleven places. Keep each wrapper's gutters, breakpoints and alignment.
   - **(b)** Drop the unused variable and leave the eleven literal widths in place.

   Option (a) gives the header, ticker and page content one shared width without introducing a layout component. It should produce zero visual differences.

## Steps (ticked as work lands)

- [x] Before editing CSS, build M7 and save fresh fixture shots separately from the checked-in baselines. Record existing differences, including PF-6. Use the same frozen clock, fixtures and browser settings throughout.
- [x] Consolidate the tokens, document defaults and page width per decisions 1–3. Preserve the feed animation, focus styles and five type sizes. Remove both legacy imports, files and stale migration comments, including the chart token reference.
- [x] Check the production build for missing variables and stray legacy references. Compare computed fonts, line heights, row heights and page widths with M7, including portalled controls and a wide desktop where the page cap takes effect.
- [x] Run the full fixture suite against a fresh build on Vite preview port 4173. Review the shots at **1440×900 and 390×844**, run `npm run screenshots:diff` and compare against the fresh M7 shots. Investigate every new difference before accepting any image.
- [x] Run the Impeccable critique, audit and polish pass across the app.
  - Shell and Discover — navigation, search, ticker, focus, market cards, filters, table and data states.
  - Event and linking tools — venue comparison, price freshness, book quality, charts, outcomes, warning text, sheet and confirmation dialog.
  - Both tickets, Portfolio and Settings — review and result states, Sell and Close all, network indicator, order cap, price band and key expiry.
  - Leaderboard, Trader and Deployers — sticky headers, aligned figures, rank moves, charts and keyboard readouts.
  - Throughout — AA contrast, visible focus, loading, empty, error and stale states, cents, “implied probability”, UTC before local time and tabular JetBrains Mono figures.
- [x] Fix M8 regressions and newly identified P1s within the presentational scope. Cross-check [OPEN_FINDINGS.md](OPEN_FINDINGS.md) first. Leave parked items alone, including earlier P1s. Record new findings under M8 with IDs, tick fixes with the milestone and flag anything that needs an owner decision.
- [x] From `frontend/`, run `npm run build`, `npm run lint`, `npm test` and `npm run focus:check`. Re-shoot after fixes and rerun the diff. Accept only individually reviewed, intentional M8 changes. Leave both PF-6 baselines untouched and report any remaining differences.
- [x] Update [DESIGN.md](../DESIGN.md) token, page and component notes, the styling guidance in [CLAUDE.md](../CLAUDE.md), the [redesign audit](REDESIGN_AUDIT.md) token table and milestone row, the findings log and this roadmap. Preserve the original M0 measurements as history.
- [x] Report checks, key screenshot files, accepted and outstanding diffs, parked findings and a suggested commit message. Leave the changes unstaged.

## Results

- The production theme emits all 71 named tokens. The root stayed at 16px, Body changed to 13px / 20px and all eleven wrappers share the same 1440px cap. Dialogs inherit Body outside the app root.
- Fixed M8-1 through M8-5. Event estimates match the market and side, Portfolio distinguishes unavailable marks from a zero balance, and Trader and Leaderboard identify the period behind visible figures. The header now keeps the network badge in view from 640 to 1023px, with its source and meaning unchanged. Previous results retain readable contrast. M8-6 through M8-10 are parked in [OPEN_FINDINGS.md](OPEN_FINDINGS.md).
- Build, TypeScript, lint and all 317 tests passed. The keyboard check passed 667 stops across 13 cases. Checked the network badge at six widths from 390 to 1280px in Chrome. No physical device, screen reader or live trading checks.
- Reviewed 94 fixture views at each width. Updated 108 baselines for the new Body metrics and stale styling (32 Discover, 63 Event, 10 mobile Portfolio and 3 search or skip-link shots). Added six for the new loading and error states. All 20 samples compared against M7 with only Body metrics overridden matched at the screenshot threshold.
- Final diff matched 186 of 188. Left the two PF-6 desktop baselines unchanged. Both already differed on M7 and also include the M8 reflow.

## Out of scope

- All previously parked findings, including the phone layouts, duplicate Testnet badges, Portfolio filters and stale baselines. The 390px review checks for regressions only.
- Changes to routes, data fetching, calculations or behavior in `src/features/`, `src/api/`, `src/hooks/`, `src/types/` or `src/utils/`. Any new display-only derivation gets a small pure function beside its component and a test.
- Changes to signing, the 900 USDC testnet buy cap, ±5¢ band, key expiry, sessionStorage or network indicator. No mainnet or other-venue trading.
- Backend edits, database writes, fixture re-capture, live orders and new dependencies.
