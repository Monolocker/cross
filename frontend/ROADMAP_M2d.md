# Milestone 2d roadmap: filters inside each category

Status: **done.** All four decisions approved as recommended. The backend change is `1860b26`.

## Goal

Inside a category, a trader can narrow the list one level further, as on Hyperliquid's outcomes page:

- **Sports** by sport: Football, Soccer, Basketball, eSports, and any other sport that gets listed. Each has its ball (or a controller for eSports) beside it.
- **Crypto** by asset: BTC, ETH, HYPE, ZEC, SOL… Each has its logo, busiest first.
- **Tradfi** by asset: XYZ100, CL, ANT, SP500, DRAM, NVDA, GOLD… Each has its logo, busiest first.
- **Econ** has 4 outcomes today, so it gets no sub-filter.

Each item shows its outcome count, as the category chips do.

**Behavior stays the same.** Category, Deployer, Closes, Sort, tabs, grouping, polling and the Event page don't change, and every URL that works today keeps working.

## What I found in the data

- **Sport and league** are in Hyperliquid's own market spec (`sport:Football`, `competition:NFL`, `competition:Spanish La Liga`, `competition:CS2: PGL Major Singapore S3`). But `GET /markets` carries them for only 34 of 156 sports outcomes. The rest (tournament winners, soccer draws, outcomes inside a question) keep them on their *question's* spec, which the list doesn't include.
- **Assets** are already on every price market (`underlying`: `BTC`, `xyz:GOLD`). Today's live list: BTC 64, ETH 16, HYPE 10, ZEC 3, SOL 1; xyz:CL 11, XYZ100 9, ANT 8, SP500 8, DRAM 2, and one each for MU, SKHX, SNDK, SILVER, GOLD, SPCX, NVDA.
- **Logos:** Hyperliquid's app serves an icon per coin at `app.hyperliquid.xyz/coins/{coin}.svg`. I checked BTC, ETH, HYPE, ZEC, xyz:GOLD, xyz:NVDA, xyz:SP500 and xyz:XYZ100, and all return SVGs. This URL is not in Hyperliquid's docs. The logos belong to their owners; like Hyperliquid's own app, we'd show them only to identify the asset.

## Decisions I need from you

1. **Where the sub-filters live.**
   - **(a)** A nested list in a new left sidebar, as in your reference. Category rows expand to their sub-items, each with an icon and count, and the list replaces the category chips. Cost: the main column loses about 240px at 1440 wide, so cards drop to 2 per row (6 cards become 3 rows) and the table's Market column truncates more.
   - **(b)** A second row of chips under the category chips, shown only once a category is picked. Each chip has its icon and count, with "+ N more" when the list is long. It's the same nesting with no width lost.

   *Recommendation: (b).* It keeps the dense table and the 3-up cards, and the hierarchy (category, then sport or asset) reads the same. Pick (a) if the sidebar look matters more than width.

2. **Where sport comes from.**
   - **(a)** The backend adds `sport` and `competition` to each market in `GET /markets`, read from the market's spec or, failing that, its question's spec. It's Hyperliquid's own data, so nothing is guessed. That's backend work, run as its own session in a worktree as before, and you merge it.
   - **(b)** The frontend guesses from titles ("NFL…" → Football, "La Liga…" → Soccer). That's fragile: a new league lands in "Other" until someone adds it.

   *Recommendation: (a).* The frontend groups by `sport` and shows "Other" only for markets whose spec has none.

3. **Logos and balls.**
   - **Sport icons:** small SVGs I draw for the repo (American football, soccer ball, basketball, an eSports controller, and a generic trophy for any other sport). They're one color in our ink tokens, with no dependency and nothing copied.
   - **Asset logos:**
     - **(a)** Hyperliquid's coin icons, loaded straight from `app.hyperliquid.xyz` with lazy loading. If one fails, a monogram tile (the ticker's first letters) takes its place. The browser already talks to Hyperliquid (the live book socket), so this adds no new party. In fixture mode the icons are captured and served locally, so screenshots repeat.
     - **(b)** The same icons, proxied and cached by our backend (more backend work).
     - **(c)** Monogram tiles only, no logos.

   *Recommendation: icons as described, and (a) for logos.* Because the URL isn't documented, the monogram fallback keeps the list readable if Hyperliquid moves it.

4. **Which items show, and the URL.**
   - **Assets:** every asset with at least one outcome in the current view, busiest by 24h volume first. Up to 8 show, then "+ N more" reveals the rest.
   - **Sports:** every sport present, by outcome count.
   - **URL:** `?category=sports&sport=soccer`, `?category=crypto&asset=BTC`, `?category=tradfi&asset=xyz:GOLD`. Picking another category clears the sub-filter, and an active one shows as a removable "Soccer ×" chip like the other filters.
   - **Follow-through:** the featured panel and the table follow the sub-filter, so "Soccer" features soccer.

   *Recommendation: as listed.*

## Steps

### 0. Data (if decision 2 is (a))
- [x] Backend session: `sport` and `competition` on each `GET /markets` item, from the market spec or its question's spec, with tests. You merge it.
- [x] `src/types/market.ts`: the two new optional fields. That's additive only.
- [x] Re-capture fixtures so they carry `sport`, and capture the coin icons for fixture mode.

### 1. Pure logic, next to the components (`src/components/discover/`)
- [x] `subFilters(markets, category)`: the sub-items with counts and volume order. `filterBySub(markets, sub)`. Both unit-tested.
- [x] URL: `sport` and `asset` params in `shell/location.ts`, with read/write round-trip tests. Unknown values fall back to none.

### 2. Icons
- [x] `SportIcon` (football, soccer, basketball, eSports, trophy fallback) and `AssetLogo` (Hyperliquid icon, monogram fallback, `alt` = ticker), both decorative next to their text label.

### 3. UI (per decision 1)
- [x] The sub-filter row or sidebar, with counts, "+ N more", the active state on our tokens, keyboard operable, and `aria-pressed` on the chips.
- [x] An active sub-filter chip in "Filtered by", and Clear all clears it.
- [x] States: hidden while loading or on error; an item with 0 in the other filters is disabled (as the category chips do today).

### 4. Docs
- [x] DESIGN.md (sub-filter component, icon rules), REDESIGN_AUDIT.md, this file ticked.

### 5. Verify
- [x] Build, lint and tests pass.
- [x] Screenshots: Sports with Soccer, Crypto with BTC, Tradfi with its asset row expanded, and an icon that fails to load (monogram), all diffed against the M2c baseline.
- [x] Keyboard walkthrough, contrast check (icons beside text, monogram tiles), design critique pass.

### 6. Hand-off
- [x] Report with screenshots and a suggested commit message. I commit and push only if you ask me to, as you did for M2c.

## Out of scope
- A third level (league inside a sport, for example NFL inside Football). Easy to add once `competition` is in the data; say if you want it.
- Sub-filters for Econ, team logos, and phone layouts.
