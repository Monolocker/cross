// Screenshots every page in fixture mode at desktop and phone widths.
//
//   npm run build && npx vite preview --port 4173 --strictPort &
//   npm run screenshots -- --out tests/screenshots/baseline   (or omit --out for tests/screenshots/latest)
//
// Options:
//   --out <dir>     where PNGs go (default tests/screenshots/latest)
//   --base <url>    the app (default http://localhost:4173)
//   --width <px>    run just one configured viewport in its own session
//   --only <name>   one shot by name (repeatable)
//
// Every shot is a full-page PNG named <name>@<width>.png (up to
// MAX_HEIGHT tall), taken with CSS animations disabled (the feed ticker
// would otherwise move).

import { execFileSync } from 'node:child_process'
import { mkdir, readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { announceWallets, loadConfig, writeInstallFile } from './install.mjs'

const width = arg('width')
const SESSION = width ? `cross-fixtures-${width}` : 'cross-fixtures'
const CLI_CONFIG = join(dirname(fileURLToPath(import.meta.url)), 'cli.config.json')
// Chromium tiles (and repeats) captures taller than ~16k px, and the
// full Discover table is ~22k px. Shots stop at this height; the
// overflow width is kept, so a page wider than the viewport shows it.
const MAX_HEIGHT = 8000
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
].filter((viewport) => width === undefined || String(viewport.width) === width)
if (VIEWPORTS.length === 0) throw new Error(`Unknown viewport width: ${width}`)

function arg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`)
  return index === -1 ? fallback : process.argv[index + 1]
}
const only = process.argv.flatMap((value, index) => (process.argv[index - 1] === '--only' ? [value] : []))
const outDir = resolve(arg('out', 'tests/screenshots/latest'))
const base = arg('base', 'http://localhost:4173').replace(/\/$/, '')

const { manifest, config } = await loadConfig()
const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures')
const m = manifest.markets

// The market list endpoint, for the shots that make it slow or fail.
const MARKETS_URL = JSON.stringify(`${config.apiBase}/markets`)
// Every candles request, for the Event chart error state.
const CANDLES_URL = JSON.stringify(`${config.apiBase}/markets/*/candles**`)

// name -> the URL query that opens it (every page has one since M1),
// plus optional code to run before loading (`before`, e.g. a page.route
// that overrides a fixture) and before the shot (`action`). Page routes
// win over the fixture's context routes and are removed after each shot.
// The captured 1488 No estimate with Polymarket's row replaced by the
// backend's "cannot price No" error row, for event-outcome-no-unavailable.
async function noSideUnavailable() {
  const file = manifest.routes[`/markets/${manifest.markets.multiOutcome}/execution?size=500&side=1`].file
  const body = JSON.parse(await readFile(join(FIXTURES, file), 'utf8'))
  body.venues = body.venues.map((venue) =>
    venue.venue === 'polymarket'
      ? {
          // What the backend serializes for an error row: identity, defaults, the error.
          venue: venue.venue,
          externalId: venue.externalId,
          title: venue.title,
          matchLevel: venue.matchLevel,
          filled: 0,
          unfilled: 0,
          bestAsk: null,
          mid: null,
          averagePrice: null,
          slippage: null,
          feeNow: 0,
          feeIfWins: 0,
          costPerContract: null,
          breakEven: null,
          feeBasis: '',
          warnings: [],
          bookTime: null,
          error: 'No-side estimates not available for this venue yet',
        }
      : venue,
  )
  return body
}

// The captured market list with one lookalike added to the tight-price
// market, for event-lookalike-warning: no live market had a lookalike
// when the fixtures were captured (M3c, critique E-F9). The other
// market is a real fixture market, so its Open link works.
// The markets list with the three-venue outcome moved under the La Liga
// match question (769), so "Find on other venues" opens on a market the
// suggestion finder covers, against the captured 769 suggestions.
// The captured 1488 links with the Kalshi one marked automatic (M5
// extension), for event-venues-auto and event-link-review. Quotes and
// prices stay as captured; only the source and its generated note change.
async function withAutoLink() {
  const body = JSON.parse(await readFile(join(FIXTURES, manifest.routes[`/markets/${m.multiOutcome}/elsewhere`].file), 'utf8'))
  return body.map((entry) =>
    entry.link.venue === 'kalshi'
      ? { ...entry, link: { ...entry.link, source: 'auto', note: 'Matched automatically on teams and kickoff. Rules not reviewed.' } }
      : entry,
  )
}

// The captured 1488 Yes estimate priced on Hyperliquid alone, for shots
// that route its links away: the backend prices only linked venues.
async function hyperliquidOnlyEstimate() {
  const file = manifest.routes[`/markets/${m.multiOutcome}/execution?size=500`].file
  const body = JSON.parse(await readFile(join(FIXTURES, file), 'utf8'))
  body.venues = body.venues.filter((venue) => venue.venue === 'hyperliquid')
  return body
}

// The match suggestion uses a synthetic parent. Keep the detail's rules
// consistent with that question rather than showing the NFL championship.
async function matchDetail() {
  const file = manifest.routes[`/markets/${m.multiOutcome}`].file
  const body = JSON.parse(await readFile(join(FIXTURES, file), 'utf8'))
  body.rules = 'Simulated match. Yes if Athletic Club wins in regulation time, including stoppage time.'
  body.question = 'Will Athletic Club beat Real Madrid?'
  body.questionGroup.rules = body.rules
  body.questionGroup.title = 'Spanish La Liga Matchday 15: Athletic Club v Real Madrid'
  body.parent = { ...body.parent, id: '769', title: body.questionGroup.title, outcomeLabel: 'Athletic Club' }
  return body
}

async function asFootballMatch() {
  const body = JSON.parse(await readFile(join(FIXTURES, manifest.routes['/markets'].file), 'utf8'))
  const list = Array.isArray(body) ? body : body.markets
  const target = list.find((market) => market.id === m.multiOutcome)
  const detail = await matchDetail()
  target.parent = detail.parent
  target.question = detail.question
  return body
}

async function withLookalike() {
  const body = JSON.parse(await readFile(join(FIXTURES, manifest.routes['/markets'].file), 'utf8'))
  const list = Array.isArray(body) ? body : body.markets
  const target = list.find((market) => market.id === m.tightPrice)
  target.lookalikes = [
    {
      marketId: '53927',
      venue: target.venue,
      differences: [
        { key: 'seconds', thisValue: '3', otherValue: '60' },
        { key: 'priceDescription', thisValue: 'xyz:CL-USDC perp mark', otherValue: 'xyz:CL-USDC oracle price' },
      ],
    },
  ]
  return body
}

// The captured market list with the first featured market's book made
// wide, for discover-featured-wide: no featured market had a wide book
// when the fixtures were captured (M3d, critique D-F2).
async function withWideFeatured() {
  const body = JSON.parse(await readFile(join(FIXTURES, manifest.routes['/markets'].file), 'utf8'))
  const list = Array.isArray(body) ? body : body.markets
  const target = list.find((market) => market.id === '53189')
  target.book = { ...target.book, quality: 'wide', bid: target.book.ask - 0.04, spread: 0.04 }
  return body
}

// A soccer match whose lead outcome is Brighton (55683); the watched one
// is Nottingham Forest, for discover-watched-non-lead (critique D-F3).
const WATCHED_NON_LEAD = '55681'

// Code for a shot's `before`: localStorage written on the app's origin
// before the first load (M4: seeding after a load and reloading made
// discover-watched-non-lead land a sub-pixel off now and then).
function seedStorage(entries) {
  return `if (!page.url().startsWith(${JSON.stringify(base)})) await page.goto(${JSON.stringify(base + '/')});
      await page.evaluate((entries) => { for (const [key, value] of entries) localStorage.setItem(key, value); }, ${JSON.stringify(entries)});`
}
function clearStorage(keys) {
  return `await page.evaluate((keys) => { for (const key of keys) localStorage.removeItem(key); }, ${JSON.stringify(keys)});`
}

// The read-only fixture wallet (install.mjs), remembered so the app
// reconnects to it silently on load, for the testnet ticket shots.
const WALLET_KEYS = ['cross.fixture.wallet', 'cross.wallet.rdns']
const WITH_WALLET = seedStorage([
  ['cross.fixture.wallet', '1'],
  ['cross.wallet.rdns', 'test.cross.fixture'],
])
const WITHOUT_WALLET = clearStorage(WALLET_KEYS)
// M6: a made-up trading key for the fixture wallet, in sessionStorage
// where the app keeps one. Private key 0x…c6 holds nothing anywhere, and
// fixture mode answers every /exchange call with a refusal, so Sell and
// Cancel show a result without anything being sent.
const FIXTURE_AGENT = {
  privateKey: '0x00000000000000000000000000000000000000000000000000000000000000c6',
  address: '0x1745ceba112b0a41638e235ec59b35adf37b70ab',
  name: 'cross fixture',
  approvedAt: Date.parse('2026-12-04T09:00:00Z'),
  validUntil: Date.parse('2027-12-04T09:00:00Z'),
}
const AGENT_KEY = `cross.agent.testnet.${'0x00000000000000000000000000000000c0ffee01'}`
const WITH_KEY = `${WITH_WALLET}
      await page.evaluate(([key, value]) => sessionStorage.setItem(key, value), ${JSON.stringify([AGENT_KEY, JSON.stringify(FIXTURE_AGENT)])});`
const WITHOUT_KEY = `${WITHOUT_WALLET}
      await page.evaluate((key) => sessionStorage.removeItem(key), ${JSON.stringify(AGENT_KEY)});`
// Overrides one testnet /info request type for a shot (page routes run
// before fixture mode's context routes; everything else falls through).
// mode: 'empty' answers with no activity, 'hang' never answers (loading),
// 'fail' is a 500 (the error state, after the app's one retry).
function overrideInfo(type, mode) {
  return `await page.route('https://api.hyperliquid-testnet.xyz/info', async (route) => {
        let body = {};
        try { body = route.request().postDataJSON() ?? {}; } catch { body = {}; }
        if (route.request().method() !== 'POST' || body.type !== ${JSON.stringify(type)}) return route.fallback();
        const headers = { 'access-control-allow-origin': '*' };
        if (${JSON.stringify(mode)} === 'hang') return new Promise(() => {});
        if (${JSON.stringify(mode)} === 'fail') return route.fulfill({ status: 500, headers, body: 'fixture: failed on purpose' });
        return route.fulfill({ status: 200, contentType: 'application/json', headers, body: JSON.stringify(${JSON.stringify(type)} === 'spotClearinghouseState' ? { balances: [] } : []) });
      });`
}
// Fills the Sell dialog's slippage with the suggested 0.05.
const SELL_SLIPPAGE = `await page.getByLabel('Slippage (−)').fill('0.05'); await page.waitForTimeout(300);`
// Opens Portfolio's ticket fold and picks testnet outcome 20115, whose
// Yes book is the fixture's (bid 0.40, ask 0.42).
const OPEN_TICKET = `await page.getByText('Place a Testnet order').click();
      await page.getByRole('combobox', { name: 'Search Testnet outcomes' }).fill('BTC-USD above 100000 on Oct 01');
      await page.getByRole('option', { name: /BTC-USD above 100000 on Oct 01/ }).first().waitFor();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(600);`
function fillOrder(price, size) {
  return `${OPEN_TICKET}
      await page.getByLabel('Price (0 to 1)').fill(${JSON.stringify(price)});
      await page.getByLabel('Contracts').fill(${JSON.stringify(size)});
      await page.waitForTimeout(300);`
}

// Use the header button where the search input is initially hidden.
function searchFor(query) {
  return `const input = page.locator('[data-slot=command-input]');
      if (await input.isVisible()) await page.keyboard.press('/');
      else await page.getByRole('button', { name: 'Search markets', exact: true }).click();
      await input.fill(${JSON.stringify(query)});
      await page.getByRole('option').first().waitFor({ timeout: 4000 });`
}

// The recorded books predate the fixture clock by over a minute. Only
// these synthetic cases move them forward to exercise ranking and ties.
const leadPath = `/markets/${m.multiOutcome}/execution?size=500`
const leadUrl = JSON.stringify(config.apiBase + leadPath)
const linksUrl = JSON.stringify(config.apiBase + '/elsewhere')
const estimate = JSON.parse(await readFile(join(FIXTURES, manifest.routes[leadPath].file), 'utf8'))
function comparisonCase(mode) {
  const body = structuredClone(estimate)
  const hl = body.venues.find((row) => row.venue === 'hyperliquid')
  const pm = body.venues.find((row) => row.venue === 'polymarket')
  for (const row of body.venues) row.bookTime = new Date(config.frozenAtMs - 20000).toISOString()
  if (mode === 'tie') pm.breakEven = hl.breakEven
  if (mode === 'partial') {
    hl.filled = 265
    hl.unfilled = 235
    pm.mid = null
  }
  return `await page.route(${leadUrl}, route => route.fulfill({ json: ${JSON.stringify(body)}, headers: {'access-control-allow-origin':'*'} }));`
}
// #1488 is fifth by volume and has recorded execution data on all three venues.
const showBills = `await page.getByRole('button', { name: 'Previous featured market' }).click();
  await page.getByRole('link', { name: /Open market: Buffalo Bills/ }).waitFor();`
const waitForListAsk = `await page.getByRole('button', { name: 'Retry estimate' }).waitFor({ timeout: 5500 });`
const autoIndex = await withAutoLink()
// Limit the list to a recorded oil market with a complete execution response.
const oil = JSON.parse(await readFile(join(FIXTURES, manifest.routes['/markets'].file), 'utf8'))
  .filter((market) => market.id === m.tightPrice)
const SHOTS = [
  ...['fresh', 'tie', 'partial'].map((mode) => ({
    name: 'discover-compare-' + mode,
    query: '',
    before: comparisonCase(mode),
    action: showBills,
    viewportOnly: true,
  })),
  {
    name: 'discover-compare-error',
    query: '',
    viewportOnly: true,
    before: `await page.route(${leadUrl},route => route.fulfill({status:503,body:'Unavailable'}));`,
    action: `${showBills} ${waitForListAsk}`,
  },
  { name: 'discover-links-pending', query: '', viewportOnly: true, before: `await page.route(${linksUrl},()=>{});` },
  {
    name: 'discover-links-error',
    query: '',
    viewportOnly: true,
    before: `await page.route(${linksUrl},route => route.fulfill({status:503,body:'Unavailable'}));`,
    action: `await page.getByRole('button',{ name: 'Retry links' }).waitFor({ timeout: 5500 }); ${waitForListAsk}`,
  },
  {
    name: 'discover-no-links',
    action: waitForListAsk,
    query: '',
    viewportOnly: true,
    before: `await page.route(${linksUrl},route => route.fulfill({json:[],headers:{'access-control-allow-origin':'*'}}));`,
  },
  { name: 'discover-sort', query: '', action: `${waitForListAsk} await page.getByRole('combobox', {name: /^Sort:/}).click();`, viewportOnly: true },
  {
    name: 'discover-live',
    query: '?sort=live',
    action: `await page.getByText('No confirmed live events').waitFor();`,
    viewportOnly: true,
  },
  { name: 'discover', query: '', action: waitForListAsk },
  // M2 Discover states.
  { name: 'discover-gaps', query: '?tab=gaps' },
  { name: 'discover-filtered', query: '?category=sports&closes=1-7d&sort=soonest' },
  { name: 'discover-watchlist-empty', query: '?tab=watchlist' },
  { name: 'discover-loading', query: '', before: `await page.route(${MARKETS_URL}, () => {});` },
  {
    name: 'discover-error',
    query: '',
    before: `await page.route(${MARKETS_URL}, (route) => route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ detail: 'Upstream timeout' }) }));`,
    // The query retries once before showing the error.
    action: `await page.waitForTimeout(2500);`,
  },
  {
    // Loaded fine, then every refresh fails and 2 minutes pass: the
    // stale check (15 s tick) dims the table and says how old it is.
    name: 'discover-stale',
    query: '',
    action: `await page.route(${MARKETS_URL}, (route) => route.fulfill({ status: 503, body: 'down' }));
      await page.clock.setFixedTime(${config.frozenAtMs} + 120000);
      await page.waitForTimeout(16000);`,
    after: `await page.clock.setFixedTime(${config.frozenAtMs});`,
  },
  {
    name: 'discover-featured-page3',
    query: '',
    action: `await page.getByRole('button', { name: 'Next featured market' }).click();
      await page.getByRole('button', { name: 'Next featured market' }).click();
      ${waitForListAsk}`,
  },
  {
    name: 'discover-compare-note',
    keepScroll: true,
    query: '',
    viewportOnly: true,
    action: `${showBills} const venue = page.getByRole('region', { name: 'Featured comparison' }).getByText('Polymarket', { exact: true });
      await venue.scrollIntoViewIfNeeded();
      await venue.hover();
      await page.getByRole('tooltip').filter({hasText:/Comparable:/}).waitFor();`,
  },
  {
    name: 'discover-compare-auto',
    keepScroll: true,
    query: '',
    viewportOnly: true,
    before: `await page.route(${linksUrl}, route => route.fulfill({ json: ${JSON.stringify(autoIndex)}, headers: {'access-control-allow-origin':'*'} }));`,
    action: `${showBills} const venue = page.getByRole('region', { name: 'Featured comparison' }).getByText('Kalshi', { exact: true });
      await venue.scrollIntoViewIfNeeded();
      await venue.hover();
      await page.getByRole('tooltip').filter({hasText:/Auto · unreviewed:/}).waitFor();`,
  },
  // M3d: the featured panel carries the cards' flags (a wide book here).
  {
    name: 'discover-featured-wide',
    action: waitForListAsk,
    query: '',
    before: `await page.route(${MARKETS_URL}, (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: ${JSON.stringify(JSON.stringify(await withWideFeatured()))} }));`,
  },
  // M3d: a card whose watched outcome isn't its lead keeps a filled star.
  {
    name: 'discover-watched-non-lead',
    action: waitForListAsk,
    query: '',
    before: seedStorage([['cross.watchlist', JSON.stringify([WATCHED_NON_LEAD])]]),
    after: clearStorage(['cross.watchlist']),
  },
  // M2c buckets with a filter applied (All markets, closes in 1–7 days).
  { name: 'discover-buckets-filtered', query: '?closes=1-7d' },
  // A category page, as the "Crypto ›" bucket title opens it.
  { name: 'discover-category', query: '?category=crypto', action: waitForListAsk },
  { name: 'discover-econ', query: '?category=econ', action: waitForListAsk },
  ...['crypto', 'econ', 'tradfi'].map((category) => ({
    name: 'discover-' + category + '-page2',
    query: '?category=' + category,
    action: `await page.getByRole('button', { name: 'Next featured market' }).click();
      await page.mouse.move(0, 0);
      await page.getByRole('region', { name: 'Featured comparison' }).getByRole('table').waitFor({ timeout: 5500 });`,
    viewportOnly: true,
  })),
  // M2d filters inside a category: a sport, an asset, the asset row
  // opened past its first 8, and a coin icon that fails (monogram).
  { name: 'discover-sports-soccer', query: '?category=sports&sport=soccer' },
  { name: 'discover-crypto-btc', query: '?category=crypto&asset=BTC', action: waitForListAsk },
  {
    name: 'discover-tradfi-oil',
    query: '?category=tradfi&asset=xyz%3ACL',
    before: `await page.route(${MARKETS_URL}, route => route.fulfill({ json: ${JSON.stringify(oil)}, headers: {'access-control-allow-origin':'*'} }));`,
    viewportOnly: true,
  },
  {
    name: 'discover-tradfi-more',
    query: '?category=tradfi',
    action: `${waitForListAsk} await page.getByRole('button', { name: /more$/ }).click(); await page.waitForTimeout(300);`,
  },
  {
    name: 'discover-icon-fallback',
    query: '?category=crypto',
    action: waitForListAsk,
    before: `await page.route('https://app.hyperliquid.xyz/coins/BTC.svg', (route) => route.fulfill({ status: 404, body: 'gone' }));`,
  },
  // The header search, focused with "/" (trending list open).
  { name: 'search-open', query: '', action: `await page.keyboard.press('/'); await page.waitForTimeout(200);` },
  {
    name: 'search-empty', query: '', viewportOnly: true,
    action: `await page.keyboard.press('/'); await page.getByRole('combobox', { name: 'Search markets' }).fill('zzz-no-such-outcome'); await page.getByText(/No market matches/).waitFor();`,
  },
  {
    name: 'shell-feed-sources', query: '', viewportOnly: true,
    action: `await page.keyboard.press('Tab'); await page.locator('[data-feed-sources]').focus(); await page.getByRole('tooltip').waitFor(); await page.waitForTimeout(300);`,
  },
  { name: 'search-buffalo', query: '', action: searchFor('Buffalo'), viewportOnly: true },
  {
    name: 'search-asset-fallback',
    query: '',
    before: `await page.route('https://app.hyperliquid.xyz/coins/BTC.svg', (route) => route.fulfill({ status: 404, body: 'gone' }));`,
    action: searchFor('BTC'),
    viewportOnly: true,
  },
  ...[true, false].map((installed) => ({
    name: installed ? 'wallet-picker' : 'wallet-picker-missing',
    query: '?view=settings',
    viewportOnly: true,
    action: `${installed ? announceWallets : ''}
      await page.locator('main').getByRole('button', { name: 'Connect wallet' }).press('Enter');
      const picker = page.getByRole('dialog', { name: 'Connect wallet' });
      await picker.getByRole('${installed ? 'button' : 'link'}', { name: /${installed ? 'Connect' : 'Get'} MetaMask/ }).waitFor();`,
  })),
  {
    name: 'shell-wallet-menu',
    query: '?view=portfolio',
    before: WITH_WALLET,
    action: `await page.locator('header button[title$="via Fixture wallet"]').click({ timeout: 4000 });
      await page.getByRole('menuitem', { name: 'My dashboard' }).waitFor({ timeout: 4000 });`,
    after: WITHOUT_WALLET,
    viewportOnly: true,
  },
  {
    name: 'shell-feed-error',
    query: '',
    before: `await page.route(${JSON.stringify(config.apiBase + '/feed')}, (route) => route.fulfill({ status: 503, headers: { 'access-control-allow-origin': '*' }, body: 'Unavailable' }));`,
    action: `await page.getByText('Headlines unavailable.').waitFor({ timeout: 10000 });`,
    viewportOnly: true,
  },
  ...['fresh', 'tie', 'partial'].map((mode) => ({
    name: 'event-' + mode,
    query: `?market=${m.multiOutcome}`,
    before: comparisonCase(mode),
    viewportOnly: true,
  })),
  {
    name: 'event-settlement-tip',
    query: `?market=${m.multiOutcome}`,
    action: `await page.getByRole('button', { name: 'Settlement rules differ' }).hover();
      await page.getByRole('tooltip').waitFor();
      await page.waitForTimeout(200);`,
    viewportOnly: true,
  },
  {
    name: 'event-inspect',
    query: `?market=${m.multiOutcome}`,
    action: `await page.getByRole('button', { name: 'Inspect Polymarket' }).click();`,
  },
  {
    name: 'event-handoff',
    query: `?market=${m.multiOutcome}`,
    before: WITH_WALLET,
    action: `await page.getByRole('button', { name: 'Open Testnet ticket' }).click();
      await page.getByRole('combobox', { name: 'Search Testnet outcomes' }).waitFor();`,
    after: WITHOUT_WALLET,
    keepScroll: true,
    viewportOnly: true,
  },
  {
    name: 'event-tight-sports',
    query: `?market=${m.tightSports}`,
    action: `await page.getByRole('img', {name: /Price history of ATL and DET/}).waitFor();`,
  },
  {
    name: 'event-slippage',
    query: `?market=${m.tightSports}`,
    viewportOnly: true,
    keepScroll: true,
    action: `await page.getByRole('button', { name: /Edit maximum slippage/ }).click();
      await page.getByLabel('Maximum slippage', { exact: true }).waitFor();`,
  },
  {
    name: 'event-spread-tip',
    query: `?market=${m.wide}`,
    viewportOnly: true,
    keepScroll: true,
    action: `await page.locator('#trade-panel').getByText('Wide spread', {exact: true}).hover();
      await page.getByRole('tooltip').filter({ hasText: /Filling 500 contracts/ }).waitFor();`,
  },
  { name: 'event-tight-price', query: `?market=${m.tightPrice}` },
  { name: 'event-wide', query: `?market=${m.wide}` },
  { name: 'event-unreliable', query: `?market=${m.unreliable}` },
  { name: 'event-multi-outcome', query: `?market=${m.multiOutcome}` },
  { name: 'event-settled-linked', query: `?market=${m.settledLinked}` },
  { name: 'event-lookalikes', query: `?market=${m.lookalikes}` },
  {
    name: 'event-lookalike-warning',
    query: `?market=${m.tightPrice}`,
    before: `await page.route(${MARKETS_URL}, (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: ${JSON.stringify(JSON.stringify(await withLookalike()))} }));`,
  },
  { name: 'event-unknown', query: '?market=999999999' },
  // M3 Event page states (on the three-venue market): everything after
  // the list still loading, the chart failing, and the rules opened.
  {
    name: 'event-loading',
    query: `?market=${m.multiOutcome}`,
    // Every request for this market (detail, execution, candles, book)
    // hangs; the list has already given the page its header.
    before: `await page.route((url) => url.pathname.endsWith('/markets/${m.multiOutcome}') || url.pathname.includes('/markets/${m.multiOutcome}/'), () => {});`,
  },
  {
    name: 'event-chart-error',
    query: `?market=${m.multiOutcome}`,
    before: `await page.route(${CANDLES_URL}, (route) => route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ detail: 'Hyperliquid rate limit' }) }));`,
    // Candles retry 3 times (1 s, 2 s, 4 s) before showing the error.
    action: `await page.waitForTimeout(8500);`,
  },
  {
    name: 'event-rules-expanded',
    query: `?market=${m.multiOutcome}`,
    action: `await page.getByRole('button', { name: 'Show full rules' }).click(); await page.waitForTimeout(200);`,
  },
  // M3b: the Outcomes panel on a question outcome (event-multi-outcome is
  // its default state). The menu opens with 3 of 7 charted, so the other
  // outcomes show disabled.
  {
    name: 'event-outcomes-compare',
    query: `?market=${m.multiOutcome}`,
    // An open menu is sized to the viewport it opened in, so the panel is
    // scrolled to the top first and the page is shot where it is.
    keepScroll: true,
    action: `await page.evaluate(() => document.getElementById('outcomes-heading').scrollIntoView()); await page.getByRole('button', { name: /^Compare outcomes/ }).click(); await page.waitForTimeout(300);`,
  },
  {
    name: 'event-outcomes-line-off',
    query: `?market=${m.multiOutcome}`,
    action: `await page.getByRole('button', { name: /^Compare outcomes/ }).click(); await page.getByRole('menuitemcheckbox', { name: /Rams/ }).click(); await page.keyboard.press('Escape'); await page.waitForTimeout(300);`,
  },
  {
    name: 'event-outcomes-trade-no',
    query: `?market=${m.multiOutcome}`,
    action: `await page.getByRole('tab', { name: 'Book · No' }).click(); await page.waitForTimeout(300);`,
  },
  {
    // Price grouping: the open row's Yes book merged into 1¢ steps.
    name: 'event-book-grouped',
    query: `?market=${m.multiOutcome}`,
    action: `await page.getByRole('radio', { name: '1¢', exact: true }).click(); await page.waitForTimeout(300);`,
  },
  {
    // The row's own chart: Yes and No on one chart, with volume.
    name: 'event-outcomes-chart',
    query: `?market=${m.multiOutcome}`,
    action: `await page.getByRole('tab', { name: 'Chart', exact: true }).click(); await page.waitForTimeout(500);`,
  },
  {
    // M3c decision 3a: the open row's book stops at 8 levels; this is
    // the whole book after "Show full book".
    name: 'event-book-full',
    query: `?market=${m.multiOutcome}`,
    action: `await page.getByRole('button', { name: /^Show full book/ }).click(); await page.waitForTimeout(300);`,
  },
  {
    // M3c, critique F1: a keyboard focus ring on a Yes button, which
    // was invisible before.
    name: 'event-focus-ring',
    query: `?market=${m.multiOutcome}`,
    action: `await page.keyboard.press('Tab'); await page.getByRole('button', { name: /^Price Yes on Kansas City Chiefs/ }).focus(); await page.waitForTimeout(200);`,
  },
  {
    // The skip link, the first Tab stop on every page (critique D-F7).
    name: 'shell-skip-link',
    query: '',
    action: `await page.keyboard.press('Tab'); await page.waitForTimeout(200);`,
  },
  {
    // Yes on another outcome makes it the page's outcome (decision 1).
    name: 'event-outcome-picked',
    query: `?market=${m.multiOutcome}`,
    action: `await page.getByRole('button', { name: /^Price Yes on Kansas City Chiefs/ }).click(); await page.waitForTimeout(800);`,
  },
  {
    // Keep No pending. Neither the verdict nor the ticket may relabel the Yes walk.
    name: 'event-side-loading',
    query: `?market=${m.multiOutcome}`,
    before: `await page.route((url) => url.pathname.endsWith('/markets/${m.multiOutcome}/execution') && url.searchParams.get('side') === '1', () => {});`,
    action: `await page.getByRole('group', {name:'Price side'}).getByRole('button', {name:'No',exact:true}).click();
      await page.getByText('Walking the Hyperliquid book…').waitFor();
      await page.getByText('Walking the order books for No…').waitFor({ state: 'attached' });
      const comparison = page.getByRole('region', {name:'Compare venues'});
      for (const name of ['Hyperliquid', 'Polymarket', 'Kalshi']) {
        await comparison.getByText(name, {exact:true}).waitFor();
      }`,
  },
  {
    // No on the page's own outcome: the ticket and Compare venues price No.
    name: 'event-outcome-no',
    query: `?market=${m.multiOutcome}`,
    action: `await page.getByRole('button', { name: /^Price No on Buffalo Bills/ }).first().click(); await page.waitForTimeout(800);`,
  },
  {
    // A venue that cannot price No (a comparable Polymarket link to a
    // market with named outcomes): its row is muted, not an error. The
    // captured 1488 estimate priced all three, so Polymarket's row is
    // replaced with the backend's message for this shot.
    name: 'event-outcome-no-unavailable',
    query: `?market=${m.multiOutcome}`,
    before: `await page.route((url) => url.pathname.endsWith('/markets/${m.multiOutcome}/execution') && url.searchParams.get('side') === '1', (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: ${JSON.stringify(JSON.stringify(await noSideUnavailable()))} }));`,
    action: `await page.getByRole('button', { name: /^Price No on Buffalo Bills/ }).first().click(); await page.waitForTimeout(800);`,
  },
  {
    // A plain Yes/No market keeps its chart and book; the ticket's No is a button.
    name: 'event-ticket-no',
    query: `?market=${m.tightPrice}`,
    action: `await page.getByRole('group', {name:'Price side'}).getByRole('button', {name:'No',exact:true}).click(); await page.waitForTimeout(500);`,
  },
  // M4: "Skip to ticket", the second Tab stop on an Event page, and the
  // ticket focused by it (E-F28).
  {
    name: 'event-skip-ticket',
    query: `?market=${m.tightPrice}`,
    action: `await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.waitForTimeout(200);`,
  },
  {
    name: 'event-ticket-focus',
    query: `?market=${m.tightPrice}`,
    keepScroll: true,
    action: `await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);`,
  },
  // After M4: the footnotes became "?" tips; keyboard focus opens one.
  {
    name: 'event-help-tip',
    query: `?market=${m.multiOutcome}`,
    keepScroll: true,
    action: `await page.getByRole('button', { name: 'How break-even is worked out' }).focus(); await page.waitForTimeout(500);`,
  },
  // M5 and its extension: venue links as rows in Venues, the linking
  // tools in a sheet. Writes are refused in fixture mode, so confirming
  // shows the refusal.
  {
    name: 'event-venue-links',
    keepScroll: true,
    query: `?market=${m.multiOutcome}`,
    viewportOnly: true,
    action: `await page.locator('#compare-heading').scrollIntoViewIfNeeded(); await page.evaluate(() => document.getElementById('compare-heading')?.scrollIntoView({ block: 'start' })); await page.waitForTimeout(300);`,
  },
  {
    name: 'event-venue-links-empty',
    keepScroll: true,
    query: `?market=${m.tightSports}`,
    viewportOnly: true,
    action: `await page.locator('#compare-heading').scrollIntoViewIfNeeded(); await page.evaluate(() => document.getElementById('compare-heading')?.scrollIntoView({ block: 'start' })); await page.waitForTimeout(300);`,
  },
  {
    // An automatic link (M5 extension, decision 1a). Fixture-only: the
    // captured Kalshi link on 1488, its source set to "auto". The quote
    // and prices are the captured ones.
    name: 'event-venues-auto',
    keepScroll: true,
    query: `?market=${m.multiOutcome}`,
    viewportOnly: true,
    before: `await page.route(${JSON.stringify(`${config.apiBase}/markets/${m.multiOutcome}/elsewhere`)}, (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: ${JSON.stringify(JSON.stringify(await withAutoLink()))} }));`,
    action: `await page.locator('#compare-heading').scrollIntoViewIfNeeded(); await page.evaluate(() => document.getElementById('compare-heading')?.scrollIntoView({ block: 'start' })); await page.waitForTimeout(300);`,
  },
  {
    name: 'event-link-review',
    query: `?market=${m.multiOutcome}`,
    viewportOnly: true,
    before: `await page.route(${JSON.stringify(`${config.apiBase}/markets/${m.multiOutcome}/elsewhere`)}, (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: ${JSON.stringify(JSON.stringify(await withAutoLink()))} }));`,
    action: `await page.getByRole('button', { name: 'More for the Kalshi link' }).click(); await page.getByRole('menuitem', { name: 'Review link…' }).click(); await page.getByRole('dialog').waitFor(); await page.waitForTimeout(400);`,
  },
  {
    name: 'event-link-review-existing',
    query: `?market=${m.multiOutcome}`,
    viewportOnly: true,
    action: `await page.getByRole('button', { name: 'More for the Polymarket link' }).click(); await page.getByRole('menuitem', { name: 'Review link…' }).click(); await page.getByRole('button', { name: 'Save review', exact: true }).waitFor(); await page.waitForTimeout(400);`,
  },
  {
    name: 'event-link-remove',
    query: `?market=${m.multiOutcome}`,
    viewportOnly: true,
    action: `await page.getByRole('button', { name: /^More for the .* link$/ }).first().click(); await page.getByRole('menuitem', { name: 'Remove link…' }).click(); await page.getByRole('alertdialog').waitFor(); await page.waitForTimeout(400);`,
  },
  {
    name: 'event-venue-only',
    keepScroll: true,
    query: `?market=${m.multiOutcome}`,
    viewportOnly: true,
    action: `await page.evaluate(() => document.getElementById('venue-only-heading')?.scrollIntoView({ block: 'start' })); await page.waitForTimeout(300);`,
  },
  {
    name: 'event-venue-only-open',
    keepScroll: true,
    query: `?market=${m.multiOutcome}`,
    viewportOnly: true,
    action: `await page.getByRole('list', { name: /only on other venues/ }).getByRole('button', { name: /San Francisco 49ers/ }).first().click(); await page.evaluate(() => document.getElementById('venue-only-heading')?.scrollIntoView({ block: 'start' })); await page.waitForTimeout(300);`,
  },
  {
    name: 'event-link-suggestions',
    query: `?market=${m.multiOutcome}`,
    viewportOnly: true,
    // No links yet on this outcome, so each venue's match offers the
    // confirm form instead of "Already linked".
    before: `await page.route(${JSON.stringify(`${config.apiBase}/markets/${m.multiOutcome}`)}, (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: ${JSON.stringify(JSON.stringify(await matchDetail()))} })); await page.route(${MARKETS_URL}, (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: ${JSON.stringify(JSON.stringify(await asFootballMatch()))} })); await page.route(${JSON.stringify(`${config.apiBase}/markets/${m.multiOutcome}/elsewhere`)}, (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' })); await page.route((url) => url.pathname.endsWith('/markets/${m.multiOutcome}/execution') && url.searchParams.get('side') === null, (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: ${JSON.stringify(JSON.stringify(await hyperliquidOnlyEstimate()))} }));`,
    action: `await page.getByRole('button', { name: 'Find on Polymarket' }).click(); await page.waitForTimeout(300); await page.getByRole('table').last().waitFor(); await page.waitForTimeout(400);`,
  },
  {
    name: 'event-link-lookup',
    query: `?market=${m.tightSports}`,
    viewportOnly: true,
    action: `await page.getByRole('button', { name: 'Find on Polymarket' }).click(); await page.waitForTimeout(300); await page.getByLabel('Polymarket market').fill('Atlanta Falcons Detroit Lions'); await page.getByRole('button', { name: 'Look up' }).click(); const pick = page.getByRole('radio', { name: /Atlanta Falcons win/ }); await pick.waitFor(); await pick.check(); await page.waitForTimeout(300);`,
  },
  {
    name: 'event-link-note-missing',
    query: `?market=${m.tightSports}`,
    viewportOnly: true,
    // Wait for the confirmation step to scroll into place before
    // triggering validation. Assert the error is focused in the sheet.
    action: `await page.getByRole('button', { name: 'Find on Polymarket' }).click();
      await page.getByLabel('Polymarket market').fill('Atlanta Falcons Detroit Lions');
      await page.getByRole('button', { name: 'Look up' }).click();
      await page.getByRole('radio', { name: /Atlanta Falcons win/ }).check();
      const confirm = page.getByRole('button', { name: /^Confirm 1 link/ });
      await confirm.scrollIntoViewIfNeeded();
      await confirm.click();
      await page.locator('textarea[aria-invalid=true]:focus').waitFor();`,
  },
  {
    name: 'event-link-refused',
    query: `?market=${m.tightSports}`,
    viewportOnly: true,
    action: `await page.getByRole('button', { name: 'Find on Polymarket' }).click(); await page.waitForTimeout(300); await page.getByLabel('Polymarket market').fill('Atlanta Falcons Detroit Lions'); await page.getByRole('button', { name: 'Look up' }).click(); const pick = page.getByRole('radio', { name: /Atlanta Falcons win/ }); await pick.waitFor(); await pick.check(); await page.waitForTimeout(300); await page.getByLabel(/^Note/).fill('Season market against one game: closes after this game resolves.'); await page.getByRole('button', { name: /^Confirm 1 link/ }).click(); await page.getByText('Nothing saved').waitFor(); await page.waitForTimeout(300);`,
  },
  { name: 'portfolio', query: '?view=portfolio' },
  // M4: the testnet ticket, with the read-only fixture wallet connected:
  // empty, a limit order reviewed, and orders the checks refuse.
  {
    name: 'portfolio-ticket-empty',
    query: '?view=portfolio',
    before: WITH_WALLET,
    action: `await page.getByText('Place a Testnet order').click(); await page.waitForTimeout(300);`,
    after: WITHOUT_WALLET,
  },
  {
    name: 'portfolio-ticket-book-error',
    query: '?view=portfolio',
    before: `${WITH_KEY}
      ${overrideInfo('l2Book','fail')}`,
    action: `${fillOrder('0.41', '100')}
      await page.getByText(/Book refresh failed/).first().waitFor();`,
    after: WITHOUT_KEY,
  },
  {
    name: 'portfolio-ticket-review',
    query: '?view=portfolio',
    before: WITH_KEY,
    action: `${fillOrder('0.41', '100')}
      await page.getByRole('button', { name: 'Review order' }).click(); await page.waitForTimeout(300);`,
    after: WITHOUT_KEY,
  },
  {
    // 1 contract at 0.41 is 0.41 USDC, under Hyperliquid's 1 USDC minimum.
    name: 'portfolio-ticket-below-minimum',
    query: '?view=portfolio',
    before: WITH_WALLET,
    action: fillOrder('0.41', '1'),
    after: WITHOUT_WALLET,
  },
  {
    // 2000 at 0.48: 960 USDC is over the 900 cap, and 0.48 is more than
    // 0.05 past the 0.42 ask.
    name: 'portfolio-ticket-cap-band',
    query: '?view=portfolio',
    before: WITH_WALLET,
    action: fillOrder('0.48', '2000'),
    after: WITHOUT_WALLET,
  },
  // M6: Portfolio with the fixture wallet's made-up testnet activity.
  { name: 'portfolio-positions', query: '?view=portfolio', before: WITH_WALLET, after: WITHOUT_WALLET },
  // The other tabs open from their URLs (decision 5a).
  { name: 'portfolio-orders', query: '?view=portfolio&tab=orders', before: WITH_WALLET, after: WITHOUT_WALLET },
  ...['trades', 'history'].map((tab) => ({
    name: 'portfolio-' + tab,
    query: '?view=portfolio&tab=' + tab,
    before: WITH_WALLET,
    action: `const btc = page.getByRole('row').filter({ hasText: /BTC be above 58623/ });
      await btc.filter({hasText: 'Buy Yes'}).waitFor();
      await btc.filter({hasText: 'Sell Yes'}).waitFor();`,
    after: WITHOUT_WALLET,
  })),
  {
    name: 'portfolio-sell',
    query: '?view=portfolio',
    before: WITH_KEY,
    action: `await page.getByRole('button', { name: /^Sell/ }).first().click(); await page.waitForTimeout(800); ${SELL_SLIPPAGE}`,
    after: WITHOUT_KEY,
    viewportOnly: true,
  },
  {
    // Sell sent: fixture mode refuses every /exchange call, so the result
    // is a refusal and nothing leaves the browser.
    name: 'portfolio-sell-result',
    query: '?view=portfolio',
    before: WITH_KEY,
    action: `await page.getByRole('button', { name: /^Sell/ }).first().click(); await page.waitForTimeout(800); ${SELL_SLIPPAGE}
      await page.getByRole('button', { name: /^Sell 1 on Testnet/ }).click(); await page.getByRole('button', { name: 'Done' }).waitFor(); await page.waitForTimeout(300);`,
    after: WITHOUT_KEY,
    viewportOnly: true,
  },
  {
    name: 'portfolio-cancel',
    query: '?view=portfolio&tab=orders',
    before: WITH_KEY,
    action: `await page.getByRole('button', { name: /^Cancel/ }).first().click(); await page.waitForTimeout(1200);`,
    after: WITHOUT_KEY,
  },
  {
    name: 'portfolio-filtered',
    query: '?view=portfolio',
    before: WITH_WALLET,
    action: `await page.getByRole('combobox', { name: /Side/ }).click(); await page.getByRole('option', { name: 'No' }).click(); await page.waitForTimeout(400);`,
    after: WITHOUT_WALLET,
  },
  { name: 'portfolio-empty', query: '?view=portfolio', before: `${WITH_WALLET}\n      ${overrideInfo('spotClearinghouseState', 'empty')}`, after: WITHOUT_WALLET },
  { name: 'portfolio-loading', query: '?view=portfolio&tab=trades', before: `${WITH_WALLET}\n      ${overrideInfo('userFills', 'hang')}`, after: WITHOUT_WALLET },
  {
    // A failed positions read must not look like a zero balance on another tab.
    name: 'portfolio-positions-error',
    query: '?view=portfolio&tab=orders',
    before: `${WITH_WALLET}\n      ${overrideInfo('spotClearinghouseState', 'fail')}`,
    action: `await page.getByText('Positions unavailable', { exact: true }).waitFor({ timeout: 8000 });`,
    after: WITHOUT_WALLET,
  },
  {
    name: 'portfolio-error',
    query: '?view=portfolio&tab=history',
    before: `${WITH_WALLET}\n      ${overrideInfo('historicalOrders', 'fail')}`,
    action: `await page.getByRole('button', { name: 'Retry' }).waitFor({ timeout: 8000 });`,
    after: WITHOUT_WALLET,
  },
  {
    name: 'portfolio-close-all',
    query: '?view=portfolio',
    before: WITH_KEY,
    action: `await page.getByRole('button', { name: /close all/i }).first().click(); await page.waitForTimeout(800); ${SELL_SLIPPAGE}`,
    after: WITHOUT_KEY,
    viewportOnly: true,
  },
  {
    // PF-2: Close all with made-up answers, answered in the page (nothing
    // leaves the browser): the first sell fills in full, the second in
    // part, so the result shows "Sold" and "Partly sold" side by side.
    name: 'portfolio-close-all-result',
    query: '?view=portfolio',
    before: `${WITH_KEY}
      let answered = 0;
      await page.route('https://api.hyperliquid-testnet.xyz/exchange', (route) => {
        answered += 1;
        const filled = answered === 1
          ? { totalSz: '200.0', avgPx: '0.395', oid: 900201 }
          : { totalSz: '120.0', avgPx: '0.78', oid: 900202 };
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*' },
          body: JSON.stringify({ status: 'ok', response: { type: 'order', data: { statuses: [{ filled }] } } }),
        });
      });`,
    action: `await page.getByRole('button', { name: /close all/i }).first().click(); await page.waitForTimeout(800); ${SELL_SLIPPAGE}
      await page.getByRole('button', { name: /^Sell \\d+ on Testnet/ }).click(); await page.getByRole('button', { name: 'Done' }).waitFor(); await page.waitForTimeout(300);`,
    after: WITHOUT_KEY,
    viewportOnly: true,
  },
  // M7: the Leaderboard's arrows use made-up movement (install.mjs).
  { name: 'leaderboard', query: '?view=leaderboard' },
  {
    name: 'leaderboard-methodology',
    query: '?view=leaderboard',
    action: `await page.getByRole('button', { name: 'How traders are ranked' }).focus();
      await page.getByRole('tooltip').waitFor();
      await page.waitForTimeout(300);`,
    viewportOnly: true,
  },
  {
    name: 'leaderboard-details',
    query: '?view=leaderboard',
    action: `await page.getByRole('button', { name: /^Show details/ }).first().click(); await page.waitForTimeout(300);`,
  },
  {
    name: 'leaderboard-30d',
    query: '?view=leaderboard',
    action: `await page.getByRole('radio', { name: '30d' }).click(); await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {}); await page.mouse.move(0, 0); await page.waitForTimeout(400);`,
  },
  {
    name: 'leaderboard-loading',
    query: '?view=leaderboard',
    before: `await page.route(${JSON.stringify(`${config.apiBase}/leaderboard**`)}, () => {});`,
  },
  {
    name: 'leaderboard-error',
    query: '?view=leaderboard',
    before: `await page.route(${JSON.stringify(`${config.apiBase}/leaderboard**`)}, (route) => route.fulfill({ status: 500, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ detail: 'fixture: failed on purpose' }) }));`,
    action: `await page.getByRole('button', { name: 'Retry' }).waitFor({ timeout: 8000 });`,
  },
  { name: 'trader', query: `?trader=${manifest.topTrader}&window=7d` },
  {
    name: 'trader-crosshair',
    query: `?trader=${manifest.topTrader}&window=7d`,
    action: `await page.getByRole('img', { name: /^Cumulative realized PnL/ }).press('Home');
      await page.getByText(/^Latest ·/).waitFor({ state: 'hidden' });`,
    viewportOnly: true,
  },
  {
    name: 'trader-window-loading',
    query: `?trader=${manifest.topTrader}&window=7d`,
    before: `await page.route('**/traders/*?window=30d', () => {});`,
    action: `await page.getByText('Net PnL · 7d', { exact: true }).waitFor();
      await page.getByRole('radio', { name: '30d' }).click();
      await page.getByText('Loading 30d · Showing 7d').waitFor();
      await page.mouse.move(0, 0);`,
  },
  // The activity tabs open from their URLs (M7 decision 6).
  { name: 'trader-open', query: `?trader=${manifest.topTrader}&window=7d&tab=open` },
  { name: 'trader-orders', query: `?trader=${manifest.topTrader}&window=7d&tab=orders` },
  { name: 'trader-not-tracked', query: '?trader=0x000000000000000000000000000000000000dead&window=7d' },
  { name: 'deployers', query: '?view=deployers' },
  {
    name: 'deployers-sorted',
    query: '?view=deployers',
    action: `await page.getByRole('button', { name: /Next event/ }).click(); await page.mouse.move(0, 0); await page.waitForTimeout(300);`,
  },
  { name: 'deployers-active', query: '?view=deployers&deployer=out' },
  { name: 'settings', query: '?view=settings' },
  { name: 'settings-connected', query: '?view=settings', before: WITH_WALLET, after: WITHOUT_WALLET },
  {
    name: 'settings-key-approved',
    query: '?view=settings',
    before: `${WITH_WALLET}
      await page.evaluate(([key, value]) => sessionStorage.setItem(key, value), ${JSON.stringify([AGENT_KEY, JSON.stringify({ ...FIXTURE_AGENT, validUntil: FIXTURE_AGENT.approvedAt + 24 * 60 * 60_000 })])});`,
    after: WITHOUT_KEY,
  },
  {
    // 40 minutes left on the frozen clock: the expiry line turns amber.
    name: 'settings-key-expiring',
    query: '?view=settings',
    before: `${WITH_WALLET}
      await page.evaluate(([key, value]) => sessionStorage.setItem(key, value), ${JSON.stringify([AGENT_KEY, JSON.stringify({ ...FIXTURE_AGENT, approvedAt: Date.parse('2026-12-03T22:20:00Z'), validUntil: Date.parse('2026-12-04T22:20:00Z') })])});`,
    after: WITHOUT_KEY,
  },
].filter((shot) => only.length === 0 || only.includes(shot.name))

function cli(...args) {
  return execFileSync('playwright-cli', [`-s=${SESSION}`, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
}

function runCode(source) {
  const output = cli('run-code', source)
  if (output.includes('### Error')) throw new Error(output)
}

await mkdir(outDir, { recursive: true })
const installFile = await writeInstallFile()

try {
  cli('close')
} catch {
  // No session yet.
}
// cli.config.json pins what makes captures drift between runs and
// machines: grayscale text antialiasing, no GPU, sRGB, a fixed timezone
// (local times render as Central time) and locale.
cli('open', `--config=${CLI_CONFIG}`)
console.log(cli('run-code', `--filename=${installFile}`).match(/fixture mode on[^"\n]*/)?.[0] ?? 'fixture mode installed')

for (const viewport of VIEWPORTS) {
  cli('resize', String(viewport.width), String(viewport.height))
  for (const shot of SHOTS) {
    const target = `${outDir}/${shot.name}@${viewport.width}.png`
    const url = base + '/' + shot.query
    // Navigate, settle, optionally act, shoot.
    runCode(`async (page) => {
      ${shot.before ?? ''}
      await page.goto(${JSON.stringify(url)});
      await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
      ${shot.action ?? ''}
      await page.evaluate(async () => {
        await document.fonts.ready;
        // Full-page capture includes offscreen coin marks. Resolve their
        // recorded images or allow the app's normal fallback to render.
        if (!${!!shot.viewportOnly}) {
          await Promise.all([...document.images].filter(img => img.loading === 'lazy').map(img => {
            img.loading = 'eager';
            return img.decode().catch(() => {});
          }));
        }
      });
      await page.waitForTimeout(600);
      // An action can scroll the page (a click scrolls its target into
      // view); sticky table headers would then be captured mid-page.
      ${shot.keepScroll ? '' : 'await page.evaluate(() => window.scrollTo(0, 0));'}
      const size = await page.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        height: document.documentElement.scrollHeight,
      }));
      await page.screenshot({
        path: ${JSON.stringify(target)},
        // A sheet or dialog covers the window, not the page: shoot the
        // window as the trader sees it.
        ${shot.viewportOnly ? '' : `fullPage: true,
        clip: { x: 0, y: 0, width: size.width, height: Math.min(size.height, ${MAX_HEIGHT}) },`}
        animations: 'disabled',
        caret: 'hide',
      });
      await page.unrouteAll({ behavior: 'ignoreErrors' });
      ${shot.after ?? ''}
      return 'ok';
    }`)
    console.log(`shot ${shot.name}@${viewport.width}`)
  }
}

cli('close')
console.log(`\n${SHOTS.length * VIEWPORTS.length} screenshots in ${outDir}`)
