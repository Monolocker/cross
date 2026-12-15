# M14 · Consolidation review

Owner approved option A for all seven decisions in the [roadmap](ROADMAP_M14.md). Control `4a43674` and the candidate used the same December 4 fixture set, Chicago locale, local production preview and headless Chrome. No recorded responses changed. All wallet, write and exchange responses used for testing were intercepted. No external orders or approvals.

## Acceptance by workspace

| Task | Expected and observed | Evidence / limit |
| --- | --- | --- |
| Find a market | The slash key reveals search even when collapsed. Empty, open, dismissed and reopened states agree with the list and active option. Enter opens Buffalo, browser history preserves Sports, and navigation changes the title. Feed sources are one stop with failure and fetch times. Arrow keys enter the headlines and Tab leaves. | `shell-search-feed`, `search-empty`, `shell-feed-sources`, `shell-wallet-menu`, skip link and narrow replays. The owner's continuous ticker exception remains. |
| Discover | Categories keep their chart and comparison views, scoped to available data. Loading reserves the desktop comparison height. Missing, stale, filtered, watchlist, error and Retry states retain separate meanings. | `discover-*`, comparison and chart tests. At 390px the 560px comparison scrolls inside its panel with a cue. Tall capture limit 8,000px. |
| Price and inspect | #1488, 500 Yes reads 17.95¢ on Hyperliquid then 18.74¢ on Polymarket. The books exceed 60 seconds, so the blue low is descriptive and ranking pauses. Inspect changes fee detail independently of the Mainnet ticket. | Recorded comparison, Chrome accessibility tree, `event-inspect`, `event-outcome-no-unavailable`. Synthetic freshness, tie, partial and automatic cases in captures and unit tests. Changed links, future books and unreliable quotes in source tests. No new ranking or fee logic. |
| Change outcomes | Keyboard users can move to Venues, identify mid source, raw ask, time and spread, and hear keyboard chart changes. At small widths bids and asks stack with explicit action labels. No side switch on a settled book. | `event-multi-outcome`, `event-venue-only-open`, grouped and full depth, settled and chart error. No live depth or screen reader session. |
| Link venues | Lookup announces results. Keyboard selection keeps the radio in view. Single and grouped confirmation identify scope, time, side and pair count. New comparable links still require a note. Review and repeat review do not. | Lookup, note validation, refusal, suggestions, review, remove and Escape. Simulated PATCH failure and retry, second review and DELETE. Success focuses the result, dismissal returns to the menu trigger and removal focuses Compare venues. |
| Review on Testnet | Opening the ticket focuses search. Buffalo remains a Mainnet reference without a verified Testnet match. The separate Testnet draft survives dismissal. Expiry, account, chain or book interruptions cannot reuse a cleared review. | Intercepted Event → Portfolio → Review, Back, Forward, failed book and Retry. Guardrails remain 900 USDC buy cap, 1 USDC minimum, ±5¢ band and 24-hour key lifetime. Stopped before Send. |
| Monitor Portfolio | Positions, Open orders, Trade history and Order history remain URL-backed. Order history is visible at 390px. Filters clear with focus preserved. Missing marks stay unpriced. | Portfolio fixtures, position totals tests, simulated Sell, Cancel and mixed Close all outcomes. |
| Compare traders | Exclusions, movement, details, exact address, period switches, previous-window label, incomplete history and live error states remain distinct. Keyboard steps announce PnL and time. | Leaderboard and Trader fixtures, activity tabs, period navigation, Back, forced failure and Retry. Historical names still depend on data. |
| Choose a deployer or manage access | All three sorts remain available. Native and named filters survive navigation. Next event fits at 1024px, including missing dates. Settings handles connect, expiration, refusal, retry, Forget and disconnect. | Deployers fixtures, keyboard sorts, native and out links. Settings fixtures and simulated wallet checks only. |

## Disposition of the historical backlog

[Open findings](OPEN_FINDINGS.md) retains the original wording, closed work and owner decisions. This index supersedes its older open tables. Groups share a route, severity and disposition unless specified. “Retain” means an intentional behavior. “Defer” identifies work outside this approval or still needing evidence. Previously closed records stay closed. No reproduced frontend P0 or P1 remains in these fixtures.

| IDs | Severity | Route, evidence and disposition |
| --- | --- | --- |
| E-F1/2, D-F1 | P1 | Closed in M12 and M11. Rechecked fees, handoff and missing coverage above. |
| E-F12/13 | P2 | Event #1488. Retain the owner's Deployer label by Hyperliquid and the address in About. Binary was removed in M12. |
| E-F15/17, E-F18/42 | P2, P3 | Outcome and full depth captures. Retain direct price controls and the standalone full book. Changing default depth, size markers, shortcuts or control density needs trading workflow review. Embedded depth still expands. |
| E-F16/19/20 | P2 | Fixed. Outcome spread, Compare limit reason and route titles with a persistent live region. |
| E-F21 | P2 | Deep links now show recovery with Retry and Back. Inline chart failures still use the existing automatic retry and can include service details. Defer consistent service error mapping. |
| E-F22/23/26/27/28/29/30/31/32/33/34, E-B1 | P3 | Event captures. Pick focus survives the row change. M12 removed the cheaper-venue line and moved notes and assumptions to details. Settled payouts and side-specific gaps supersede old strips. Preserve real zeroes. Deep-link skeleton reflows. Defer remaining scroll anchoring, secondary date punctuation, rules fade and copy wrapping. |
| E-F35/36, E-F37, V-F30 | P2, P3 | Event 320/390. Page overflow and book collisions fixed. V-F30 duplicates E-F35. Ticket remains below content on phones with a skip link. Defer dedicated mobile placement. |
| E-F38/39/40 | P3 | Spec labels fixed in M5. Book names now describe taker actions. Grouping already has an accessible name. |
| A-1 through A-4 | P2 | Ticket audit rows in order. Handoff, invalid input, key checks and book state fixed in M12. Regression evidence above. |
| A-5/6/8 | P3 | Safeguard numerals and divider fixed in M12. Buy is a static label in the estimate. Retain current ticket hierarchy and separately test heading navigation with a reader. |
| A-7, M8-10 | P3 | Reproduced closed-ticket polling and bundle warning. See measurements. Query changes and splitting require approval. |
| D-F2, M10-3, M8-7 | P2, P3 | Fixed empty recovery, popup semantics and hidden shortcut. Search aliases such as bitcoin for BTC need separate matching approval. |
| D-F3/5/8/16/18/19/20/24/29/30/38/39 | P2 | Discover, price gaps and watchlist. Retain stable IDs, percentage points, time windows, table columns, symbols and global movers. Defer search prices, table watch actions, compact filters, explicit width on every spread and rail comparison detail to product review. |
| D-F6/7/11/12/34 | P2 | Superseded by M10–11 table hierarchy, chart series, row navigation and responsive shell. Feed focus and 320px reflow verified. |
| D-F9/10/32 | P2 | UTC/local quote time exposed in accessible Best ask text. Coverage and stale copy remain visible. Some secondary definitions still rely on hover, and the rail retains separate freshness treatment. Defer secondary tooltip work. |
| D-F13, M10-4, M8-6, VA-9 | P2, P3 | Feed details and keyboard chart readouts fixed. Menus, sheets, tooltips and lookup scrolling respect reduced motion. Continuous feed motion is the owner exception. No persistent pause control. |
| L-F3/5, LA M5-6/8 | P2 | Retain closed-market warnings and group confirmation. Defer per-pair selection and dirty-draft dismissal policy. External Kalshi URL validation remains blocked outside local fixtures. |
| L-F6/11/14, L-F13, LA M5-3/13 | P2, P3 | Fixed question versus single-market scope, pair count, side, quote time where available, result status and mixed-sport rules in the simulated La Liga example. |
| L-F10/17/21/24/25/26, V-F26 | P2, P3 | Event actions moved next to the venue and repeat review is available. Link success includes the next step. Retain Kalshi input guidance, counts including Hyperliquid and existing review policy. V-F26 duplicates L-F26. |
| LA M5-12, V-F19/21/22/23/27/32 | P3 | Native controls, settled actions, repeated marks, conditional help and secondary titles. Retain M12 layouts and visible zeroes. Defer remaining native color-scheme and secondary help changes until tested across browsers. |
| V-F6/7/33, V-F24/25, VA-5/8/10 | P2, P3 | Fixed source, time and pre-fee ask context. Full venue names replace spoken codes. Visible source removes extra mid tooltip stops. Comparison row headers exist and outcome status stays mounted. VA-5/8 duplicate V-F24/25. |
| V-F17/28/29 | P2, P3 | Retain linked venue marks, separate venue-only section and M12 ticket controls. Removed settled book controls. Revisit listed versus linked comprehension with M9-7. |
| PF-3, LB-6, M8-9, M11-7, M12-5, M13-1/2 | P3 | Tab wrap, chart reflow, constrained wide tables, compact Event and Deployers verified. Long names wrap or retain existing truncation. Retired unused StatStrip after checking imports. |
| M9-8, LB-2 | P3 | Retain local table scrolling for rankings and activity. Dedicated phone layouts remain deferred. |
| M9-6/7, LB-1 | P2 | Simulated six linked outcomes and twelve links across 320–1440px. Verified the three venue names on the Chiefs row in the accessibility tree. Pricing edge cases and sibling selection are covered by unit tests. More linked live outcomes, a real trader session, assistive technology and unavailable historical names remain evidence or data dependencies. |
| PF-6, M11-8 | Visual, P3 | Three files held. Individual recommendations below. |

## Measurements and reproducibility

Two local preview ports served independent builds of the frozen control and M14. Five pairs of fresh Chrome contexts alternated build order at 1440×900. Each loaded Discover and then reused the mounted app for search, 100 Leaderboard rows, a Trader chart and Home on that chart. Elapsed time includes browser automation and the next animation frame. Cache settings, browser options, network interception and fixture inputs were identical. Remote font availability can vary. These are lab observations, not production Web Vitals.

| Signal | Control median [min–max] | M14 median [min–max] |
| --- | ---: | ---: |
| Discover rows + market link, ms | 1,036 [976–1,039] | 1,007 [926–2,030] |
| Search to options, ms | 26.9 [21.4–29.4] | 18.5 [15.2–30.0] |
| Leaderboard to 100 rows, ms | 49.6 [47.7–55.1] | 57.0 [47.9–62.6] |
| Trader to chart, ms | 48.2 [31.7–49.8] | 33.3 [31.5–47.9] |
| Chart step, ms | 15.7 [15.2–16.8] | 17.0 [15.7–17.4] |
| Sum of layout shifts without recent input | 0.1807 [0.1759–0.1807] | 0.0315 [0.0267–0.0315] |
| Long tasks observed | 0 | 0 |
| JS, minified / gzip, kB | 834.46 / 250.60 | 840.86 / 252.53 |
| CSS, minified / gzip, kB | 54.88 / 10.91 | 56.63 / 11.15 |

A separate five-run batch per build measured 926 → 1,007ms median startup and 0.1807 → 0.0267 layout shift. Preserve the 2,030ms outlier in the paired comparison. The repeatable improvement is visual stability. The old 333px chart placeholder gave way to a shorter comparison. Reserving 266px for the comparison and its loading state prevents the table from moving as far. No consistent startup win, blocking task or evidence for a new route boundary. Vite still warns about the single chunk. Revisit with production connection and device traces before splitting.

### A-7 · Simulated Portfolio traffic

Both builds returned the following request counts in matched 60-second windows. Initial includes mount. Open selected the Yes book and entered 0.39. Reclosed kept the same selection.

| Request | Initially closed | Open | Closed again |
| --- | ---: | ---: | ---: |
| Testnet outcomes | 1 | 0 | 0 |
| l2Book | 0 | 12 | 12 |
| spotMetaAndAssetCtxs | 5 | 4 | 4 |
| spotClearinghouseState | 5 | 4 | 4 |
| frontendOpenOrders | 13 | 12 | 12 |
| userFills | 3 | 2 | 2 |
| historicalOrders | 3 | 2 | 2 |

A simulated visibility change stopped these requests for a hidden minute. None appeared in the first 1.5 seconds after return. Normal counts resumed over the following minute. The 0.39 draft survived reopening. No exchange requests in the handoff or polling checks. Balances and positions share traffic, as do volumes and marks. Do not count those requests as ticket savings. A separately approved experiment could pause only the selected book while closed and require fresh data on reopen. Verify reopening latency, stale warnings, drafts and review invalidation first. No polling, query keys, route loading, approval or signing changes here.

## Layout and accessibility

- At 1024×580 the control needed 690px inside 610px for comparison and 1,080px inside 974px for Deployers. Both now fit. At 390px Portfolio previously had 438px of tabs inside 342px. All four are now visible. At 320px the Bills page went from 377px to 320px.
- No document overflow in the final 13-route sweep at 320, 390, 640, 720, 960, 1024, 1152, 1280, 1440 and 1920 CSS pixels. Includes all five Discover categories, three Event variants and five supporting pages. The 1152, 960 and 720 widths approximate 125%, 150% and 200% zoom from 1440. Physical zoom, device text overrides and phone ergonomics remain unverified.
- Reduced-motion menu, search, restore focus and link lookup passed at 1280, 1152, 960, 720, 390 and 320. The selected radio remained focused and visible by keyboard. Chrome's accessibility tree showed venue row headers, time and price cells. With feed focus, the track had no active animation. Escape dismissed the tooltip. An unknown market offered Retry and Back returned to Discover.
- Token spot checks gave 6.84∶1 for secondary text on surface, 6.35∶1 on raised, 8.13∶1 for the highlighted price on a selected row, and 5.76∶1 for the focus color against the surface. These checks do not certify every opacity, hover state or browser. Impeccable Doctor returned no findings.
- Build, TypeScript, lint and Vitest exited 0. 361 tests in 48 files. Keyboard checks exited 0 with 1,010 stops in 19 states versus 1,030 on the control. Four paths lost five redundant mid-source tooltip stops each. The new tests assert popup semantics, title, source access, chart announcements, lookup feedback and refusal recovery.

## Visual review

The control matched 238 of 242 references. The extra difference beyond the three historical holds was `event-ticket-no@390` in the old book region (1,283 pixels). Repeated M14 captures also showed an intermittent 680-pixel book-area difference in an intermediate pass. The new book layout independently requires a taller reference (3,458 → 4,026px). Use the full-run capture. A final targeted replay of 18 screenshots after the focus fix matched the full run at threshold 8.

The full screenshot suite ran in isolated groups using the fixture runner at both sizes. All groups exited 0. All 123 states per size completed. The npm screenshot command also succeeded on the targeted repeat. The comparator iterates existing references, so four additions were counted separately. Of 134 differences on the 242 existing references, 130 were accepted after reviewing the changed states. The additions are empty search and focused Feed sources at both sizes. Desktop changes cover the comparison height, skeleton, Event source rows, link sheet, unavailable market and settled controls. Narrow changes also include category charts, local table cues, Portfolio and activity tabs, book sides and content behind overlays.

`npm run screenshots:diff` **exited 1** at the unchanged threshold of 8. **242 of 246 match.** Four references are unchanged. The separate offline gallery compares original, control and M14 with top-aligned visual overlays. The pixel comparator reports size changes without generating a PNG for those cases.

| File | Reproduction and recommendation |
| --- | --- |
| PF-6 · event-outcome-picked@1440 | Reference from `fe2b447` shows the older ticket. Heights 2,784 → 2,674 → 2,770px. Three runs per build selected Chiefs #1491 with the Yes button focused, scroll 1,066 before the fixture reset and 0 after. Additional source detail accounts for the 96px increase from control. Recommend separate owner approval to replace. |
| PF-6 · shell-skip-link@1440 | Reference from `fe2b447` uses cards. Heights 2,568 → 2,193 → 2,193px. First Tab focused Skip to content at scroll 0 in all six trials. Recommend separate owner approval to replace with the table layout. |
| M11-8 · event-link-note-missing@390 | Reference from `1724103`. Text pixels already differed on the control. M14 additionally changes the header guidance. One cold and two warm trials per build had fonts ready, sheet top at 0, selected lookup radio scrolled above the confirmation, and the invalid notes textarea focused. Comparable and disabled Identical remained visible. Repeated validation images were stable within each build. Keep held until font rendering can be reproduced reliably. |
| M14-1 · settings@390 | Unchanged layout and copy. 6,892 text pixels differed in the full run. Five separate captures matched the existing reference. Font exclusion experiments did not reproduce the exact variant. Keep the full-run difference, preserve the baseline and investigate browser typography separately. |

No new dependencies, baseline threshold changes, fixture recapture, search aliases, bulk selection, historical title backfill or new mobile product design. The next decisions are the two historical desktop references and whether to authorize the isolated polling experiment. Real trader and screen reader feedback remains outstanding.

