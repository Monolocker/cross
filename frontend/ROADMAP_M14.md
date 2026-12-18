# Milestone 14 · Consolidation

**Status — Implemented · 2026-12-15, ready for owner review.** Reference `4a43674` on `redesign/milestones`, including M13 (`2cd4481`) and the compact [design guide](../DESIGN.md). The owner approved all seven recommendations (a). See [M14 review and measurements](M14_REVIEW.md).

## Goal

A trader can find a contract, compare the same position, explain which quotes are trustworthy and reach a separate Testnet review without losing context. They can do this by keyboard, in a short desktop window and with larger text. Keep the distinct layouts from M10–M13 and the [M9 direction](explorations/m9/README.md) — C’s composition, A’s numerical alignment and B’s recognizable markets.

## Starting evidence

- [M13 verification](ROADMAP_M13.md) recorded 361 tests in 48 files, 1,030 keyboard stops in 19 states and 239 of 242 matching screenshots. The three historical differences are listed in decision 7. These are previous results to reproduce before editing.
- [Open findings](OPEN_FINDINGS.md) mixes older tables, later checkboxes and owner decisions. E-F40 calls the book grouping control unlabelled, but the current control has an accessible name. E-F17 still merits inspection because only embedded depth passes a level cap. E-F13 and E-F23 refer to Event UI the owner removed.
- The current source shows a static document title, hover-only feed source details and chart readouts with live announcements off. Search conditionally removes its results. Check the rendered accessibility tree through each transition.
- M13 reported 834.46 kB minified JS (250.60 kB gzip). `App.tsx` imports the pages eagerly. The Portfolio ticket stays mounted inside a disclosure. Neither observation establishes how much time or network traffic a change would save.

## Decision record

### 1. Which findings should block completion?

- **(a) Recommended.** Reconcile every recorded finding. Fix reproducible frontend P0/P1 issues and the P2 task and accessibility problems covered below. Include small P3 fixes on the same paths. Preserve IDs and history in [OPEN_FINDINGS.md](OPEN_FINDINGS.md). For each item record the current route or fixture, evidence, severity, disposition and remaining dependency. Link duplicates to one issue.
- **(b)** Address every outstanding suggestion in sequence. This expands the milestone to product choices and obsolete layouts and delays higher-risk fixes.

Cover Discover (D), Event (E), tickets (A), linking (L/LA), venues (V/VA), Portfolio (PF), Leaderboard and supporting pages (LB), and M8–M13. Distinguish fixed, superseded, duplicate, reproducible, deferred and blocked on evidence or approval. Give unnumbered ticket items stable IDs. Retain the owner’s decisions unless explicitly changed. Escalate a critical data or signing issue separately and keep the affected acceptance check open.

### 2. Where should accessibility work start?

- **(a) Recommended.** Complete the keyboard path from search through review first. Then apply the same checks to every workspace. Fix semantics, focus and announcements in place. Preserve M10’s moving feed, including its existing reduced-motion exception, and record that exception in the audit.
- **(b)** Also change the feed to start paused when reduced motion is requested and provide a persistent pause control. This accommodates more readers but revises the owner’s M10 motion decision and the feed’s keyboard interaction.

**Acceptance**

- **Search and navigation** (M10-3, M8-7, D-F2, E-F20). Test `/`, empty results, recovery, arrows, Enter, Escape, reopen, Back and Forward. Open the collapsed search row before focusing. Expanded state, list references and active option must agree with the visible UI. Update page titles and announce navigation once. Preserve skip links, modified clicks and intentional ticket focus.
- **Feed and charts** (M10-4, M8-6, VA-9). Expose source names, failures and fetch details by keyboard while retaining one feed tab stop and arrow navigation. Announce chart series, value and time on keyboard steps. Avoid chatter on pointer movement and background refresh. Check focus stops the ticker, and verify reduced motion on menus, sheets, tooltips and scrolling with animations enabled.
- **Controls and feedback** (E-F19, LA M5-3, VA-10). Check table headers, labelled inputs, disabled reasons, visible focus, contrast, status messages, modal containment and focus restoration after save, removal, failure or dismissal. Test the accessibility tree and, where available, a real screen reader. Record any missing device or trader evidence separately (M9-7).

### 3. Which trading and comparison details need consolidation?

- **(a) Recommended.** Keep the current pricing and ranking rules. Fix ambiguous source, side, timing, fee and link-scope labels where current data supports them. Test the same position across Discover, Event and the ticket before and after each change.
- **(b)** Restrict this pass to styling and keyboard defects. This is smaller but leaves ambiguous quotes and confirmation scope unresolved.

**Acceptance**

- Check Buffalo Bills #1488 on the December 4 recording. The 500 Yes break-evens of 17.95¢ and 18.74¢ come from old books. Preserve the blue lowest displayed full break-even and cheapest-first Event order. A displayed low alone cannot justify a savings claim. Keep the 60-second execution check distinct from background quote timing. Preserve Inspect independently of the Hyperliquid ticket.
- Stress several linked outcomes, ties at displayed precision, missing sides, partial fills, unreliable or future books, stale snapshots, changed links, automatic matches and settlement differences (M9-6). Label simulations. Keep excluded rows explainable. Never treat missing figures as zero.
- For venue-only outcomes, identify the mid source, label raw asks before fees and expose the existing fetch time (V-F6/7/33, VA-8). Check disabled Compare reasons and spread context. For links, name the affected market or question and number of pairs before confirmation (L-F6/11/14). Preserve note-free review of existing links, creation requirements, repeat review and removal focus. Keep settlement detail on hover and focus. Do not restore removed banners or savings copy.
- Replay Event → Portfolio → Review → Back using intercepted fixtures. Verify the exact outcome, network, side, quantity and limit, draft preservation, rejection, expiry, account or chain changes, stale books and Retry. Keep the 900 USDC buy cap, 1 USDC minimum, ±5¢ guard and 24-hour key lifetime. A cleared review must require a fresh review.

### 4. How far should responsive work go?

- **(a) Recommended.** Prioritize desktop, zoom and keyboard access. At narrow widths fix page overflow, unreachable actions and clipped safety information. Keep the existing mobile navigation and allow local scrolling for genuinely wide tables.
- **(b)** Add dedicated phone layouts for comparisons, activity, rankings and the ticket. This needs a separate design pass and substantially more device testing.

| View | Acceptance |
| --- | --- |
| 1280×900, 1440×900, 1920×1080 | Preserve aligned columns, readable line lengths, distinct pages and visible primary actions. |
| 1024×580 and short desktop windows | Keep Inspect, Next event, legend, Review and risk limits reachable. Release sticky content that covers controls. Make necessary horizontal scrolling apparent and keyboard accessible (M12-5, M13-1). |
| Desktop at 125%, 150% and 200% zoom | Check reflow, focus, open menus, search, charts and dialogs. No page-wide sideways scrolling or obscured controls. |
| 390×844, plus a 320px stress check | Check category charts, comparison identity and time, tab overflow cues, book sides, ticket access and table scrolling (M9-8, M11-7, PF-3, LB-2/6, V-F30, E-F35–37). Record remaining phone-specific work. |

### 5. What performance work is authorized?

- **(a) Recommended.** Measure first. Fix demonstrated redundant rendering and hidden presentation work within components. Report the measured case for route splitting or polling changes separately before adopting either.
- **(b)** Include route splitting in M14 if traces show a substantial startup cost. This adds loading and recovery states to navigation, including direct links and the Event handoff.

Use the same production build settings, machine, browser, cache policy and fixture inputs for each comparison. Record the median and range of five cold starts and five warm transitions. Compare initial JS and CSS bytes, time until usable rows and controls, layout shifts, long tasks and interaction latency for search, chart inspection and large tables. Record local results as lab measurements.

For the closed-ticket finding and M8-10, count requests by type over matched 60-second intervals with Portfolio open, ticket closed, ticket open with a selected side, then closed again. Balances and positions share a query, as do volumes and marks. Separate shared traffic from the selected book’s five-second refresh. Check hidden tabs and return freshness. Keep query keys, cadence, drafts, approval checks and review invalidation intact. Reject a change that shifts the delay to opening an order or loses state.

### 6. What should look consistent?

- **(a) Recommended.** Standardize meaning and interaction across the existing layouts. Use the [full design guide](../.impeccable/design-full.md) for type, tokens, spacing, focus and density. Compare screens side by side. Retire `ui/stat-strip.tsx` after confirming no consumers remain (M13-2).
- **(b)** Normalize all headers, summaries and tables to one layout. This would erase the differences between monitoring exposure, comparing ranks and preparing an order.

Check cents versus dollar totals, implied probability, signed changes, tabular alignment, UTC then local time, venue logos and accessible names, stale and unpriced states, warning emphasis, link feedback and long titles (M8-9). Keep each page’s hierarchy and local network cues. Use Impeccable audit, adapt, optimize or polish only for a specific observed problem. Review rendered results after each pass.

### 7. How should the three held screenshots be handled?

- **(a) Recommended.** Investigate each against a frozen control. Keep the existing files untouched during M14. Show before, current and diff images with a cause and individual recommendation. Seek separate approval for any replacement.
- **(b)** Leave all three untouched and defer investigation. This reduces testing time but preserves uncertainty about regressions.

PF-6 covers `event-outcome-picked@1440.png` and `shell-skip-link@1440.png`. Check the selected outcome, focus, scroll position and page height. M11-8 covers `event-link-note-missing@390.png`. Repeat cold and warm captures, checking font readiness, sheet position, radio visibility and validation focus. Keep the existing pixel threshold. Do not hide intermittent failures by selecting a favorable rerun.

## Delivery and acceptance

- [x] Rebuild the committed control separately. Capture the full fixture set and keyboard run. Save the original images, performance measurements and known differences before changes.
- [x] Reconcile the findings by ID and record a page-by-page acceptance matrix with expected behavior, observed result, evidence and unresolved risks.
- [x] Implement and test decisions 2–4 in small passes. Add targeted regression cases for each reproduced defect. Keep all simulated writes in memory.
- [x] Measure and verify performance changes. Apply the consistency pass and inspect all changed states at both primary desktop widths.
- [x] Run `npm run build`, `npx tsc -b`, `npm run lint`, `npm test`, `npm run focus:check`, `npm run screenshots` and `npm run screenshots:diff` from `frontend/`. Check the diff for whitespace errors. Review intentional baseline changes individually. Report the actual exit status, held differences and any intermittent results.
- [x] Verify each route below and report blocked checks.
- [ ] Resolve the remaining text rendering variation (M11-8, M14-1) and obtain separate owner approval before changing any held reference.
- [x] Update the roadmap, audit, findings and relevant design references. Deliver before/after screenshots, measured results, remaining risks and proposed next work. Leave changes unstaged for the owner.

| Route | Required regression checks |
| --- | --- |
| Shell and Discover | Search, feed, network, wallet, all categories, charts, watchlist, filters, comparisons, loading, empty, stale and Retry |
| Event and linking | Single and multi-outcome, settled, venue-only, rules, depth, inspected venue, link creation and review, removal and Testnet handoff |
| Portfolio and ticket | Four URL-backed tabs, held and unpriced positions, filters, simulated Sell, Cancel, mixed Close all results, review and recovery |
| Leaderboard and Trader | Exclusions, 24h movement, details, exact address and window, stale period, incomplete history, live failure, chart and activity tabs |
| Deployers and Settings | All sorts, missing dates, native and named filters, Back, wallet transitions, permissions, expiry, rejection and focus recovery |

## Boundaries

No product redesign, new venues, Mainnet execution, live orders, real wallet approvals, real link mutations, fixture recapture, backend or database changes. Keep signing, pricing, rank semantics, URL contracts and protected data modules unchanged. Use existing tooling. Separate approval is required for new dependencies, title backfills (LB-1), search matching changes, link policy or bulk selection changes, and query changes. M14 ends with owner review.

## Results

Build, type check, lint, 361 tests and 19 keyboard paths passed. The full visual comparison matched 242 of 246 with exit 1. Three historical references and the intermittent Settings difference are unchanged. The [review](M14_REVIEW.md) includes measured layout stability, the closed-ticket polling result, visual dispositions and the limits of the desktop and narrow checks. No change to execution, query policy or the feed motion decision.

## Closeout M14.1–M14.4

**Status — Implemented · 2026-12-18. Owner sign-off pending.** Control `d5760fa` on `redesign/milestones`, after the page-by-page polish (`8f7944b` through `d5760fa`). The owner approved all seven closeout recommendations (a). The original decision record above is unchanged. M14.4 is the proposed last redesign phase. After sign-off the owner decides on PR, merge and future work.

### Decisions

1. **References.** Review differences grouped by cause with a full file manifest, pixel counts and overlays per group. `event-outcome-picked@1440` and `shell-skip-link@1440` (PF-6), `event-link-note-missing@390` (M11-8) and `settings@390` (M14-1) get individual decisions and must be stable across repeat cold and warm captures first. Add wallet-picker references (open, missing provider) at both widths as listed additions. Hold anything unexplained. Threshold stays 8. Missing and extra files are checked outside the comparator.
2. **A-7.** If it reproduces, gate only the Portfolio ticket's selected book while its fold is closed, in the component layer (`AccountPage` / `OrderTicket`), without editing `features/trading/queries.ts`. The 15-second review age check still blocks a stale book on reopen. Closing the fold clears an open review.
3. **Performance.** Measure `d73bac5`, `d5760fa` and the candidate in matched cold and warm runs. Take only measured low-risk presentation gains. Route splitting needs a separate proposal.
4. **Regressions.** Fix confirmed in-scope workflow and accessibility regressions found during verification. Escalate data, execution or safety findings.
5. **Responsive.** Desktop, zoom and minimum narrow-screen usability now. Dedicated mobile layouts stay deferred.
6. **Scope.** Defer search aliases, bulk linking, added order-book controls and broader workflow changes.
7. **Closure.** M14.4 finishes cleanup, records, full verification, the review gallery and owner sign-off.

### Tasks

- [x] **M14.1** Record the environment. Capture the control at 1440 and 390, check the manifest, group and explain every difference, repeat the held files, add picker references, and return a decision list and gallery.
- [x] **M14.2** Reproduce A-7 in matched 60-second windows, gate it, test draft, freshness, review invalidation, visibility, account and network changes, then measure bundle, requests, first usable view, layout shift and transitions.
- [x] **M14.3** Verify the trader journey across every workspace by keyboard, at desktop sizes, zoom and 320/390, with intercepted requests only. Dispose of every failure. Provide a manual checklist for real trader and assistive technology evidence.
- [x] **M14.4** Remove proven unused code, reconcile the findings, audit, roadmap and review, rerun all checks and publish the final gallery for sign-off.

Boundaries are unchanged from M14: no backend or database writes, live wallet actions, orders, link mutations, fixture recapture, new dependencies or protected-module changes beyond decision 2.

### Closeout results

[Verification and residual risks](M14_REVIEW.md) cover the 256 visual references, the interrupted and repeated checks, the 0 → 12 → 0 selected-book traffic result, Discover layout stability and the 117 responsive checks. The final full visual pass matched 255/256, then 256/256 after repeating the one-pixel heading variation. No threshold change. Build, types, lint, 378 tests and 21 keyboard paths passed.

- [ ] Owner accepts the redesign closeout and the documented evidence gaps. PR, merge and branch decisions remain separate.
