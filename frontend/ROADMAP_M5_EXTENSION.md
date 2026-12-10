# M5 extension roadmap: automatic venue links, and links up front

Status: **draft, waiting for your decisions** (2026-12-09). Part of M5, so no new milestone letter. The open M5 findings stay parked in `OPEN_FINDINGS.md`. The owner confirmed on 2026-12-09 that "Open on Kalshi" goes to the right market (LA M5-8 is resolved).

## Goal

Three things you asked for:

1. When someone opens Cross, the markets that have a match on Polymarket or Kalshi are already linked. Only the ones the matcher missed need linking by hand.
2. Venue links are prominent on the Event page, near the top where prices are compared, and no longer in a fold at the bottom.
3. (Added 2026-12-09) When a question's outcomes are linked to a Polymarket or Kalshi event, the Outcomes table also lists the participants that only those venues have. Example: the 49ers and Bears in the Super Bowl winner question are on Polymarket, but not on Hyperliquid. Each of these rows says which venue it's on. They can't be traded in Cross, only opened on their venue.

## What I found (checked in the code)

- **A link exists today only because a person confirmed it.** `backend/app/services/links.py` gives the reason: during the original matching tests (the "22 probes"), automatic matching paired the wrong markets. In one case an FOMC search returned a 2024 Belgian election. Automatic links undo that rule on purpose, so this plan adds safety rails instead of trusting the matcher blindly.
  - A link decides which venues Compare venues ranks. A wrong link can name the wrong "cheapest" venue, and that breaks the product's main promise (prices you can trust).
- **The matcher half exists already.** `SuggestionFinder` (`backend/app/services/suggestions.py`) finds candidates on both venues, but only for football three-way matches ("Competition: Team A v Team B" with Team A / Draw / Team B). It:
  - matches team names on word boundaries, with accent folding and aliases;
  - needs the kickoff within 1 day;
  - uses a hand-made map from each league to its Kalshi series.

  It runs only when someone opens the sheet, and it never saves anything.
- **What could be matched**, from the captured snapshot of about 216 questions:

  | Family | Questions | Can it be auto-linked? |
  |---|---|---|
  | Price thresholds (BTC above 58000 at Dec 07 08:00 UTC, xyz:SP500, gold, oil…) | 153 | **No.** Polymarket and Kalshi use different strikes and times (Kalshi often settles at ET hours), so these are Comparable at best and need a person's judgement. |
  | Football three-way matches | 23 | **Yes.** Today's finder works. |
  | NBA games (2-way) | 15 | **Yes, with new code.** Kalshi has per-game series with one market per team. Polymarket lists game events. |
  | NFL games (2-way) | 13 | **Yes, with new code**, as for NBA. |
  | CS2 matches | 6 | Not reliably. Kalshi barely lists esports. |
  | Season winners (NFL, NBA, EPL, UCL) | 4 | **Possible.** Team-per-outcome matching, but venues resolve on different dates. |
  | FOMC rate decision | 1 | **Better linked by hand.** Outcome names differ (hold / cut 25 / cut 50 bps). |

  So automatic links can cover the sports games, about a quarter of the questions and most of what traders compare. Price markets stay manual.
- **Side pairing limits what can be linked.** The backend prices Hyperliquid's first side against the venue market's first outcome. Kalshi's one-market-per-team layout always fits: pick the market whose Yes is Hyperliquid's first team.
  - A Polymarket game market with outcomes "[Lions, Falcons]" fits only when its first outcome is Hyperliquid's first team. When the order is flipped, the matcher skips it and the market can still be linked by hand.
  - Supporting flipped sides would need a `flipped` column and a change to the pricing code, so it's left out.
- **The close-date check from M5 (L-F2) already exists, but only in the frontend.** The matcher needs the same thresholds in Python. A candidate that fails it is never linked automatically.
- **The Event page today:**
  - the "Venue links" fold sits in the right half of the bottom grid, under About and Market spec, folded;
  - Compare venues sits near the top, but it only shows venues that are already linked;
  - nothing on the page says which venues aren't linked, or offers to link them.
- **Settled markets hide Compare venues.** Links still need a place on them.
- **Venue-only participants (goal 3).**
  - The Super Bowl question ("2027 USA National Football League (NFL) winner") has six named outcomes on Hyperliquid, plus a fallback that pays when any other team wins. The fallback is hidden in the UI, as you asked in M3c. So on Hyperliquid, the 49ers and Bears count under that hidden fallback.
  - Buffalo Bills (1488) is linked to Kalshi market `KXSB-27-BUF` in event `KXSB-27`, and to Polymarket market 1357374. Both venue events list every team, so the other teams can be read from the same events.
  - To list them, the backend has to:
    - find the venue event behind a question's links;
    - read all of that event's markets;
    - drop the ones that are already Hyperliquid outcomes.
  - Nothing does this today. `KalshiClient` has no fetch-one-event call, and Polymarket's market call doesn't always return its event. Both are small additions.
  - **Dropping known teams needs care.** Kalshi writes "Buffalo" or "Los Angeles R" where Hyperliquid writes "Buffalo Bills" and "Los Angeles Rams". A loose name match would show the Rams twice, or hide the Chargers. NFL and NBA need a team table (city, nickname, Kalshi short name); NBA/NFL game matching (decision 2b) needs the same table.
- **The close-date check reads the wrong Kalshi time.** `kalshi_quote` uses `close_time`, which on Kalshi is a backstop, not when the market is expected to settle.
  - On a Ligue 1 game, `close_time` is 2 days after kickoff, while `expected_expiration_time` is at the final whistle.
  - On `KXSB-27`, `close_time` is 2029-02-13. That's why Buffalo's Kalshi link shows "Closes 723 days after this market's resolve-by date". The flag is most likely a false alarm. I said in my last report that this link was almost certainly wrong. I take that back: it's probably fine.
  - The matcher's date gate and goal 3 both rely on this time, so the fix belongs here: use `expected_expiration_time` when Kalshi sends it, and fall back to `close_time`.

## Decisions I need from you

1. **How much an automatic link is trusted.**
   - **(a)** Auto links are saved as "Comparable" with source "auto" and a generated note, e.g. "Matched automatically on teams and kickoff (Dec 7 18:00 UTC). Rules not reviewed."
     - They count in Compare venues, with an "Auto-matched" badge on the row. When an auto-matched venue is the cheapest, the verdict says so.
     - A person can **Review** one: the sheet opens with both rule texts and the confirm form, and saving makes it a person-confirmed Identical or Comparable link.
     - Or a person can **Remove** it (see 3).
   - **(b)** The same, but auto links are left out of "cheapest" until a person reviews them. Their asks show in grey.
   - **(c)** Auto links are treated exactly like confirmed ones.

   *Recommendation: (a).* Prices from auto matches are the point of the feature, so (b) hides most of its value. (c) hides that no one read the rules. Auto links can never be Identical, because Identical means a person compared the rules.

   (a) needs:
   - a `source` column on `venue_links`;
   - a `source` field in `types/venue.ts`;
   - a `PATCH /links/{id}` endpoint, plus one hook in `src/api/` to call it.

   That's a change to `src/types` and `src/api`, so I need your OK as with the M5 `url` field.

2. **Which markets the matcher covers in this extension.**
   - **(a)** Football three-way matches only (today's finder, run automatically).
   - **(b)** (a) plus NBA and NFL games on both venues.
   - **(c)** (b) plus season winners.

   *Recommendation: (b).* It covers the games, which are the most-traded comparable markets, and each league can be checked against live venue data. Season winners resolve on very different dates across venues (the 1488 links show gaps of 39 and 723 days), so the close-date check would block most of them anyway. Price markets stay manual under every option.

3. **What happens when a person removes an auto link.**
   - **(a)** The matcher remembers the rejection (venue market and Hyperliquid market) and never links that pair again. A person can still link it by hand.
   - **(b)** The matcher may link it again on its next run.

   *Recommendation: (a).* Otherwise a wrong match comes back every 15 minutes. It needs a small `venue_link_rejections` table.

4. **Where venue links sit on the Event page.**
   - **(a)** Merge them into Compare venues, which becomes "Venues". It lists Hyperliquid, Polymarket and Kalshi on every market.
     - A linked row shows its ask, a Confirmed or Auto-matched badge, the close-date flag, "Open on …", and a row menu with Review and Remove.
     - An unlinked row says "Not linked" with a "Find on Kalshi" button that opens the sheet with that venue picked.
     - The bottom fold goes away.
     - On settled markets, where there are no prices to compare, the same rows show without asks.
   - **(b)** Keep a separate "Venue links" panel, but move it right under Compare venues at full width, always open, with one row per venue (linked, auto-matched or not linked) and its actions.
   - **(c)** (b) plus a line of venue chips in the page header ("Polymarket ✓ · Kalshi —").

   *Recommendation: (a).* A trader decides at Compare venues, so whether each venue is linked, and how much to trust that link, belongs in the same rows. (b) brings back two lists of the same venues one above the other, which decision 2a in M5 set out to avoid.

5. **Where venue-only participants sit in the Outcomes table.**
   - **(a)** Below Hyperliquid's outcomes, under a divider "Not on Hyperliquid · on Polymarket or Kalshi", sorted by implied probability.
   - **(b)** In one ranking with Hyperliquid's outcomes, each venue-only row with a venue badge.

   *Recommendation: (a).* The Buy column only works for Hyperliquid rows. Mixed in, a trader scanning for something to buy hits rows that can't be bought in Cross. Grouping them still shows the whole field on one screen.

   Either way, a venue-only row shows:
   - the participant's name, with a "Polymarket", "Kalshi" or both badge in place of the 24h volume line;
   - its implied probability from the venue mid, with the venue named in the cell's tooltip;
   - "—" for 24h (venue change isn't fetched);
   - in the Buy column, its asks in ¢ with the venue (the cheaper outlined when both venues list it) and an "Open on Polymarket ↗" action in place of Yes/No.

   Opening the row shows the venue's rules and close time, not an order book. These rows are left out of the chart and the Compare menu, because there's no price history for them.

   A team listed on both venues is one row. Participants come only from venue events behind links that pass the close-date check, so a wrong or far-off link can't bring in a whole wrong field of teams.

## Steps (after your decisions)

Backend, matching:

- [x] Kalshi close time: `closesAt` from `expected_expiration_time`, falling back to `close_time`, with tests. Recheck the two 1488 flags.
- [x] Move the close-date thresholds into Python (`backend/app/services/linking_rules.py`), mirroring `CLOSE_GAP_DAYS` in `frontend/src/components/links/linking.ts`, with tests that the two sets of numbers agree.
- [x] Add NBA and NFL game matching (decision 2b), in `game_matching.py` with the team table in `teams.py`. **As built:** Kalshi games first; Polymarket games followed on 2026-12-09. Polymarket's game markets list the away team first while Hyperliquid lists the home team first, so those links are saved **flipped** (a `flipped` column on `venue_links`): quotes and estimates price our first team on Polymarket's second outcome. Either team order now matches:
  - Kalshi game series, mapped by hand as with football;
  - Polymarket game events found by team names and a start time within 1 day;
  - the side-order rule above.
  - Tests use recorded venue responses.
- [x] `AutoLinker` service, in a background task:
  - It runs at startup and then every 15 minutes over the live snapshot, a few venue requests at a time.
  - It skips markets already linked to that venue, and pairs that were rejected (decision 3a).
  - It links only when every named outcome of a question pairs up and each pair passes the close-date check. A question with any unmatched or flagged outcome is left for a person.
  - The whole question is saved in one transaction.
  - **As built: off by default.** It runs only when the backend starts with `CROSS_AUTO_LINK=1` (changed from the plan's opt-out after the dev server's `--reload` started it once; it wrote no links, see Safety).
- [x] Links schema:
  - a `source` column ('person' | 'auto', existing rows become 'person');
  - the `venue_link_rejections` table;
  - `PATCH /links/{id}` to promote a reviewed link;
  - `DELETE` on an auto link records a rejection.
  - Migration and tests.
- [x] Venue-only participants (goal 3):
  - `KalshiClient.fetch_event(event_ticker)` with nested markets;
  - Polymarket event lookup for a market;
  - an NFL/NBA team table (shared with game matching), with the existing fold/alias matching for football clubs;
  - `GET /questions/{id}/venue-outcomes`, which returns each venue-only participant with its quote(s). It skips "Other" or field markets, and events whose links fail the close-date check. **As built:** a link a person confirmed counts as a source even when its close date is flagged, since a person already compared it (the Super Bowl Polymarket link closes 39 days after our resolve-by date). Cached 30 s like other quotes.
  - Tests, including the Rams/Chargers case.
- [x] A one-off dry run against a **copy** of your database, with a report of what would be linked, for you to read before anything is written to the real one.

Frontend:

- [x] `source` in `types/venue.ts` and `useReviewLink` in `src/api/` (needs your OK, decision 1).
- [x] "Venues" section (decision 4a):
  - a row for every venue, linked or not;
  - an Auto-matched badge, using the existing `LinkTypeBadge` with a new variant;
  - the close-date flag;
  - a row menu (Review, Remove);
  - "Find on Polymarket / Kalshi" opens the sheet with the venue picked;
  - the verdict mentions an auto-matched cheapest venue;
  - settled markets get rows without asks.
  - Remove the bottom "Venue links" fold.
- [x] Season-winner questions (added 2026-12-10 at your request): every named team of "2027 NFL winner", "2026/2027 NBA winner", "English Premier League winner", "UEFA Champions League winner" and their kind is auto-linked to its market in the venue's champion event (`futures_matching.py`). **As built:**
  - The event comes from an existing link on that venue (Bills → Polymarket keeps the event you chose), else from the competition's Kalshi series (KXSB, KXNBA, KXPREMIERLEAGUE, KXUCL; La Liga, Serie A, Bundesliga, Ligue 1, Europa and Conference League, NHL are in the table too) or a Polymarket event titled exactly "<competition>: <year> Champion", never "Eastern Conference Champion" or "2nd Place".
  - Teams pair by name: NFL/NBA through the team table, other sports by strict tiers (same words, alias such as PSG, one name inside the other, one shared distinctive word). An ambiguous name pairs with nothing. A discovered event needs at least half of our teams (two at least) to pair.
  - Each venue market must be open and close within 60 days of our resolve-by date (`linking_rules.season_fits`): Polymarket's Super Bowl market ends Apr 1 and Kalshi's KXNBA-27 a month after the Finals, while another season is a year away. The Venues row still shows the close-date note for these.
  - A team the venue doesn't list stays unlinked; the others are linked anyway. A removed auto link stays rejected.
  - Venue-only participants appear for every such question once a link exists, and soccer names are told apart strictly ("Manchester United" is no longer hidden by "Manchester City").
  - Dry run on a copy of your links (2026-12-10): 54 links, 27 per venue, all four questions.
- [x] Outcomes table (decision 5): `VenueOutcome` type and `useVenueOutcomes` hook (a `src/types` / `src/api` change, which needs your OK as in decision 1), the venue-only group, venue-only rows and their opened state. The header count says e.g. "6 outcomes · 26 more on Polymarket and Kalshi".
- [x] Review flow in the sheet: the confirm form opens on an existing auto link, with both rule texts. Saving sends PATCH instead of POST.
- [x] Discover: no layout change. Auto links reach Discover's best-ask columns through `/elsewhere` already. The best-ask tooltip says "auto-matched" where it applies.
- [x] DESIGN.md (Venues section, auto-match badge, review flow), REDESIGN_AUDIT.md row.

Checks:

- [x] Fixture mode: new shots for every Venues row state (linked, auto-matched, not linked, flagged, settled) and the review sheet.
  - The auto-matched state reuses the captured settled links with `source: "auto"` set in a fixture variant, and the shots say so. No fabricated open cross-venue prices.
  - Writes stay refused.
- [x] Fixture mode for goal 3: capture the real `KXSB-27` and Polymarket Super Bowl events once (a read-only request), so the shots show the real field of teams. Shots: Outcomes with venue-only rows, a row on both venues, and an opened venue-only row.
- [x] `focus:check` covers the row menu and "Find on …".
- [x] Build, lint, frontend and backend tests.
- [ ] Critique and audit of the Event page (not run in this pass).

## Safety

- **What happened (2026-12-09):** while the switch was still opt-out, the dev server's `--reload` picked up the new code and started the auto-linker against your real database. I switched it off by default right away. It wrote no links (44 links, all `source='person'`; 0 auto; 0 rejections, checked read-only), but the startup migration did add the `source` column (existing rows set to 'person') and the empty `venue_link_rejections` table.
- In my test runs the matcher writes only to a temporary database or a copy of yours. It writes to your real database only once you start the backend after approving this plan, or when you tell me to run it.
- Auto links are never Identical, never hide that they are automatic, and never survive a rejection (with 3a).
- No trading safeguard changes. The matcher only reads public market data from Polymarket and Kalshi.

## Out of scope

- Price-threshold markets, CS2, FOMC (manual linking stays).
- Venue-only participants on Discover's cards (the Event page only, for now).
- Saying on a venue-only row that Hyperliquid's hidden fallback covers that team (the fallback stays hidden, as you decided in M3c).
- Trading on Polymarket or Kalshi from Cross (see the answer in chat; not on the current roadmap).
- The parked M5 findings in `OPEN_FINDINGS.md`.
