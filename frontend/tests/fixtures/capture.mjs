// Captures real responses from the local backend (and the few Hyperliquid
// calls the browser makes itself) into tests/fixtures/, for repeatable
// Playwright screenshots in fixture mode (see tests/fixture-mode/).
//
// Run with the backend up:   node tests/fixtures/capture.mjs
// Add one route to an existing capture (no re-capture of the rest):
//                             node tests/fixtures/capture.mjs --add '/sparklines?range=7d'
//
// Read-only: it never calls POST /links or DELETE /links/{id}. Fixture
// mode answers those with canned responses instead.

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const API = 'http://127.0.0.1:8000'
const HL_MAINNET = 'https://api.hyperliquid.xyz/info'
const HL_TESTNET = 'https://api.hyperliquid-testnet.xyz/info'
const OUT = dirname(fileURLToPath(import.meta.url))

// Markets chosen for the states the redesign has to cover. Ids are from
// the live backend at capture time; if one disappears, pick a new one
// with the same property and update this list.
const MARKETS = {
  // Open binary, tight book, sports (team colors: ATL vs DET).
  tightSports: '53183',
  // Open binary, tight book, price market (re-picked in M2: 53892 went
  // wide; again in M2b: 53910 settled; in M2d it swapped with 53902,
  // which went wide).
  tightPrice: '53915',
  // Open binary, wide (2–10¢) book (re-picked in M2: 49844 went tight;
  // again in M2b: 53907 lost its book check; in M2d 53915 went tight).
  wide: '53902',
  // Open binary, unreliable book (> 10¢ spread; re-picked in M2: 49300
  // settled; again in M2b: 58047 went wide).
  unreliable: '58157',
  // One outcome of a multi-outcome question (2027 NFL winner, question 200).
  // Linked to Polymarket (link 35, M2) and Kalshi (link 36, M2b), both
  // comparable, so open-market venue comparisons have three venues.
  multiOutcome: '1488',
  // Sibling outcome of the same question.
  multiOutcomeSibling: '1489',
  // Settled, linked to both Kalshi and Polymarket ("comparable").
  settledLinked: '23276',
  // Settled HL market whose Polymarket link is still active.
  linkedActiveElsewhere: '39901',
  // Market with lookalikes (open at the M2b capture; 49388 had settled).
  // At the M2d capture it had settled and no market had lookalikes, so
  // this shot shows a settled market without them; re-pick when one does.
  lookalikes: '58790',
}

// Multi-outcome questions whose suggestions are captured.
const QUESTIONS = ['200', '769']

const CANDLE_RANGES = ['1d', '1w', '1m', 'all']
const DEFAULT_RANGE = '1w'
const DEFAULT_SIZE = 500
const LEADERBOARD_WINDOWS = ['24h', '7d', '30d', 'all']
const LEADERBOARD_LIMIT = 100

const routes = {}
const failures = []

function fileFor(path) {
  // "/markets/53183/book?side=0" -> "backend/markets_53183_book__side-0.json"
  const name = path
    .replace(/^\//, '')
    .replace(/\?/, '__')
    .replace(/[=]/g, '-')
    .replace(/[&]/g, '_')
    .replace(/[^a-zA-Z0-9_.-]/g, '_')
  return `backend/${name || 'root'}.json`
}

async function save(relative, data) {
  const target = join(OUT, relative)
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, JSON.stringify(data, null, 2) + '\n')
}

async function capture(path, timeoutMs = 60_000) {
  if (path in routes) return routes[path].body
  try {
    const response = await fetch(API + path, { signal: AbortSignal.timeout(timeoutMs) })
    const body = await response.json()
    const file = fileFor(path)
    await save(file, body)
    routes[path] = { status: response.status, file, body }
    const mark = response.ok ? 'ok ' : `${response.status}`
    console.log(`${mark}  ${path}`)
    return body
  } catch (error) {
    failures.push(`${path}: ${error.message}`)
    console.log(`ERR  ${path}: ${error.message}`)
    return null
  }
}

async function postInfo(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  })
  if (!response.ok) throw new Error(`${url} ${body.type}: HTTP ${response.status}`)
  return response.json()
}

// --add <path>: capture one more route into the existing manifest and
// stop. Used when a backend endpoint lands after the main capture.
const addIndex = process.argv.indexOf('--add')
if (addIndex !== -1) {
  const path = process.argv[addIndex + 1]
  const manifestPath = join(OUT, 'manifest.json')
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  await capture(path)
  if (path in routes) {
    manifest.routes[path] = { status: routes[path].status, file: routes[path].file }
    await save('manifest.json', manifest)
  }
  process.exit(failures.length > 0 ? 1 : 0)
}

const capturedAt = new Date().toISOString()

// Shared lists.
await capture('/health')
const markets = (await capture('/markets')) ?? []
await capture('/elsewhere')
await capture('/deployers')
await capture('/feed')
await capture('/testnet/outcomes')

// Per-market endpoints.
for (const id of Object.values(MARKETS)) {
  const detail = await capture(`/markets/${id}`)
  await capture(`/markets/${id}/elsewhere`)
  await capture(`/markets/${id}/links`)
  const open = detail !== null && detail.status === 'open'
  const ranges = id === MARKETS.tightSports ? CANDLE_RANGES : [DEFAULT_RANGE]
  for (const range of ranges) await capture(`/markets/${id}/candles?range=${range}`)
  if (open) {
    await capture(`/markets/${id}/execution?size=${DEFAULT_SIZE}`)
    for (const side of [0, 1]) await capture(`/markets/${id}/book?side=${side}`)
  }
}
// One extra execution size, to show a size change.
await capture(`/markets/${MARKETS.tightSports}/execution?size=100`)

// M3b: the Event page of a question outcome charts and lists every
// outcome of its question, and picking one makes it the page's outcome.
// Capture the same per-market routes for every sibling of multiOutcome,
// every chart range, and both sides' estimates once the backend takes
// `side` (an older backend ignores it and answers for Yes).
const questionId = markets.find((m) => m.id === MARKETS.multiOutcome)?.parent?.id
for (const sibling of markets.filter((m) => questionId !== undefined && m.parent?.id === questionId)) {
  const id = sibling.id
  await capture(`/markets/${id}`)
  await capture(`/markets/${id}/elsewhere`)
  await capture(`/markets/${id}/links`)
  for (const range of CANDLE_RANGES) await capture(`/markets/${id}/candles?range=${range}`)
  if (sibling.status === 'open') {
    await capture(`/markets/${id}/execution?size=${DEFAULT_SIZE}`)
    await capture(`/markets/${id}/execution?size=${DEFAULT_SIZE}&side=1`)
    for (const side of [0, 1]) await capture(`/markets/${id}/book?side=${side}`)
  }
}

// Discover's featured chart panel (M2b) charts the top entries by 24h
// volume within the current tab and filters. Capture 1W candles for the
// top entries overall and per category (more for sports, which the
// filtered screenshots use), up to 4 outcomes each, plus every range for
// the busiest entry so the range switch can be shown. Candle requests
// cost Hyperliquid rate limit on a cold backend cache, so they are paced.
const FEATURED_TOP = { overall: 8, sports: 16, other: 8 }
const FEATURED_OUTCOMES = 4
const CANDLE_PACE_MS = 800
function featuredEntries(list) {
  const byQuestion = new Map()
  const entries = []
  for (const market of list.filter((m) => m.status === 'open')) {
    if (market.parent === null) {
      entries.push({ members: [market], volume: market.volume24h ?? 0, category: market.category })
      continue
    }
    let entry = byQuestion.get(market.parent.id)
    if (entry === undefined) {
      entry = { members: [], volume: 0, category: market.category }
      byQuestion.set(market.parent.id, entry)
      entries.push(entry)
    }
    if (market.parent.role === 'named') {
      entry.members.push(market)
      entry.volume += market.volume24h ?? 0
    }
  }
  return entries.sort((a, b) => b.volume - a.volume)
}
const featured = featuredEntries(markets)
const featuredPicks = new Set(featured.slice(0, FEATURED_TOP.overall))
for (const category of new Set(featured.map((entry) => entry.category))) {
  const top = category === 'sports' ? FEATURED_TOP.sports : FEATURED_TOP.other
  for (const entry of featured.filter((e) => e.category === category).slice(0, top)) featuredPicks.add(entry)
}
const featuredIds = new Set()
for (const entry of featuredPicks) {
  const byPrice = [...entry.members].sort((a, b) => (b.sides[0]?.price ?? 0) - (a.sides[0]?.price ?? 0))
  for (const market of byPrice.slice(0, FEATURED_OUTCOMES)) featuredIds.add(market.id)
}
const busiest = featured[0]?.members ?? []
for (const id of featuredIds) {
  const ranges = busiest.some((m) => m.id === id) ? ['1d', '1w', '1m'] : [DEFAULT_RANGE]
  for (const range of ranges) {
    const path = `/markets/${id}/candles?range=${range}`
    if (path in routes) continue
    await capture(path)
    await new Promise((resolve) => setTimeout(resolve, CANDLE_PACE_MS))
  }
}
// The 7d sparkline batch (M2b), one request for every live market.
await capture('/sparklines?range=7d')

// Multi-outcome suggestions (slow: the backend searches two venues).
for (const question of QUESTIONS) await capture(`/questions/${question}/suggestions`, 120_000)

// Manual-link lookups.
await capture(`/venues/kalshi/lookup?ref=${encodeURIComponent('Atlanta Falcons Detroit Lions')}`, 120_000)
await capture(`/venues/polymarket/lookup?ref=${encodeURIComponent('Atlanta Falcons Detroit Lions')}`, 120_000)

// Leaderboard (every window) and the top trader's dashboard.
let topTrader = null
for (const window of LEADERBOARD_WINDOWS) {
  const board = await capture(`/leaderboard?window=${window}&limit=${LEADERBOARD_LIMIT}`)
  if (window === '7d' && board?.rows?.length > 0) topTrader = board.rows[0].address
}
if (topTrader !== null) {
  for (const window of LEADERBOARD_WINDOWS) await capture(`/traders/${topTrader}?window=${window}`)
}

// Hyperliquid: the l2Book snapshots the WebSocket stub replays (mainnet
// book socket), and the testnet /info calls the order ticket makes.
const wsBooks = {}
// M3b: every outcome of multiOutcome's question, for the outcome rows' books.
const questionIds = markets.filter((m) => questionId !== undefined && m.parent?.id === questionId).map((m) => m.id)
for (const id of new Set([MARKETS.tightSports, MARKETS.tightPrice, MARKETS.wide, MARKETS.unreliable, MARKETS.multiOutcome, ...questionIds])) {
  const market = markets.find((m) => m.id === id)
  if (market === undefined) continue
  for (const side of market.sides) {
    try {
      wsBooks[side.coin] = await postInfo(HL_MAINNET, { type: 'l2Book', coin: side.coin })
      console.log(`ok   ws l2Book ${side.coin}`)
    } catch (error) {
      failures.push(`ws l2Book ${side.coin}: ${error.message}`)
    }
  }
}
await save('hyperliquid/ws-l2book.json', wsBooks)

const testnetInfo = {}
try {
  testnetInfo.spotMetaAndAssetCtxs = 'hyperliquid/testnet-spotMetaAndAssetCtxs.json'
  await save(testnetInfo.spotMetaAndAssetCtxs, await postInfo(HL_TESTNET, { type: 'spotMetaAndAssetCtxs' }))
  console.log('ok   testnet spotMetaAndAssetCtxs')
} catch (error) {
  failures.push(`testnet spotMetaAndAssetCtxs: ${error.message}`)
}

// Coin icons for Discover's asset sub-filters (M2d), from Hyperliquid's
// app (the icons it shows; not in its docs). One per asset in the market
// list, so fixture mode never reaches the network for them.
const COIN_ICONS = 'https://app.hyperliquid.xyz/coins/'
const coinIcons = {}
const assets = [...new Set((routes['/markets']?.body ?? []).map((market) => market.underlying).filter(Boolean))]
for (const coin of assets) {
  try {
    const response = await fetch(COIN_ICONS + coin + '.svg', { signal: AbortSignal.timeout(15_000) })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const file = `hyperliquid/coins/${coin.replace(/[^a-zA-Z0-9_.-]/g, '_')}.svg`
    await mkdir(dirname(join(OUT, file)), { recursive: true })
    await writeFile(join(OUT, file), await response.text())
    coinIcons[coin] = file
    console.log(`ok   coin icon ${coin}`)
  } catch (error) {
    // Not fatal: the page shows a monogram for a missing icon.
    console.log(`skip coin icon ${coin}: ${error.message}`)
  }
}

const manifest = {
  capturedAt,
  // Fixture mode freezes the page clock here, after every timestamp in
  // the fixtures, so no "updated … ago" reads as being in the future.
  finishedAt: new Date().toISOString(),
  apiBase: API,
  markets: MARKETS,
  questions: QUESTIONS,
  featuredMarkets: [...featuredIds],
  topTrader,
  routes: Object.fromEntries(Object.entries(routes).map(([path, { status, file }]) => [path, { status, file }])),
  hyperliquid: {
    wsBooks: 'hyperliquid/ws-l2book.json',
    testnetInfo,
    coinIcons,
  },
}
await save('manifest.json', manifest)

console.log(`\n${Object.keys(routes).length} backend responses saved, captured at ${capturedAt}`)
if (failures.length > 0) {
  console.log(`${failures.length} failures:\n  ${failures.join('\n  ')}`)
  process.exitCode = 1
}
