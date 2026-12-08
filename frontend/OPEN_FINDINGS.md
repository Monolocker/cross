# Open critique and audit findings

The redesign's backlog of known defects. The owner chose (2026-12-08) to fix two findings after M4 and park the rest here for later milestones. The full reports are in `.impeccable/critique/` and `.impeccable/audit/` (not committed); this file keeps the open findings in the repo.

Sources:
- **E**: Event critique, 2026-12-07T17-34-09Z (after M4), 26/40
- **A**: ticket audit, 2026-12-07T17-34-09Z (after M4), 14/20
- **D**: Discover critique, 2026-12-07T16-11-54Z (after M3d)

Tick a finding when it lands and name the commit or milestone.

## Fixed after M4 (2026-12-08)

- [x] **E-F5 (P1)** Compare venues wasn't the page's visual hero. Its verdict is now the panel's lead: the venue and its break-even in Title-size mono, Signal Blue when cheapest, then one sentence on why. The strip drops to Heading size, and Compare's Ticket action is primary only when Hyperliquid is the cheapest fill.
- [x] **E-F3 (P1) / A P2 "two asks"** One Hyperliquid ask showed three values (strip and side buttons from the book check, Compare from the execution walk, the live book). The page now shows one ask per side, everywhere outside the live book: the walk's ask for the priced side, the book check's for the other (`event/latestAsk.ts`). The "Asks as of" line names each side's time when they differ.

## Event page (E)

| ID | Sev | Where | Finding | Fix |
|---|---|---|---|---|
| E-F1 | P1 | TradePanel.tsx estimate, ticketEstimate.ts, safeguardLines.ts (ticket) | The estimate ignores the safeguards it lists: $4,714 sits under "Buys up to 900 USDC", and a 60¢ walk sits under "Fills at most 5¢", with the CTA still primary | Pure `ticketChecks(row)` from MAX_ORDER_VALUE / PRICE_BAND / MIN_ORDER_VALUE; mark each line passed or exceeded ("about 1,000 contracts fit", "Use 1,000"); CTA secondary when one fails |
| E-F2 | P1 | TradePanel.tsx CTA, App.tsx (ticket) | "Trade on Testnet" drops outcome, side and size, and lands on a closed fold (also A P2) | Rename "Open testnet ticket"; open, scroll to and focus the fold; say the market has no testnet twin, or pre-fill a search; handle no wallet |
| E-F4 | P2 | eventText `OLD_QUOTE_MS` (10 min) vs venueRows `OLD_BOOK_MS` (60 s) | Freshness thresholds disagree | One threshold, or say why the two differ |
| E-F6 | P2 | VenueComparison.tsx | A Hyperliquid-only market gets a 10-column table that repeats the ticket | Shrink to the verdict plus a "link a venue" line until a venue is linked |
| E-F7 | P3 | VenueComparison / TradePanel inputs (ticket) | Two inputs silently edit one size | Say they're linked, or keep one input |
| E-F8 | P3 | TradePanel "Fee if it wins $0.70" vs Compare "0.14¢" (ticket) | Fee in two units; no Fee now row | One unit; add Fee now |
| E-F9 | P2 | TradePanel (ticket) | A settled market keeps the primary CTA, Buy/Sell and safeguards | Hide or demote them when settled |
| E-F10 | P2 | TradePanel SideChoice (ticket) | Unreliable book: solid green "—" side and primary CTA | Muted side buttons and secondary CTA on an unreliable book |
| E-F11 | P2 | TradePanel SideChoice (ticket) | The selected side's solid fill outweighs the CTA (DESIGN.md spec) | Owner call: tint plus ring instead of a solid fill? |
| E-F12 | P2 | EventPage header vs About | "Deployer out" (dex code) vs the deployer address | Name the two differently |
| E-F13 | P2 | EventPage header badge | Question outcomes badged "Binary" | "Outcome of N" for question outcomes |
| E-F14 | P2 | OutcomesPanel side buttons, row actions | "Buy …", "BUY", "Trade Yes" on controls that only point the ticket or show books | Verbs for what happens ("Price Yes") |
| E-F15 | P2 | OutcomesPanel rows | 12 buttons and 4 numbers per outcome | Fewer controls per row |
| E-F16 | P2 | OutcomesPanel rows | Wide books in outcome rows have no spread hint | Spread flag on the row |
| E-F17 | P2 | OrderBookPanel | Standalone book uncapped; depth bars scaled to far-off orders | Cap levels; scale bars to the visible depth |
| E-F18 | P3 | OrderBookPanel | Book doesn't mark where N fills or where the band ends | Marker rows |
| E-F19 | P2 | OutcomesPanel Compare menu | Disabled reasons only in `title` | Visible or tooltip reason |
| E-F20 | P2 | App.tsx route change | Opening a market isn't announced; document title stays "Cross" | Set the title and announce the route |
| E-F21 | P2 | OutcomesPanel, App.tsx | Raw 404/500 text, no retry | Plain error with Retry |
| E-F22 | P3 | OutcomesPanel pick | Picking a side lower down collapses the open row and jumps the page (medium confidence) | Keep the scroll position |
| E-F23 | P3 | TradePanel cheaper-venue line (ticket) | "See Compare venues" is plain text | Make it a link that focuses Compare |
| E-F24 | P3 | TradePanel header (ticket) | First stop after Skip to ticket is an inert Buy button; Sell's reason only in `title` (also A P3) | Static Buy label; visible reason |
| E-F25 | P3 | safeguardLines.ts (ticket) | Amber key line has no action | Link to Settings |
| E-F26 | P3 | LiveBadge, header times | Time formats drift (parentheses, zone names) | One time format |
| E-F27 | P3 | VenueComparison footnotes | Two dense footnotes; ~173-char lines | Shorter lines; fold the assumptions |
| E-F28 | P3 | VenueComparison rows | "+0.00¢" / "0.00¢" noise | Faint or blank zero |
| E-F29 | P3 | VenueComparison venue cells | Venue cells make rows 80–100px | Move the note under a disclosure |
| E-F30 | P3 | EventPage strip | Bare "≈" | Say "comparable" |
| E-F31 | P3 | settled strip | Settled strip shows an ask and "No price yet" | Settled strip states |
| E-F32 | P3 | EventPage strip | The gap stays the Yes gap when No is priced | Follow the side |
| E-F33 | P3 | VenueComparison skeleton, App.tsx | Skeleton taller than the loaded table; the page skeleton grid lacks `lg:` | Match heights |
| E-F34 | P3 | RulesPanel | Rules fade ends in blank space; the heading fades | Fix the fade |
| E-F35 | P2 | Event page at 390 | Page 915px wide; stats collide; Compare clips break-even | Mobile pass (not a goal yet) |
| E-F36 | P2 | Order book at 390 | Bid and ask tables overlap | Mobile pass |
| E-F37 | P3 | EventPage rail at 390 (ticket) | Stacked layout puts the ticket ~4,000px down | Mobile pass |
| E-F38 | P3 | LookalikesSection | Raw spec keys, dex codes and prefixes in copy | Readable labels (M5) |
| E-F39 | P3 | OrderBookPanel tables | Book table names read from the maker's side | Taker-side names |
| E-F40 | P3 | OrderBookPanel | Grouping control unlabelled | `aria-label` |
| E-F41 | P3 | TradePanel rail (ticket) | Ticket ~760px with warnings: the sticky rail can clip safeguards | Scroll inside the rail, or unstick when taller than the window |
| E-F42 | P3 | TradePanel (ticket) | No Y/N or size keyboard shortcuts | Shortcuts |
| E-B1 | P3 | VenueComparison at 390 | Straggler words (advisory) | `text-wrap: pretty` |

## Trade tickets audit (A)

Fixed in M4: P0 combobox, P1 focus after Review/Back, P1 invalid/updating size. The two-asks P2 was fixed after M4 (above).

| Sev | Where | Finding | Fix |
|---|---|---|---|
| P2 | TradePanel CTA, App.tsx, AccountPage | Trade on Testnet lands at the top of Portfolio, fold closed, focus on body; no wallet means no ticket | Same as E-F2 |
| P2 | OrderTicket.tsx errors | Errors announced assertively before typing; no `aria-invalid`; hint inside the label makes the name "Price (0 to 1)48.00¢" | Hold empty-field errors until touched or Review; `role=status` for re-checks; `aria-invalid`/`aria-describedby`; hint outside the label |
| P2 | OrderTicket.tsx Review | Review and Send offered with no trading key (checked only on Send) | Check with the order; replace Review with an explanation and a Settings link |
| P2 | OrderTicket.tsx book | Testnet book can be stale or failed without saying so | Show the book time (amber when old) and the fetch error |
| P3 | TicketSafeguards.tsx | Safeguard values not in the number font | JetBrains Mono on the values |
| P3 | OrderTicket inside AccountPage | Bordered Safeguards box inside a panel | Hairline instead |
| P3 | AccountPage, OrderTicket | Testnet ticket fetches and polls while its fold is closed | Gate the queries on the fold being open |
| P3 | TradePanel, OrderTicket | Inert focusable Buy; label-in-name (2.5.3); outcome title is a `p` (h1 to h3 jump) | Static label; name starts with the visible text; heading level |

## Discover (D)

The owner deferred these after M3d. P1 and P2 are listed here; the P3s are in the report.

| ID | Sev | Finding |
|---|---|---|
| D-F1 | P1 | Linked quotes loading shown as "0 linked / 0 gaps"; asks change when they arrive |
| D-F2 | P2 | "bitcoin" finds nothing; dead-end empty search |
| D-F3 | P2 | Search results show no price, show #id |
| D-F5 | P2 | 24h change in "pts" beside cents |
| D-F6 | P2 | 14px sixth type size on cards |
| D-F7 | P2 | Series colors on bars without a chart |
| D-F8 | P2 | Sparkline and 24h change disagree |
| D-F9 | P2 | Times UTC only; raw ISO tooltip |
| D-F10 | P2 | Ask times and definitions in `title` only |
| D-F11 | P2 | Rail after ~80 card stops |
| D-F12 | P2 | Focused ticker ring clipped |
| D-F13 | P2 | Ticker has no pause and ignores reduced motion (owner kept motion) |
| D-F15 | P2 | Rail ignores filters silently |
| D-F16 | P2 | Gap is the faintest number on the gaps tab |
| D-F18 | P2 | Wide-spread flag gives no width or outcome |
| D-F19 | P2 | Best ask vs HL-mid legend |
| D-F20 | P2 | Three columns for one number on HL-only rows |
| D-F24 | P2 | No star in tables |
| D-F29 | P2 | `xyz:` prefixes in titles |
| D-F30 | P2 | Movers dominated by expiring strikes (owner call) |
| D-F32 | P2 | Stale banner time vs the asks line; rail not dimmed |
| D-F34 | P2 | 390: main column crushed, Testnet badge off-screen |
| D-F38 | P2 | Two "All"s; 11 filter controls |
| D-F39 | P2 | Rail gaps lack ≈ |
