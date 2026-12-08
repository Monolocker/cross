# Milestone 5 roadmap: venue links and the linking tools

Status: **built 2026-12-08 with 1a, 2a, 3b and 4a** (the owner approved every recommendation, including the backend `url` field in 3b). After the M5 critique (28/40) and the linking audit (15/20) the owner had the two P1s fixed in M5 as well: the side pairing named in every tool (L-F1) and a close-date check that flags far-apart markets and blocks Identical (L-F2). The other findings are parked in `OPEN_FINDINGS.md`. Open: the Kalshi page URL format is built from the ticker but couldn't be opened to check (kalshi.com showed a bot check).

Before this, the owner had two post-M4 findings fixed: Compare venues as the page's headline (E-F5) and one Hyperliquid ask per side (E-F3). Every other open finding is parked in `OPEN_FINDINGS.md`. Outbound venue links (E-F4 from the M3d critique) were deferred to this milestone.

## Goal

Finish the Event page. The last legacy-styled part of it is the "Venue links" fold: the list of confirmed links and the two tools that create them, "Find on other venues" (suggestions for football matches) and "Link manually". Linking is the only place the UI writes to your database (POST and DELETE `/links`), and a link decides which venues Compare venues ranks. So the tools should make the rules comparison easy, and make clear what is saved or removed.

Everything is presentational except decision 3 (b), which needs a backend field. Nothing changes in `src/features/`, `src/api/`, `src/hooks/`, `src/types/` or `src/utils/`.

## What I found (checked in the code)

- **Still legacy CSS.** `ElsewhereSection`, `SuggestionsPanel`, `ManualLinkPanel` and `LinkConfirmForm` sit in a `.legacy-dark` wrapper inside the fold (`EventPage.tsx`). They use about 30 old classes (`elsewhere-*`, `suggestion*`, `lookup-*`, `side-toggle*`, `detail-note*`, `match-badge`).
- **The list repeats Compare venues in other units.** Each link shows "There 18.0% / Here 17.9%" as mids, in percent or price depending on the market, and a "difference" in points. Compare venues, just above, shows the same venues' asks in ¢. The Cents Rule says asks outside the order book are ¢ with two decimals.
- **The tools open inline, in half a column.** The fold sits in the right half of the lower grid (about 500px at 1440). The suggestions table, the other venue's full rules text and the confirm form all expand there.
  - The copy says "Compare them with this market's resolution rules below", but this market's rules are in the left column, beside the fold, not below it.
- **Removing a link uses `window.confirm`,** the browser's own dialog. It's unstyled, can't name what's being removed, and some embedded browsers block it.
- **The confirm form is plain HTML.**
  - It uses native radios and a textarea.
  - "Confirm" is disabled with no reason given when a comparable link has no note.
  - Success is a "✓" line, and the form disappears.
- **Suggestions and lookup prices are percentages** (`formatProbability`), not ¢.
- **Lookalikes** (amber Callout) were done in M3c. What's left is E-F38: raw spec keys and dex codes in its copy ("Seconds 60", "xyz").
- **Outbound links (E-F4).** The backend sends `externalId` only:
  - Kalshi: a market ticker.
  - Polymarket: a numeric market id.

  A Polymarket page URL needs the event slug, which the frontend doesn't have, so "Open on Polymarket" can't be built correctly in the frontend alone.
- **Fixture mode** has links (`elsewhere` responses) but no suggestion or lookup responses, and it never opens the linking tools. Writes must stay refused there, as `/exchange` is.

## Decisions I need from you

1. **Where the linking tools open.**
   - **(a)** A wide sheet from the right (720px, Radix Dialog from the installed `radix-ui`, no new dependency). It shows this market's rules and the other venue's rules side by side above the confirm form, so the comparison doesn't depend on the page behind it. Esc closes it, and focus returns to the button that opened it.
   - **(b)** Inline in the fold, as now, restyled on `Panel`, `Table`, `Input` and `Button`.
   - **(c)** A centered dialog.

   *Recommendation: (a).* Judging two rule texts is the whole task, and the sheet can show both at full width. (c) is too narrow for the rules side by side, and (b) keeps them half a column apart.

2. **What the "Venue links" fold lists.**
   - **(a)** A compact management list with no prices: venue badge, link-type badge, the other market's title, the note, when the quote was taken and when that market closes, and Remove. Compare venues, above, is where the prices are.
   - **(b)** The same list, plus each venue's ask in ¢ (`AskValue`), replacing "There/Here" mids.

   *Recommendation: (a).* Two price displays of the same venues, one above the other, is the E-F3 problem again.

3. **"Open on Polymarket / Kalshi" (E-F4).**
   - **(a)** Kalshi only, built from the ticker (`kalshi.com/markets/{ticker}`), checked against a real market. Polymarket rows keep "In-app soon".
   - **(b)** The backend adds a `url` to each quote. Polymarket's Gamma API returns the event slug with the market. Then both venues get an equal "Open on …" action in Compare venues' action cell and in the list. This is a backend change (models, services, tests) and a new field in `types/venue.ts`, so it needs your OK.
   - **(c)** Defer again.

   *Recommendation: (b).* It also answers the critique's question about a "Ticket" button only on Hyperliquid's row nudging traders toward the dearer venue. If you want M5 frontend-only, (a) is safe for Kalshi.

4. **Removing a link.**
   - **(a)** A styled confirmation (Radix AlertDialog) naming the venue, the other market and this outcome: "Remove the Kalshi link for Buffalo Bills? Compare venues will stop ranking Kalshi for this outcome." The confirm is the `danger` Button, and focus starts on Cancel.
   - **(b)** Keep `window.confirm`.

   *Recommendation: (a).* It's a delete of something curated by hand.

## Work

### 1. Venue links list (decision 2)
- [x] Rebuild the list on the design system, out of `.legacy-dark`, following decision 2.
- [x] Use the existing `VenueBadge` and `LinkTypeBadge`.
- [x] Times UTC first, local second.
- [x] The fold's "Elsewhere" h3 goes (the fold already says "Venue links").
- [x] Empty state, plus the two tool buttons as secondary Buttons.

### 2. Linking tools (decision 1)
- [x] Suggestions and manual lookup in the chosen container:
  - venue as a `SegmentedControl`;
  - reference as an `Input`, with the hint as helper text rather than only a placeholder;
  - results as a radio list with the title, side, ask in ¢ (`formatAsk`), status and close time.
- [x] This market's rules next to the other venue's, using RulesPanel's text.
- [x] Loading, empty, error with Try again, and "already linked" states.

### 3. Confirm form
- [x] Radio group and textarea on the design system.
- [x] The note required for "Comparable", with `aria-invalid` and a visible reason while Confirm is unavailable.
- [x] The exact write named on the button ("Confirm 1 link on Kalshi").
- [x] A success state that says what was saved and that Compare venues now includes it.
- [x] Errors in an error `Callout`.

### 4. Remove (decision 4)
- [x] Styled confirmation and a pending state.
- [x] Focus returns to the list afterwards.

### 5. Outbound links (decision 3)
- [x] Per the decision.
- [x] Links open in a new tab with `rel="noopener noreferrer"` and an external-link icon, and their name says where they go.

### 6. Compare venues' empty-venue line
- [x] "Link it to Polymarket or Kalshi under Venue links" becomes a link button that opens the linking tools (with decision 1a, the sheet) instead of sending the trader to scroll.

### 7. Lookalikes copy (E-F38)
- [x] Readable labels for the spec keys and dex codes in `LookalikesSection`. The copy only, through a small pure function next to the component.

### 8. Fixture mode and checks
- [x] Capture suggestion and lookup responses from the real backend into `tests/fixtures/` (read-only GETs).
- [x] Refuse POST and DELETE `/links` in fixture mode, with a visible error.
- [x] New shots:
  - the fold's list;
  - empty links;
  - each tool open (results, chosen market, note missing);
  - the remove confirmation;
  - a refused write.
- [x] Add the sheet (or panel) to `focus:check`: open, Tab through, Esc, focus returns.
- [x] Delete the legacy CSS for these four components.
- [x] Update DESIGN.md and REDESIGN_AUDIT.md.
- [x] Re-run the Event critique and an audit of the linking tools.

## Out of scope

- Portfolio (M6). Leaderboard, Trader, Deployers and Settings (M7). Deleting `index.css` (M8).
- The findings in `OPEN_FINDINGS.md`, except E-F38 (step 7) and, with decision 3b, the critique's question about equal venue actions.
- The suggestion engine itself (football matches only) and the link rules (identical vs comparable, a note required for comparable). Both stay as they are.
- Writing to your database while building. The tools are exercised in fixture mode, where writes are refused. I'll ask before any real POST or DELETE `/links`.
