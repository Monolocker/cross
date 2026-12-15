# Milestone 12 · Event and execution

Status — **Complete · 2026-12-15.** The owner approved 1a–6a. The options below preserve the decision record. Reference [M11](ROADMAP_M11.md) at `744b34b`.

## Owner follow-up · 2026-12-15

The Event cleanup supersedes the corresponding layout choices in 1a–4a below. The Testnet handoff and review restrictions remain unchanged.

- [x] Sort the displayed full break-evens ascending on Event and keep inspection independent. Partial and unavailable prices follow the full fills. Keep the existing eligibility rules for savings claims.
- [x] Remove the Binary badge, retain scalar context, use neutral match text and keep Review. Move the settlement differences to a labelled information tooltip that opens on hover and keyboard focus.
- [x] Move side selection, Hyperliquid ask prices, Contracts and presets into the Buy ticket. Remove the duplicate buy summary above the venue rows. Keep the previous quantity explicit during a size refresh. Keep cost, net result and conditional payout together. Leave book times, average fill and fee detail in Compare venues. Keep the Testnet limits and key state visible below the ticket.
- [x] Apply Impeccable Polish to spacing, alignment, warning hierarchy, focus and tooltip placement. Check the revised ticket against the recorded and simulated cases.
- [x] Remove the Event savings sentence and the abbreviated date-gap warning. Keep the low-to-high order, blue minimum, stale and incomplete statuses, and the neutral close-date check in Review.
- [x] Offer Review link on every existing venue link, including after approval. Keep the note field for creation only. Confirm successful removal beside the heading for six seconds and return focus to the heading.
- [x] Move the deployer name from the Event header to the Hyperliquid row in Compare venues. Keep the full address available in market details.

## Goal

Give a HIP-4 trader one place to answer three questions. What would this side and size cost on each venue? Which estimates are comparable and current? What can I actually do next on Hyperliquid?

Carry [M9 direction C](explorations/m9/README.md) into the production Event workspace with A’s numeric alignment and B’s recognizable market names. Keep the M10 shell and the M11 comparison language. Refine the desktop workflow from Discover through Event to Testnet review, including the cases where no trustworthy comparison or matching Testnet outcome exists.

## Why this milestone

- **A conflicting answer.** With the Dec 4 recording of Buffalo Bills #1488, Discover highlights 17.95¢ but withholds a ranking. Event calls Hyperliquid cheapest for 500 Yes and quotes a 0.78¢ saving. All three execution books are over 60 seconds old. The same evidence should produce the same answer.
- **Two different tickets.** Event’s Hyperliquid estimate walks the mainnet book. Portfolio builds an order from a separately chosen Testnet outcome, book and account. The current “Trade on Testnet” action opens Portfolio with the ticket closed. The available data has no verified cross-network mapping. A shared ID, matching title or identical side names cannot establish one.
- **Different inputs to the safeguards.** The execution response gives average fill, fees and filled quantity. It lacks the worst fill price and Testnet limit. The actual ticket checks order value at the limit price, including the worst permitted price for a market order. Event cannot certify that an order passes those checks or calculate a safe maximum size from the average.

## Decisions

### 1. What leads the first screen?

- **(a) Recommended.** Make the selected position and its comparison the main workspace, with a persistent Hyperliquid estimate on the right. Use a compact identity header with the outcome first, its full event or threshold, closing or resolution time, volume, HIP-4 deployer, Watch and Copy link. Keep both side asks, the named side’s implied probability where applicable and the before-fee ask gap in a quieter line. Keep the resolution time legible at 1280px.
- **(b)** Keep the four large statistics above Venues and refine the table and rail in place. This preserves today’s scan order but leaves less room for costs and settlement details.

At 1280×900 and 1440×900, aim to show the outcome, controls, all three standard venue rows, key warning, Hyperliquid cost and next action without scrolling. Let long names and warnings wrap. Keep the safeguards reachable in shorter windows by releasing sticky positioning when needed. Below the comparison, pair history and Hyperliquid depth where they fit. Keep the grouped Outcomes workspace, chart ranges, book tools, rules, links and full market details. No decorative hero on Event.

### 2. How do traders change the position and inspect a venue?

- **(a) Recommended.** Put one side selector using the actual side names, one Contracts input and the existing presets above the comparison. The rail repeats the selected outcome, side and quantity with an “Edit size” focus link. An outcome-row action such as “Price No” updates the same position. Preserve the typed size when changing side or sibling. Start a newly opened market at the current 500 first-side default.
- **(b)** Keep both editable size boxes with explicit synchronized labels. This saves one focus jump from the rail but leaves two places to resolve an invalid or pending value.

Keep the M11 venue logos, full names, stable Hyperliquid / Polymarket / Kalshi order and right-aligned Best ask, Avg fill, Cost now and Break-even. Add one keyboard-accessible **Inspect** control per row. Show filled quantity, slippage, fee totals, fee basis, warnings and full linked contract details in a shared area immediately below. Keep partial fills, match quality and material settlement differences visible before expansion. Preserve external links, review, manual linking and removal. Inspecting another venue never switches the Hyperliquid rail, order destination or selected outcome.

For a single venue, keep its cost and book time, compact the comparison to one row and offer linking. Distinguish a confirmed absence of links from a failed lookup. Keep venue-only outcomes separate from HIP-4 positions.

### 3. When can Cross name a cheaper venue?

- **(a) Recommended.** Apply M11’s eligibility and tie rules to the current Event outcome, side and size. Use one tested presentation result for the comparison, verdict and rail. A savings claim needs a reliable, current, full Hyperliquid fill and at least one such reviewed, linked external fill. A reviewed comparable contract can participate with a visible settlement warning and the actual difference beside the result. Unreviewed matches remain inspectable with a Review action.
- **(b)** Limit ranking to reviewed identical contracts. This removes settlement ambiguity but suppresses the recorded comparable pair even with fresh books.

For either option, match the exact current link and exclude missing or failed quotes, partial fills, unreliable books, changed links, invalid or future times, books over 60 seconds old and stale or failed refreshes. Compare unrounded break-evens, report ties at displayed precision and name the runner-up. If the rail compares against Hyperliquid specifically, label that difference separately. Keep the M11 16px blue minimum for displayed full-size values, including ties and a sole quote. Explain when no ranking is possible. Never use row selection or blue alone to identify an eligible winner.

Keep the existing ten-minute warning for background quote checks and the stricter 60-second threshold for execution estimates. Name the source and time of the list check, execution walk and separate streaming depth. Use UTC first, local second. Consolidate common old-book warnings and flag exceptions by row. Label an ask gap by its actual side and before-fee basis. Show no invented opposite-side gap. A side or outcome change clears mismatched results immediately. A prior size may remain visibly labelled while updating, without a current verdict or actionable estimate.

### 4. What should the Event rail promise?

- **(a) Recommended.** Label the rail **Hyperliquid estimate** and make cost now the strongest value. Show average fill, fee now, fee if it wins, break-even and the book time. Distinguish total fees from per-contract prices. For complete binary estimates, show gross payout and estimated net result if the side wins together, accounting for fees once. Keep partial quantities explicit and suppress misleading full-position totals. Preserve scalar-specific language.
- **(b)** Keep gross payout only, with a quieter label and a fee explanation. This is simpler but leaves traders doing the subtraction.

Show Testnet safeguards in a separate, visible section. Flag indicative conflicts such as an average fill more than 5¢ above the ask or estimated principal above the buy cap. Describe a small estimate relative to the minimum as indicative too. An average within the band cannot prove every level fits. Never label the mainnet estimate “passed”, propose a guaranteed size or use it to authorize an order. Only the Testnet ticket evaluates the real draft.

Use tint and a selection indicator for the active side. Keep a wide spread or high slippage visible. For unreliable, partial, missing, invalid or stale estimates, give the reason and a recovery action, with no prominent trading prompt. On settled markets replace trading controls and the ticket shortcut with the settlement result and rules. Preserve paid amounts, winning-side and unknown-settlement states.

### 5. How should Event hand off to Testnet?

- **(a) Recommended.** Use **Open Testnet ticket** with a short explanation that Testnet lists separate outcomes. Open the existing Portfolio ticket, scroll it into view and focus the outcome search. Carry an in-memory reference to the Event outcome, side and typed size with a return link. Show “No verified Testnet match” until a real mapping exists. The trader explicitly chooses the Testnet outcome and side. Offer an explicit “Use 500 contracts” action only for a valid whole quantity, with the actual size in the label. Never copy a price, infer an equivalent, silently overwrite a draft or advance to Review.
- **(b)** Open and focus the same ticket with a return link only. This avoids carrying context but makes the trader re-enter quantity and remember the original side.

With no wallet, focus the connection option and explain what connecting enables. Keep the reference through the in-app connection flow. A missing or expired trading key gets an actionable Settings link. Preserve Back and Forward, including a return to the same Event position and inspection when still available. Keep reference data separate from editable order state. Clear it on dismissal, unrelated navigation or account/network changes. No keys, draft prices or order details in the URL or durable storage.

### 6. How far should M12 go into the working Portfolio ticket?

- **(a) Recommended.** Include the ticket’s review and recovery states only. Show the last successful Testnet book fetch time from the query, explicitly labelled as a fetch time. It polls every five seconds. Treat a failed read, missing book or more than 15 seconds without a successful refresh as a reason to pause Review and Send in the UI and offer Retry. Keep a valid one-sided book distinct from a missing response. Recheck key availability and data freshness at interaction time. Invalidate confirmation when prerequisites lapse or the checked action changes, even if the old price later returns. Require fresh review after recovery.
- **(b)** Add time, error and key explanations while keeping the current Review and Send availability. This leaves an expired key or a failed refresh discoverable too late.

Option (a) explicitly requests approval for these additional **component-level UI restrictions**. Preserve the existing order validator, exact reviewed action, account checks, signing and submission path. Keep Limit, Market, time in force, slippage, quote picking, Buy/Sell and exact-action inspection. Give fields stable labels, separate hints, associated errors after interaction and predictable focus after Review, Back and invalidation. Do not announce every poll. Keep keyboard users out of inert controls.

## Scope and acceptance

The [findings register](OPEN_FINDINGS.md) is the tracking source. Confirm each issue still reproduces before marking it fixed.

| Area | Findings targeted | Acceptance example |
|---|---|---|
| Estimate and safeguards | E-F1, E-F7–11, E-F24–25, E-F41, V-F14–15, V-F20 | A large or deep fill cannot read as an approved order. Settled and unreliable cases have distinct states. |
| Handoff and review | E-F2 and ticket audit A’s open P2s | Open, focus, select, review and return without silently transferring a contract or price. A lost key or failed book interrupts review. |
| Comparison trust | E-F4, E-F6, E-F14, V-F9–10, V-F12, V-F16, V-F18, VA-3 | Old #1488 has no winner. Fresh reviewed fixtures agree with Discover. Inspecting Polymarket leaves the Hyperliquid estimate unchanged. |

## Steps

- [x] Record M11 controls before edits. Check the three known screenshot differences independently. Compare the production Event and Portfolio tickets with M9 C, including the no-wallet and stressed states.
- [x] Implement the Event layout and shared position controls. Preserve watch, copy, breadcrumbs, grouped selection, venue management, charts, books, rules, existing URLs and focus shortcuts.
- [x] Extract the shared comparison rules into small tested component helpers. Keep Discover’s fixed-size first-side preview unchanged. Test exact identity, opposite sides, delayed responses, fractional estimates, stale refreshes, link changes, ties, settlement notes, single venues and partial fills.
- [x] Refine the rail and test fees, conditional net result, missing data, old timestamps, min/cap/band boundaries, unreliable books and settlement. Keep Testnet limits separate from display estimates.
- [x] Implement the approved handoff and review states. Test disconnected, absent and expiring key, failed and recovered book, changed action, account switch, selected Testnet outcome, back navigation and manual size reuse. Stop at review in read-only fixture mode.
- [x] Inspect desktop captures at 1280 and 1440 plus short windows and 1920. Track 390 for regression only. Check keyboard focus, adaptive rail height, table headers, help text, reduced motion and restrained announcements. Separate simulated cases from recorded evidence.
- [x] Run build, TypeScript, lint, unit tests, focus checks and screenshot comparisons. Review intentional baseline changes individually. Keep PF-6 and M11-8 references untouched. Use targeted Impeccable critique and audit where useful, resolve in-scope P1s, update design docs and findings, and deliver before/after captures with verification limits.

## Verification and critique

- **Layout.** Checked 1024×580, 1280×900, 1440×900 and 1920×900 in Chrome. At both primary desktop sizes the recorded Buffalo Bills view shows three venue rows, the settlement tooltip trigger, the cost, the Testnet handoff and safeguards in the first window. A 1280×550 simulated deep walk released the sticky rail. The 390px regression pass caught and fixed page-wide overflow. The table scrolls within its panel.
- **Trust.** The Dec 4 recording of #1488 still highlights 17.95¢ for 500 Yes. Neither Discover nor Event names a winner. With simulated current books the same pair ranks with a 0.78¢ difference. Event conveys the minimum through the table and omits the savings sentence. Separate synthetic checks covered a tie, an incomplete fill, unavailable links and cap and band conflicts. The last case also checked different gaps to the runner-up and to Hyperliquid. Recorded No-side values later than the frozen clock were excluded from ranking.
- **Keyboard and safeguards.** The read-only fixture wallet exercised explicit Testnet selection, quantity reuse without a price, confirmation, Back, a changed and reverted price, expiry, failed refresh, Retry, fresh review, dismissal, account and chain changes and return navigation. Checked disconnected guidance, preservation of a fractional Event size across a sibling change, and reduced motion. The handoff test stopped at Review with zero exchange requests. Time boundaries and one-sided responses have unit coverage.
- **Venue links.** In-memory browser responses exercised manual creation, immediate review, automatic approval, changes to the match level, repeat review, date restrictions and removal. Checked that a repeated assessment retains its personal note, the success message survives refetch and removal feedback clears without losing focus. No database writes.
- **Checks.** Build, TypeScript, lint and all 359 tests in 48 files passed. Vite retains its chunk-size warning. All 1,030 keyboard focus stops across 19 states passed. No backend, trading implementation, protected data layer, dependency or recorded fixture changes.
- **Screenshots.** The M11 control reproduced the three known differences before implementation. Reviewed 119 states at both widths. Accepted 76 changed Event and ticket baselines and 16 new images. `npm run screenshots:diff` reports 235/238 matching and exits 1. Preserved PF-6 (`event-outcome-picked@1440`, `shell-skip-link@1440`) and M11-8 (`event-link-note-missing@390`). The held outcome screenshot now also reflects the M12 layout.
- **Remaining evidence.** See [M12 findings](OPEN_FINDINGS.md) for compact-width scrolling and the settlement tooltip follow-up. No live wallet, signing or order submission was tested. Screen-reader and trader testing remain separate.

## Out of scope

- Mainnet orders, cross-venue order routing, automatic matching across networks, new wallet approvals, live signing, sends or database access.
- Any change to the 900 USDC Testnet buy cap, 1 USDC minimum, ±5¢ band, holdings checks, 24-hour key expiry, session storage, network indicators or reviewed order payload.
- Backend, dependencies, new endpoints or behavior changes under `src/features/`, `src/api/`, `src/hooks/`, `src/types/` or `src/utils/`. No redesign of Portfolio outside the ticket handoff, no new navigation destinations and no mobile redesign.
- Unrelated parked findings, including PF-6, M11-8 and the broader order-book and chart backlog. Trader research and screen-reader validation remain separate evidence requirements for M9-7.
