# Open critique and audit findings

**M14.4 · December 18, 2026.** The [closeout review](M14_REVIEW.md) supersedes the December 15 disposition where later polish or retesting changed the evidence.

| ID | Disposition |
| --- | --- |
| A-7 · P3 | Closed. The selected Testnet book stops polling when the Portfolio ticket is closed. Review clears and requires a fresh fetch on reopen. |
| PF-6, M11-8, M14-1 | Closed for the named historical references. Both desktop cases and the two 390px cases passed fresh and warm captures. Discover loading and both picker variants were checked separately. |
| M14-2 · P3 | Closed. The shared navigation now fits at 320px on Leaderboard and Trader. Both URLs are in the keyboard suite. |
| M14-3 · P3 | Intermittent Chrome rendering. Tiny mark, divider and heading variations reproduced in separate full runs. Exact cases and repeat results in the review. Retain threshold 8 and inspect any recurrence. |
| LB-1 · P2 | Historical lookup and fallback covered by network, including 27434. An unknown title still needs source metadata. |
| M9-6/7 · P2 | Synthetic density checked. Real linked-outcome, trader and assistive-technology evidence remains open. See manual checklist. |
| M8-10 · P3 | Deferred. Bundle warning remains. No consistent startup win measured. Obtain representative device traces before considering route splitting. |

**M14 · 2026-12-15.** See the [consolidation review](M14_REVIEW.md) for the current disposition by ID, workspace checks, evidence and deferrals. The earlier tables and checklists preserve the original reports. A checked item may describe the defect as it appeared before the fix.

The redesign's backlog of known defects. The owner chose (2026-12-08) to fix two findings after M4 and park the rest here for later milestones. The full reports are in `.impeccable/critique/` and `.impeccable/audit/` (not committed); this file keeps the open findings in the repo.

Sources:
- **E**: Event critique, 2026-12-07T17-34-09Z (after M4), 26/40
- **A**: ticket audit, 2026-12-07T17-34-09Z (after M4), 14/20
- **D**: Discover critique, 2026-12-07T16-11-54Z (after M3d)
- **L**: Event critique, 2026-12-08 (after M5, venue links and linking tools), 28/40
- **LA**: linking-tools audit, 2026-12-08T19-20-33Z (after M5), 15/20
- **V**: Event critique, 2026-12-10 (after the M5 extension: Venues rows, auto links, venue-only participants, season-winner links), 25/40
- **VA**: Event audit, 2026-12-10 (after the M5 extension), 14/20
- **PF**: Portfolio critique, 2026-12-11 (after M6), from the fixture shots at 1440 and 390 and the `focus:check` run
- **LB**: Leaderboard, Trader, Deployers and Settings critique, 2026-12-11 (after M7), from the fixture shots at 1440 and 390 and the `focus:check` run
- **M8** covers the whole app on 2026-12-14, including delayed requests, missing data, intermediate window widths and the production CSS.
- **M10** covers the production shell and shared components on 2026-12-14, with a separate M8 control.

Tick a finding when it lands and name the commit or milestone.

## Fixed after M4 (2026-12-08)

- [x] **E-F5 (P1)** Compare venues wasn't the page's visual hero. Its verdict is now the panel's lead: the venue and its break-even in Title-size mono, Signal Blue when cheapest, then one sentence on why. The strip drops to Heading size, and Compare's Ticket action is primary only when Hyperliquid is the cheapest fill.
- [x] **E-F3 (P1) / A P2 "two asks"** One Hyperliquid ask showed three values (strip and side buttons from the book check, Compare from the execution walk, the live book). The page now shows one ask per side, everywhere outside the live book: the walk's ask for the priced side, the book check's for the other (`event/latestAsk.ts`). The "Asks as of" line names each side's time when they differ.

## Event page (E)

| ID | Sev | Where | Finding | Fix |
|---|---|---|---|---|
| ~~E-F1~~ (M12) | P1 | TradePanel.tsx estimate, ticketEstimate.ts, safeguardLines.ts (ticket) | The estimate ignores the safeguards it lists: $4,714 sits under "Buys up to 900 USDC", and a 60¢ walk sits under "Fills at most 5¢", with the CTA still primary | Pure `ticketChecks(row)` from MAX_ORDER_VALUE / PRICE_BAND / MIN_ORDER_VALUE; mark each line passed or exceeded ("about 1,000 contracts fit", "Use 1,000"); CTA secondary when one fails |
| ~~E-F2~~ (M12) | P1 | TradePanel.tsx CTA, App.tsx (ticket) | "Trade on Testnet" drops outcome, side and size, and lands on a closed fold (also A P2) | Rename "Open testnet ticket"; open, scroll to and focus the fold; say the market has no testnet twin, or pre-fill a search; handle no wallet |
| ~~E-F4~~ (M12) | P2 | eventText `OLD_QUOTE_MS` (10 min) vs venueRows `OLD_BOOK_MS` (60 s) | Freshness thresholds disagree | One threshold, or say why the two differ |
| ~~E-F6~~ (M12) | P2 | VenueComparison.tsx | A Hyperliquid-only market gets a 10-column table that repeats the ticket | Shrink to the verdict plus a "link a venue" line until a venue is linked |
| ~~E-F7~~ (M12) | P3 | VenueComparison / TradePanel inputs (ticket) | Two inputs silently edit one size | Say they're linked, or keep one input |
| ~~E-F8~~ (M12) | P3 | TradePanel "Fee if it wins $0.70" vs Compare "0.14¢" (ticket) | Fee in two units; no Fee now row | One unit; add Fee now |
| ~~E-F9~~ (M12) | P2 | TradePanel (ticket) | A settled market keeps the primary CTA, Buy/Sell and safeguards | Hide or demote them when settled |
| ~~E-F10~~ (M12) | P2 | TradePanel SideChoice (ticket) | Unreliable book: solid green "—" side and primary CTA | Muted side buttons and secondary CTA on an unreliable book |
| ~~E-F11~~ (M12) | P2 | TradePanel SideChoice (ticket) | The selected side's solid fill outweighs the CTA (DESIGN.md spec) | Owner call: tint plus ring instead of a solid fill? |
| E-F12 | P2 | EventPage header vs About | "Deployer out" (dex code) vs the deployer address | Name the two differently |
| E-F13 | P2 | EventPage header badge | Question outcomes badged "Binary" | "Outcome of N" for question outcomes |
| ~~E-F14~~ (M12) | P2 | OutcomesPanel side buttons, row actions | "Buy …", "BUY", "Trade Yes" on controls that only point the ticket or show books | Verbs for what happens ("Price Yes") |
| E-F15 | P2 | OutcomesPanel rows | 12 buttons and 4 numbers per outcome | Fewer controls per row |
| E-F16 | P2 | OutcomesPanel rows | Wide books in outcome rows have no spread hint | Spread flag on the row |
| E-F17 | P2 | OrderBookPanel | Standalone book uncapped; depth bars scaled to far-off orders | Cap levels; scale bars to the visible depth |
| E-F18 | P3 | OrderBookPanel | Book doesn't mark where N fills or where the band ends | Marker rows |
| E-F19 | P2 | OutcomesPanel Compare menu | Disabled reasons only in `title` | Visible or tooltip reason |
| E-F20 | P2 | App.tsx route change | Opening a market isn't announced; document title stays "Cross" | Set the title and announce the route |
| E-F21 | P2 | OutcomesPanel, App.tsx | Raw 404/500 text, no retry | Plain error with Retry |
| E-F22 | P3 | OutcomesPanel pick | Picking a side lower down collapses the open row and jumps the page (medium confidence) | Keep the scroll position |
| E-F23 | P3 | TradePanel cheaper-venue line (ticket) | "See Compare venues" is plain text | Make it a link that focuses Compare |
| ~~E-F24~~ (M12) | P3 | TradePanel header (ticket) | First stop after Skip to ticket is an inert Buy button; Sell's reason only in `title` (also A P3) | Static Buy label; visible reason |
| ~~E-F25~~ (M12) | P3 | safeguardLines.ts (ticket) | Amber key line has no action | Link to Settings |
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
| E-F38 | P3 | LookalikesSection | Raw spec keys, dex codes and prefixes in copy | **Done in M5:** readable spec labels (`humanizeSpecKey`) and the source named ("Hyperliquid", "Deployer xyz", `links/linking.ts`) |
| E-F39 | P3 | OrderBookPanel tables | Book table names read from the maker's side | Taker-side names |
| E-F40 | P3 | OrderBookPanel | Grouping control unlabelled | `aria-label` |
| ~~E-F41~~ (M12) | P3 | TradePanel rail (ticket) | Ticket ~760px with warnings: the sticky rail can clip safeguards | Scroll inside the rail, or unstick when taller than the window |
| E-F42 | P3 | TradePanel (ticket) | No Y/N or size keyboard shortcuts | Shortcuts |
| E-B1 | P3 | VenueComparison at 390 | Straggler words (advisory) | `text-wrap: pretty` |

## Trade tickets audit (A)

Fixed in M4: P0 combobox, P1 focus after Review/Back, P1 invalid/updating size. The two-asks P2 was fixed after M4 (above).

| ID | Sev | Where | Finding | Fix |
|---|---|---|---|---|
| A-1 | P2 (M12 fixed) | TradePanel CTA, App.tsx, AccountPage | Trade on Testnet lands at the top of Portfolio, fold closed, focus on body; no wallet means no ticket | Same as E-F2 |
| A-2 | P2 (M12 fixed) | OrderTicket.tsx errors | Errors announced assertively before typing; no `aria-invalid`; hint inside the label makes the name "Price (0 to 1)48.00¢" | Hold empty-field errors until touched or Review; `role=status` for re-checks; `aria-invalid`/`aria-describedby`; hint outside the label |
| A-3 | P2 (M12 fixed) | OrderTicket.tsx Review | Review and Send offered with no trading key (checked only on Send) | Check with the order; replace Review with an explanation and a Settings link |
| A-4 | P2 (M12 fixed) | OrderTicket.tsx book | Testnet book can be stale or failed without saying so | Show the book time (amber when old) and the fetch error |
| A-5 | P3 (M12 fixed) | TicketSafeguards.tsx | Safeguard values not in the number font | JetBrains Mono on the values |
| A-6 | P3 (M12 fixed) | OrderTicket inside AccountPage | Bordered Safeguards box inside a panel | Hairline instead |
| A-7 | P3 | AccountPage, OrderTicket | Testnet ticket fetches and polls while its fold is closed | Gate the queries on the fold being open |
| A-8 | P3 | TradePanel, OrderTicket | Inert focusable Buy; label-in-name (2.5.3); outcome title is a `p` (h1 to h3 jump) | Static label; name starts with the visible text; heading level |


## Discover (D)

The owner deferred these after M3d. P1 and P2 are listed here; the P3s are in the report.

| ID | Sev | Finding |
|---|---|---|
| D-F1 | P1 | ✓ M11. Unknown coverage stays uncounted. Identify Hyperliquid during loading, label partial or stale data and offer retry on failure. Count linked outcomes in the same filtered set as open outcomes. |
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
| D-F15 | P2 | ✓ M11, scope label only. “Across all markets” identifies the global rail. Its filtering behavior stays unchanged. |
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


## After M5 (2026-12-08)

Fixed in M5 before commit, from the M5 critique (L), the linking audit (LA) and the detector:

- [x] **LA M5-1 (P1)** After a confirmed link the success message gave way to "Already linked… remove it first". The panel now keeps what it just linked, and focus moves to the success message.
- [x] **L-F8 / LA M5-2** Focus after the remove dialog: Cancel or Esc now returns focus to the Remove button that asked. After a removal, focus goes to a status line naming what was removed (L-F9).
- [x] **LA M5-3 (part)** A Confirm with no note focuses the note field.
- [x] **LA M5-4** A failed links request said "none yet" and offered the tools. It now shows an error with Try again in the fold and in the sheet.
- [x] **LA M5-7** The remove dialog can't be closed while the delete runs.
- [x] **LA M5-9** URL segments are escaped in the backend (tests for odd slugs and tickers), and the frontend renders "Open on …" only for https links to polymarket.com or kalshi.com.
- [x] **L-F3 (part)** Lookup results list open markets first, and closed ones are marked "Closed" with a warning once picked. They can still be picked.
- [x] **L-F4** Picking a lookup result scrolls the confirm step into view.
- [x] **L-F7** On a settled market the remove dialog no longer promises you can link again.
- [x] **L-F12** Lookup close times are UTC, then local.
- [x] **L-F15** The note placeholder is no longer about football draws.
- [x] **L-F16** The refused-write message no longer stutters ("Nothing saved" plus the reason).
- [x] **L-F18 / LA M5-12** DESIGN.md's Sheet entry now says Heading-size title (as built). HelpTip's focus ring is offset 2px.
- [x] **L-F19** The sheet opens with focus in the lookup field.
- [x] **L-F20** "Quoted 21:36" became "Last read 21:36".
- [x] **L-F22** A linked venue with no page says "No link", not "In-app soon".
- [x] **L-F23** The Venue links fold says "checking…" while loading.
- [x] **L-F27** "Link a venue" is outside the verdict's live region.
- [x] **L-F1 / LA M5-5 / L-F28 (P1)** Every linking tool names the pairing both ways. The backend prices Hyperliquid's first side against the venue market's first outcome (its Yes) and the second side against the other one, so Paste a market says "Hyperliquid's ATL is compared with Yes on '…', and DET with that market's other side". Suggested says each row compares the outcome's Yes with the venue market's Yes. The lookup legend asks for "the market that pays out when Hyperliquid's ATL does" (`hyperliquidSides` in `links/linking.ts`).
- [x] **L-F2 (P1)** A close-date check (`closeGap` in `links/linking.ts`). A venue market is flagged if it closes more than a day before this market's event, more than 30 days after it, or (with no event time) more than 14 days after the resolve-by. The flag is an amber line on lookup results and existing links, and an amber callout with both times in the confirm step. Identical is unavailable while a flag is up. On 1488, the Polymarket link shows "39 days after" (the Kalshi "723 days" was a stale fixture, see V-F1).
- [x] **Detector / LA M5-10** Rule headings no longer skip from h2 to h4, and they no longer repeat the venue name. Each "Remove link" button names its venue.

### Open (L, LA)

| ID | Sev | Where | Finding | Fix |
|---|---|---|---|---|
| L-F3 | P2 | ManualLinkPanel | Closed markets can still be picked and confirmed | Disable them, or keep the warning (owner call) |
| L-F5 | P2 | SuggestionsPanel | A suggestion is all-or-nothing; one wrong pair can't be left out | A checkbox per pair; the button count follows |
| L-F6 | P2 | LinkingSheet title | In Suggested mode the title names one outcome; the write covers every pair | Title after the question in Suggested mode |
| L-F10 | P2 | EventPage fold placement | Adding a second venue or removing one means a closed fold about 2,000px down | "Link another venue" in Compare while fewer than two are linked; open the fold when it has links |
| L-F11 | P2 | LinkingSheet | The sheet hides this market's event time, resolve-by and sides | A one-line reference under the sheet description |
| LA M5-6 | P2 | LinkingSheet | Esc or the scrim throws away a lookup, a pick and a typed note | Confirm when a draft exists, or keep the draft in EventPage state |
| LA M5-8 | P2 | backend kalshi.py `kalshi_url` | The Kalshi page format was never opened (kalshi.com showed a bot check) | The owner opens a few generated links, or leave Kalshi's `url` out until confirmed |
| LA M5-3 | P3 | ManualLinkPanel | Lookup results arrive with no live region | One persistent status region for result counts |
| L-F13 | P3 | SuggestionsPanel | "Ask" doesn't name the side or when it was read | "Yes ask" plus the quote time |
| L-F14 | P3 | SuggestionsPanel / RulesCompare | In Suggested mode the left well is "This market" though the link covers the question | "This question", question rules first |
| L-F17 | P3 | LinkConfirmForm success | No next step after linking; the sheet still covers Compare | "Close and see Compare venues" |
| L-F21 | P3 | ElsewhereSection, LinkTypeBadge | The visible note is also a tooltip tab stop and sr-only text | A `noteVisible` prop |
| L-F24 | P3 | ManualLinkPanel (Kalshi) | Searching words on Kalshi dead-ends | Say first that Kalshi takes a link or ticker |
| L-F25 | P3 | ElsewhereSection | A link's note or level can't be edited | "Edit note", or say it can't be |
| L-F26 | P3 | EventPage header vs fold | "Linked on 3 venues" vs "2 confirmed" | One count |
| LA M5-12 | P3 | tailwind.css | No `color-scheme: dark`, so native radios render light | Add it to the root (changes native controls on every page) |
| LA M5-13 | P3 | screenshots.mjs `asFootballMatch` | The suggestions shot shows Buffalo Bills rules against a La Liga match | Patch the detail fixture too, or capture a real football market's links |

## After the M5 extension (2026-12-10)

Roadmap decision M6-6a: the P1s were fixed before M6, the rest parked. Two P1s are owner calls (below), because they would reverse an approved rule.

### Fixed

- [x] **V-F1 (P1)** The Kalshi link on 1488 said "Closes 723 days after this market's resolve-by date", while the venue-only rows and the link's own note said Kalshi settles Feb 14, 2027. The frontend fixture was captured before the backend switched to Kalshi's expected_expiration_time (ef872a3) and still held close_time, Kalshi's 2029 backstop; it now holds the date the backend sends (manifest note `kalshiCloses`). The close-date line in Venues now prints the date it measured ("…: Apr 1, 2027 03:59 UTC (local)"), so it can be checked without opening Review.
- [x] **V-F4 (P1)** Auto-link help said "Matched automatically on teams and kickoff", false for season-winner links. It now says "on team names and dates" (badge tooltip, Venues assumptions, DESIGN.md).
- [x] **V-F5 (P1)** A venue-only row printed an implied probability from a one-sided book's last price (Raiders on Polymarket: no bid, 0.2¢ ask, shown as 0.1%). The mid now needs both sides at most 10¢ apart, the same line as an unreliable Hyperliquid book; otherwise "—" with "No usable book on …" for screen readers (`quoteMid` in `event/venueOutcomes.ts`). The backend sorts the rows by the same mid (`shown_mid` in `venue_outcomes.py`), rows without one last.
- [x] **VA P1** After Review link… (from a row's "More for the … link" menu) and Esc, focus fell to `<body>`. The Sheet takes a `returnFocus` element; EventPage passes the menu trigger. `focus:check` has an `event-review-sheet` case.
- [x] **VA P3** The close-date line now starts with sr-only "Warning:".

### Owner calls (decided 2026-12-11)

- **V-F2** Kept: L-F2 still blocks Identical on a season-winner link whose venue settles weeks after the resolve-by (Polymarket NFL +39 days, Kalshi NBA +31). Such a link is Comparable, with the difference in its note.
- **V-F3** Kept: the Auto-matched badge stays neutral and dashed, so Venues carries no more amber (see V-F9).

### Fixed after the owner calls (2026-12-11)

- [x] **V-F8** The Venues name cell is three lines at most: name, the venue's market, book time ("… (3:37:14 PM) · old", the full reason in its title and sr-only text). The close-date warning moved under the Match badge as "⚠ Closes 39d late" (`CloseGapNote variant="short"`, a tab stop whose tooltip has the sentence and the date); the link's note is on its Comparable badge only.
- [x] **VA-2** Highlighted items in menus, selects and the search palette are `primary-soft` (danger items `down-soft`), not `raised-2` on `raised`.
- [x] **V-F13** A settled page's strip shows what each side paid ("No paid $1.00 per contract · the winning side") instead of a stale "Best Yes" ask (`event/settledPayouts.ts`).
- [x] **V-F11** The ticket's "See Compare venues." is now a "See Venues" link that moves focus to the Venues heading (`event/focusVenues.ts`).
- [x] **VA-4** At 390, outcome names wrap to two lines (the table's minimum is 660px, so the name has 132px and the mid stays in view), and the Venues name column keeps at least 176px.

### Open (V, VA)

| ID | Sev | Where | Finding | Fix |
|---|---|---|---|---|
| V-F6 | P2 | OutcomesPanel VenueOnlyRow | Venue-only asks carry no read time | "as of HH:MM:SS UTC (local)" in the chip tooltip and opened row |
| V-F7 | P2 | Outcomes "Implied prob. (mid)" | Hyperliquid and Polymarket mids share a column; the source is tooltip-only | Visible venue mark beside venue-only values |
| ~~V-F9~~ (M12) | P2 | Venues | 5 amber lines and 2 amber badges on one panel | One panel-level line when every book is old; amber for the exception |
| ~~V-F10~~ (M12) | P2 | Venues row order | Kalshi before Polymarket; elsewhere Polymarket comes first | Fixed HL, PM, KS order, or by break-even |
| ~~V-F12~~ (M12) | P2 | Stat strip "Yes price gap" | An ask gap (vs Kalshi, one decimal) beside the verdict's break-even gap (vs Polymarket) | "Ask gap (before fees)", two decimals |
| ~~V-F14~~ (M12) | P2 | Ticket, settled (= E-F9) | Primary "Trade on Testnet" under "nothing left to buy" | Demote or hide when settled |
| ~~V-F15~~ (M12) | P2 | Ticket "Payout if Yes" | Gross payout is the rail's biggest green number, even on a near-worthless trade | Net profit beside it at the same weight (owner call) |
| ~~V-F16~~ (M12) | P2 | LinkMenu | Review is behind the icon menu unless the venue leads the verdict | Ghost "Review" in the Match cell for auto links |
| V-F17 | P2 | OutcomeRow venue marks | Marks mean "linked" but read as "listed"; the Chiefs show only HL | Hollow marks for listed-but-unlinked, or a tooltip |
| ~~V-F18~~ (M12) | P2 | Stat strip on two-sided markets | "Implied probability 25.9%" doesn't say which side | "ATL implied probability" |
| V-F33 | P2 | VenueOnlyRow chip | Compares raw asks across venues without fees | "Lowest ask (before fees)" |
| ~~VA-3~~ (M12) | P2 | VenueComparison verdict `role="status"` | About 25 words re-announced on every 15 s refetch that moves a number | Announce only user-caused changes, in a short sr-only line |
| V-F19 | P3 | ElsewhereSection (settled) | "Remove link" is a visible button there, a menu item elsewhere | One pattern |
| ~~V-F20~~ (M12) | P3 | Ticket vs Venues fee (= E-F8) | "Fee if it wins" in total vs per contract | Label the unit |
| V-F21 | P3 | Venues Slippage, venue-only 24h | "+0.00¢" on every row, 22 faint dashes | Faint or blank |
| V-F22 | P3 | VenueOnlyRow meta | "Not on Hyperliquid" repeated under a heading that says so | Blank or "No volume data" |
| V-F23 | P3 | OutcomeRow marks | Every Hyperliquid row repeats "HL" | Only non-HL marks there |
| V-F24 / VA-5 | P3 | VenueBadge.tsx | `aria-label` on a plain span; may read "P M" | sr-only full name, code `aria-hidden` |
| V-F25 / VA-8 | P3 | VenueOnlyRow mid | A tab stop per row only for a tooltip (66 with Show all) | Visible source, no tab stop |
| V-F26 | P3 | Header badge | "Linked on 3 venues" counts Hyperliquid (= L-F26) | "On 3 venues" |
| V-F27 | P3 | Venues assumptions HelpTip | The auto-link sentence shows with no auto link | Only when one exists |
| V-F28 | P3 | Venues "Buy Yes" badge | Looks like a control, isn't | Yes/No segment or plain text |
| V-F29 | P3 | Settled order book | Yes/No segments above "no order book" | Hide when settled |
| V-F32 / VA-7 | P3 | VenueComparison linked title | Full title only in `title` | Tooltip on a focusable element, or two lines |
| VA-9 | P3 | ui/dropdown-menu, ui/tooltip, ManualLinkPanel | `motion-reduce:animate-none` loses to the state classes; smooth scroll ignores reduce | `motion-reduce:data-[state=open]:animate-none`; `auto` under reduce |
| VA-10 | P3 | VenueComparison rows, OutcomesPanel picked status | No row headers; the status region mounts with its text | `th scope="row"`; keep the region mounted |
| V-F30 | P3 | 390 (= E-F35) | The shell is 915px wide | Not a target yet |

## Portfolio (PF, after M6, 2026-12-11)

Fixed during M6 (found by `focus:check`): Cancel no longer disables its own focused button (focus fell to the page); Clear filters and a chip's × hand focus to the Side filter; the Sell dialog gives focus back to the Sell or Close all that opened it (or the active tab if that row is gone).

- [x] **PF-1 (P2)** On a phone the Positions table shows only the Outcome column; Value, PnL and Sell are a sideways scroll away. Stacked rows below 640px would show the numbers that matter (390 is not a design target yet). **Fixed 2026-12-11:** below 640px Positions is a stacked list (name and Sell, Value and PnL, then entry · mark · cost) with a "Value ↓" sort button.
- [x] **PF-2 (P2)** Sell results all read in the same grey, so a refusal looks like a fill. Coloring them needs a success flag from `describeOrderResult` (in `features/trading/`, so an owner-approved change) rather than a string match. **Fixed 2026-12-11** without touching `features/`: the order result already carries its kind, so `portfolio/sellResult.ts` reads it (and whether a thrown error is Hyperliquid's refusal) and each line leads with a Sold / Partly sold / Resting / Not sold / Not confirmed / Not sent badge. New shot `portfolio-close-all-result` (made-up answers in the page; nothing is sent).
- [x] **PF-3 (P3)** At 390 the tab list scrolls and "Order history" is cut off with nothing hinting there is more.
- [x] **PF-4 (P3)** M13 · Each applied filter appears once in its highlighted Select. Choose All to remove one or Clear filters to reset both. Focus returns to Side.
- [x] **PF-5 (P3, shell)** The header overflows a 390 window on every page (the page is 915–992px wide in the phone shots). Not Portfolio's; for M7/M8. **Fixed in M7 (decision 9):** below 640px the header is two rows, the secondary pages are in a "More" menu and search opens from an icon.
- [ ] **PF-6 (baselines)** (M7 re-accepted every 390 shot for the new header, `event-venue-links@390` with them; the two 1440 shots still differ.) `event-outcome-picked@1440`, `event-venue-links@390` and `shell-skip-link@1440` differ from their baselines by the same pixels on a build of fe2b447 (before M6), so they were never re-accepted after that commit. Not changed here.

## Leaderboard, Trader, Deployers, Settings (LB, after M7, 2026-12-11)

Fixed during M7 (found by `focus:check`): the rank arrows were 100 extra tab stops (now sr-only text and a tooltip); the Deployers legend swatches had no visible focus ring.

- [x] **LB-1 (P2, data)** Portfolio and Trader look up missing market names by network and ID using the read-only public settlement record. The recorded 30-day Trader dashboard recovered all 12 missing titles, including the biggest win. Testnet outcome 27434 now has the original BTC question and side in both histories. IDs remain available if a title cannot be verified.
- [ ] **LB-2 (P3)** On a phone the Leaderboard and the trader's activity tables scroll sideways (760px), like Positions did before PF-1. Stacked rows would show rank, move, address and Net PnL without scrolling.
- [x] **LB-3 (P3)** M13 · The 24h move column now has a visible comparison timestamp and a keyboard explanation of the same window 24 hours earlier. The backend still determines movement.
- [x] **LB-4 (P3)** M13 · A two-column spacer places expanded details under the address.
- [x] **LB-6 (P3, 390)** With the header fixed, the remaining phone overflow is Discover's own (415–669px: the featured rail and market cards) and the Event page's (395px). Leaderboard, Trader, Deployers, Settings and Portfolio fit 390. Same as V-F30, narrowed.
- [x] **LB-5 (P3)** M13 · Reviewed and retained both network cues on purpose. The local badge stays by the title on Portfolio and Settings because each page can initiate signing.

## Cleanup (M8, 2026-12-14)

- [x] **M8-1 (P1, Event)** Switching from Yes to No on 1488 could show the Yes break-even of 17.95¢ under “Cheapest for 500 No” until No loaded. **Fixed in M8.** Venues and the ticket only use estimates for the selected market and side. During a size change the previous estimate stays labelled with its size. Covered by `estimateForSide` tests and `event-side-loading`.
- [x] **M8-2 (P1, Portfolio)** A failed positions read showed “$0.00 at mark” even on other tabs. **Fixed in M8.** An unavailable total is “—”, with a reason. No marks means an unpriced count. A successful empty response still gives $0.00. Covered by `positionTotals` tests and `portfolio-positions-error`.
- [x] **M8-3 (P1, Trader and Leaderboard)** The 30d switch could relabel 7d PnL as 30d before its response arrived. **Fixed in M8.** The switch names both windows while waiting, and Trader labels and chart use the response window. Covered by `trader-window-loading` and a delayed Leaderboard check. The 24h movement comparison is unchanged.
- [x] **M8-4 (P1, network visibility)** At 768px the Testnet badge began at x790. **Fixed in M8.** At 640–1023px the nav gets its own row. The network, wallet and search stay on the first row. The 390px header is unchanged.
- [x] **M8-5 (P1, contrast)** Dimming the previous ticket estimate to 50% left `fg-3` on `surface` at about 2.7:1. Even 80% put `fg-4` at about 4.1:1. **Fixed in M8.** The shared `opacity-stale` treatment keeps text at 95% opacity (about 6.3:1 and 5.3:1 respectively), alongside explicit state labels. Also applied to closed lookup results, which remain selectable.
- [x] **M8-6 (P2, charts)** Keyboard steps change the visible chart readout. The SVG accessible name stays static. Check with a screen reader and announce the value and time on keyboard steps without announcing every pointer move.
- [x] **M8-7 (P3, shell)** At 390px the “/” shortcut tries to focus a hidden search input. Open the search row first. The search button works.
- [x] **M8-8 (P3, Portfolio)** M13 · The Portfolio tab focus outline is inset 2px inside the scrolling strip.
- [x] **M8-9 (P3, wrapping)** M13 addressed the Settings explanation with shorter copy and `text-pretty`. Reassess remaining Discover title and rail wrapping after M11 in M14.
- [ ] **M8-10 (P3, bundle)** Vite still warns about the single JS chunk (806 kB minified, 241 kB gzip). Measure startup and route costs before deciding whether to split it.

## M9 desktop exploration (2026-12-14)

[Review and evidence](explorations/m9/REVIEW.md). Checks below apply to the standalone prototype only. At M9 close D-F1, E-F1, E-F2, E-F4 and E-F10 remained open in production. M11 addressed D-F1.

- [x] **M9-1 (P1, prototype)** Quote and depth asks looked simultaneous. M9 now labels each venue timestamp and explains the separate depth capture before the ladder.
- [x] **M9-2 (P1, prototype)** A failed read reset the side, venue, search and return point. M9 restores them when the recorded response returns.
- [x] **M9-3 (P1, prototype)** Venue buttons exposed a string of unlabeled numbers. M9 names the ask, average fill, cost, break-even and time in each accessible name.
- [x] **M9-4 (P2, prototype)** Inspection could look like a ticket venue change. M9 says which venue is being inspected and keeps the preview explicitly Hyperliquid-only.
- [x] **M9-5 (P2, prototype)** A seven-day sparkline inherited its color from the daily move. M9 uses the first and last closes with the existing neutral band.
- [ ] **M9-6 (P2, direction decision)** One linked example cannot test a dense set of comparable outcomes, ties or competing partial fills. Define ranking eligibility and the lead selection rule before production, then check against more recorded cases.
- [ ] **M9-7 (P2, usability)** Verify the comparison with HIP-4 traders and a screen reader. In particular, check whether users distinguish the venue being inspected from the ticket and can explain why two asks differ.
- [ ] **M9-8 (P3, deferred)** Revisit narrow-screen reading order, table scrolling and ticket access when the owner resumes mobile work.

## M10 shell and shared components (2026-12-14)

Desktop critique 32/40 and technical audit 16/20. No new P0 or P1 findings. The checks used recorded fixtures, keyboard paths and Chrome’s accessibility tree. Screen reader and physical device checks remain outstanding.

- [x] **M10-1 (P2, search)** The initial option label omitted an outcome when the source provided it separately from the question. Fixed in M10 with `searchName`. A synthetic “2027 playoffs” result announced Buffalo Bills, the question, #1488 and 24h volume in its computed name.
- [x] **M10-2 (P2, tables)** Reserving empty arrow slots at 390px wrapped deployer addresses and cut off the first volume column. Fixed in M10 by reserving the inactive slots only at desktop widths. The narrow table still scrolls as before.
- [x] **M10-3 (P2, search accessibility)** After Escape, the list closes but the focused cmdk input still exposes `aria-expanded=true` and points to an absent list. Inspect the library’s rendered attributes on open, dismissal and empty results. Keyboard navigation and reopening work.
- [x] **M10-4 (P2, feed accessibility)** Source count is visible, but source names and fetch details are available only in the label’s hover title. Make them available to keyboard users while keeping one tab stop in the feed.
- [x] **M10-5 (P3, sort affordance)** M13 · Deployers reveals all three sorts with visible arrows and hover and keyboard emphasis. Fixed Leaderboard ordering stays distinct.
- [x] **M10-6 (P2, Discover)** At 1280px, multiple NFL matchups begin with the same truncated competition name in both M8 and M10. Fixed in M11. Teams precede the league in the list and detailed table. Full questions remain available. Verified 16 rows at 1280 and 1440 with the table at the top.

Existing D-F2 covers recovery from empty search. Discover line wrapping remains M8-9. Event’s resolution badge uses the existing 11px label style. Check legibility with traders in M12. PF-6, M8-7, M8-8 and the other parked items remain open.

## M11 Discover (2026-12-14)

[Roadmap and evidence](ROADMAP_M11.md). First desktop critique 31/40. Technical audit after fixes 16/20. No unresolved P0 or P1 within M11.

- [x] **M11-1 (P1, comparison)** A usable list quote could mask an unreliable execution book. M11 checks both levels on each venue using its execution midpoint and ask. One-sided, crossed and over-10¢ books cannot win. Covered by unit tests.
- [x] **M11-2 (P2, status)** M11 keeps “Estimate for 500” and the first side visible even with old books.
- [x] **M11-3 (P2, ranking)** M11 explains the 60-second threshold when all books are old. It withholds the result for stale snapshots.
- [x] **M11-4 (P2, recognition)** M11 links the full outcome count and labels the deployer beside the question.
- [x] **M11-5 (P2, accessibility)** M11 gives linked alternatives question context, ask and venue, plus a description with Pays, movement and comparable notes where available.
- [x] **M11-6 (P3, wrapping)** M11 keeps the compact row close time together and shows Oklahoma City Thunder in full at both desktop targets. The featured context wraps with “winner” beside the league. M8-9 elsewhere stays open.
- [x] **M11-7 (P3, deferred mobile)** At 390px the default page fits. The comparison scrolls horizontally to reveal average fill, cost and break-even. Keep timing and venue identity together when revisiting this with LB-6. The existing chart still overflows on some category views.
- [ ] **M11-8 (P3, fixture stability)** The 390px Event link validation sheet can render its text with two different pixel patterns. The post-logo capture matches a saved pre-M10 image byte for byte. The checked-in reference matches the other pattern. Keep the existing reference pending a fixture rendering fix. A single keyboard run also flagged the Polymarket radio as out of view. A full rerun passed.

PF-6, M8-7, M8-8, PF-3 and the remaining M10 findings stay parked. Event verdicts, pricing, settlement review and tickets remain outside this milestone.

## M12 · Event and execution · 2026-12-15

[Roadmap and verification](ROADMAP_M12.md). Rows marked M12 above retain the original findings for context. The approved decisions supersede any earlier proposed remedies.

- [x] **M12-1 · Estimate and limits**. Cost now leads. Total opening and settlement fees, conditional net and gross payout share the same fill. A simulated 5,000-contract order showed both the cap and average-price warnings. No mainnet estimate certifies a Testnet order. The rail releases when it would clip safeguards.
- [x] **M12-2 · Price trust**. Discover and Event agree on the recorded 1488 books. Blue identifies the lowest displayed full break-even. A ranking requires current reviewed evidence. Checked a fresh comparable pair, displayed ties, partials, failed links, invalid times, old and future books. Inspecting Polymarket leaves the Hyperliquid estimate in place.
- [x] **M12-3 · Handoff and recovery**. Tested the disconnected explanation and keyboard path into search. The reference survived return navigation, cleared on account and chain changes and could be dismissed without losing a typed limit. Approval expiry, a changed checked action and a failed book refresh interrupted review. Retry required a new review. No live trading evidence is implied.
- [x] **M12-4 · Regression audit**. Scoped table overflow to its scroll container, prevented wrapping the reference into a narrow column, and distinguished a missing response from a one-sided book. The keyboard test waits for the first successful fetch.
- [x] **M12-5 (P3, compact desktop)**. At 1024px the comparison needs horizontal scrolling inside its panel to reach Inspect. Keep the aligned five columns at the primary 1280px and 1440px widths. Revisit smaller widths with the deferred narrow-screen work.
- [x] **M12-6 (P3, long settlement notes)**. The owner requested a neutral information tooltip. Full notes for every comparable venue are now available on hover or focus. Escape dismisses them. Automatic matches keep their Review action.
- [x] **M12-7 · Venue link feedback**. Existing links remain reviewable from the venue menu. Review requires no typed note. A refreshed links list could interrupt the creation confirmation. Keep the submitted form mounted and direct the trader to Review link. Return focus to the venue heading after removal.

No remaining in-scope P1 surfaced in the fixture review. The previous closed-fold polling finding, M9-7 trader and screen-reader evidence, PF-6, M11-8 and unrelated page findings remain open.

## M13 · Supporting workspaces · 2026-12-15

The M12 control showed duplicated filter labels, clipped Portfolio focus, Leaderboard details starting under rank, movement timing below the full table and inactive Deployers sorts without a cue. M13 addresses these above. Local network identity remains deliberate. The major trade-off is that methodology now takes a hover or keyboard focus. Coverage, period, movement time, expiry and trading restrictions remain visible. No new in-scope P1 surfaced in the desktop fixture review.

- [x] **M13-1 (P3, compact desktops)** At 1024px the 1080px Deployers table scrolls within 974px. The page itself fits. Check access to Next event and the legend alongside the other wide tables in M14. Both primary desktop widths fit.
- [x] **M13-2 (P3, shared components)** The last consumers of `ui/stat-strip.tsx` now have page-specific layouts. Confirm it remains unused during M14 consolidation and retire it then.

PF-3, LB-2 (920px ranking and 760px activity tables at 390px), LB-6/V-F30 and other responsive work remain deferred. PF-6 and M11-8 retain their original reference images. Screen-reader behavior and real trader comprehension still need direct testing.

## M14 · Consolidation · 2026-12-15

[Review, grouped dispositions and verification](M14_REVIEW.md). No open frontend P0 or P1 reproduced in the recorded paths. See A-7 for selected-book polling, M8-10 for performance and M9-7 for user and assistive technology evidence. The continuous ticker remains an owner exception. Dedicated phone layouts are still deferred.

- [ ] **M14-1 (P3, fixture stability)** Settings at 390px showed a different text raster in the full run. Five replays matched the historical reference. Preserve it until the variation is understood. See also M11-8 and PF-6.
