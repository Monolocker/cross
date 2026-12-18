// Fixture mode for playwright-cli.
//
// playwright-cli's `run-code` evaluates one function expression in an
// isolated context (no imports, no fs), so this script GENERATES that
// function from tests/fixtures/manifest.json:
//
//   node tests/fixture-mode/install.mjs
//   playwright-cli open
//   playwright-cli run-code --filename=tests/fixture-mode/.generated/install.js
//   playwright-cli goto http://localhost:4173/
//
// Once installed on a browser session, fixture mode:
//   - serves every GET to http://127.0.0.1:8000/* from tests/fixtures/backend
//     (exact path + query match; anything else is a 404 naming the path),
//   - refuses POST /links, PATCH and DELETE /links/{id} (read-only),
//   - stubs wss://api.hyperliquid.xyz/ws: answers `subscribe` for l2Book
//     with a fixed snapshot (an empty book for coins without one) and
//     `ping` with `pong`, so the live book renders the same every time,
//   - serves the testnet /info calls the order ticket makes (a fixed
//     book for one testnet outcome, and a USDC balance for the fixture
//     wallet),
//   - serves made-up testnet activity for the fixture wallet (M6):
//     three outcome positions, three open orders, fills and order
//     history, so Portfolio's tables have rows. None of it happened,
//   - can announce a read-only fixture wallet (EIP-6963) on pages where
//     localStorage 'cross.fixture.wallet' is '1': it answers eth_accounts
//     and eth_chainId with a fixture address and refuses every other
//     request, so nothing can be signed. Off unless a shot turns it on,
//     since a connected wallet changes the header on every page,
//   - freezes Date at the capture time, so "closes in 3h" and
//     "updated 12s ago" read the same on every run. Timers keep running.

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const FIXTURES = resolve(HERE, '../fixtures')
export const INSTALL_FILE = join(HERE, '.generated/install.js')

// The function playwright-cli runs. It is serialized with toString(), so
// it may only use its own argument and the CONFIG it is handed.
async function installFixtureMode(page, CONFIG) {
  const context = page.context()
  // LIVE is opt-in. Never consult real event status from a frozen fixture.
  await context.route('https://gamma-api.polymarket.com/markets**', (route) =>
    route.fulfill({ json: [], headers: { 'access-control-allow-origin': '*' } }),
  )
  const backendPrefix = CONFIG.apiBase + '/'

  await context.route(backendPrefix + '**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const key = url.pathname + url.search
    const json = (status, body) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify(body),
      })

    if (request.method() === 'OPTIONS') {
      return route.fulfill({
        status: 204,
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-methods': 'GET, POST, PATCH, DELETE',
          'access-control-allow-headers': 'content-type',
        },
      })
    }
    if (request.method() !== 'GET') {
      return json(503, { detail: 'Fixture mode is read-only: links cannot be created, reviewed or removed.' })
    }
    if (CONFIG.inlineBodies[key] !== undefined) {
      return json(200, CONFIG.inlineBodies[key])
    }
    const hit = CONFIG.routes[key]
    if (hit === undefined) {
      return json(404, { detail: `No fixture for ${key}` })
    }
    return route.fulfill({
      status: hit.status,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      path: CONFIG.fixtures + '/' + hit.file,
    })
  })

  const emptyBook = (coin) => ({ coin, time: CONFIG.frozenAtMs, levels: [[], []] })

  await context.route('https://api.hyperliquid-testnet.xyz/info', async (route) => {
    const request = route.request()
    const headers = { 'access-control-allow-origin': '*' }
    if (request.method() === 'OPTIONS') {
      return route.fulfill({
        status: 204,
        headers: { ...headers, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type' },
      })
    }
    let body = {}
    try {
      body = request.postDataJSON() ?? {}
    } catch {
      body = {}
    }
    const json = (data) => route.fulfill({ status: 200, contentType: 'application/json', headers, body: JSON.stringify(data) })
    const file = CONFIG.testnetInfo[body.type]
    if (file !== undefined) {
      return route.fulfill({ status: 200, contentType: 'application/json', headers, path: CONFIG.fixtures + '/' + file })
    }
    if (body.type === 'l2Book') {
      const book = CONFIG.testnetBooks[body.coin]
      return json(book ? { ...book, coin: body.coin, time: CONFIG.frozenAtMs } : emptyBook(body.coin))
    }
    const forFixtureWallet = String(body.user).toLowerCase() === CONFIG.fixtureWallet
    if (body.type === 'spotClearinghouseState') {
      return json(forFixtureWallet ? { balances: CONFIG.fixtureBalances } : { balances: [] })
    }
    // Made-up testnet activity for the fixture wallet (M6, decision 1a).
    if (CONFIG.fixtureActivity[body.type] !== undefined) {
      return json(forFixtureWallet ? CONFIG.fixtureActivity[body.type] : [])
    }
    if (body.type === 'userRole') return json({ role: 'missing' })
    return json([])
  })

  // Coin icons (M2d): captured ones from disk, anything else a 404, which
  // the page answers with a monogram tile.
  await context.route('https://app.hyperliquid.xyz/coins/**', (route) => {
    const name = decodeURIComponent(new URL(route.request().url()).pathname.replace(/^\/coins\//, '').replace(/\.svg$/, ''))
    const file = CONFIG.coinIcons[name]
    return file
      ? route.fulfill({ status: 200, contentType: 'image/svg+xml', path: CONFIG.fixtures + '/' + file })
      : route.fulfill({ status: 404, body: 'no icon' })
  })

  // Signed actions never leave the browser in fixture mode.
  await context.route('https://api.hyperliquid-testnet.xyz/exchange', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ status: 'err', response: 'Fixture mode: orders are not sent.' }),
    }),
  )

  await context.routeWebSocket('wss://api.hyperliquid.xyz/ws', (ws) => {
    ws.onMessage((message) => {
      let parsed
      try {
        parsed = JSON.parse(String(message))
      } catch {
        return
      }
      if (parsed.method === 'ping') {
        ws.send(JSON.stringify({ channel: 'pong' }))
        return
      }
      if (parsed.method === 'subscribe' && parsed.subscription && parsed.subscription.type === 'l2Book') {
        const coin = parsed.subscription.coin
        ws.send(JSON.stringify({ channel: 'subscriptionResponse', data: parsed }))
        const book = CONFIG.wsBooks[coin]
        const data = book ? { ...book, time: CONFIG.frozenAtMs } : emptyBook(coin)
        ws.send(JSON.stringify({ channel: 'l2Book', data }))
      }
    })
  })

  // The read-only fixture wallet (M4): lets the testnet ticket render.
  // It runs in the page, so it is a string with its config spliced in.
  await context.addInitScript(
    `(() => {
      let on = false
      try { on = window.localStorage.getItem('cross.fixture.wallet') === '1' } catch { on = false }
      if (!on) return
      const address = ${JSON.stringify(CONFIG.fixtureWallet)}
      const provider = {
        request: async ({ method }) => {
          if (method === 'eth_accounts' || method === 'eth_requestAccounts') return [address]
          if (method === 'eth_chainId') return '0x66eee'
          const error = new Error('Fixture wallet is read-only: it signs nothing.')
          error.code = 4200
          throw error
        },
        on: () => {},
        removeListener: () => {},
      }
      const detail = Object.freeze({
        info: { uuid: '00000000-0000-4000-8000-000000000001', name: 'Fixture wallet', icon: '', rdns: 'test.cross.fixture' },
        provider,
      })
      const announce = () => window.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail }))
      window.addEventListener('eip6963:requestProvider', announce)
      announce()
    })()`,
  )

  await page.clock.setFixedTime(new Date(CONFIG.frozenAtMs))
  return `fixture mode on: ${Object.keys(CONFIG.routes).length} backend routes, clock frozen at ${new Date(CONFIG.frozenAtMs).toISOString()}`
}

// The fixture wallet and what testnet shows it (M4). The address holds
// nothing on any network; the balance and the book are made up so the
// ticket's checks (minimum, order cap, price band) have something to
// measure. Testnet outcome 20115 is "BTC-USD above 100000 on Oct 01";
// its Yes coin is #201150.
// M6 (decision 1a): made-up testnet activity, so Portfolio has rows to
// show. None of it happened. Three positions on real testnet outcomes
// (their marks come from the captured spotMetaAndAssetCtxs):
//   - #201150 Yes on 20115 "BTC-USD above 100000 on Oct 01": 200 at an
//     average 41¢, mark 55¢: up $28.00;
//   - #102491 No on 10249 "France — 2026 World Cup champion": 300 at an
//     average 80¢, mark 75.212¢: down $14.36, 100 on hold for a sell;
//   - #110741 No on 11074 "BTC above 100000 at Dec 31": 50 at 52¢, all
//     on hold for a sell, so its Sell is unavailable.
// Open orders: those two sells and a resting buy of 100 #201150 at 38¢
// (38 USDC on hold). History: the buys that built the positions, a
// closed BTC position on expired outcome 27434 (bought 60 at 40¢,
// sold at 45¢: +$3.00), a canceled and a rejected order.
const at = (iso) => Date.parse(iso)
const FIXTURE_ACTIVITY = {
  frontendOpenOrders: [
    { coin: '#102491', side: 'A', limitPx: '0.78', sz: '100.0', origSz: '100.0', oid: 900103, timestamp: at('2026-12-04T19:05:12Z'), orderType: 'Limit', tif: 'Gtc', reduceOnly: false },
    { coin: '#110741', side: 'A', limitPx: '0.56', sz: '50.0', origSz: '50.0', oid: 900102, timestamp: at('2026-12-04T15:41:30Z'), orderType: 'Limit', tif: 'Gtc', reduceOnly: false },
    { coin: '#201150', side: 'B', limitPx: '0.38', sz: '100.0', origSz: '100.0', oid: 900101, timestamp: at('2026-12-03T22:10:04Z'), orderType: 'Limit', tif: 'Gtc', reduceOnly: false },
  ],
  userFills: [
    { coin: '#274340', px: '0.45', sz: '60.0', side: 'A', time: at('2026-11-26T02:22:40Z'), dir: 'Sell', closedPnl: '3.0', fee: '0.0', feeToken: 'USDC', oid: 900095, tid: 700012, crossed: true },
    { coin: '#102491', px: '0.8', sz: '300.0', side: 'B', time: at('2026-12-04T12:31:08Z'), dir: 'Buy', closedPnl: '0.0', fee: '0.0', feeToken: 'USDC', oid: 900093, tid: 700011, crossed: true },
    { coin: '#110741', px: '0.52', sz: '50.0', side: 'B', time: at('2026-12-03T20:15:55Z'), dir: 'Buy', closedPnl: '0.0', fee: '0.0', feeToken: 'USDC', oid: 900091, tid: 700010, crossed: false },
    { coin: '#201150', px: '0.41', sz: '80.0', side: 'B', time: at('2026-12-02T16:48:21Z'), dir: 'Buy', closedPnl: '0.0', fee: '0.0', feeToken: 'USDC', oid: 900088, tid: 700009, crossed: true },
    { coin: '#201150', px: '0.41', sz: '120.0', side: 'B', time: at('2026-12-02T16:48:21Z'), dir: 'Buy', closedPnl: '0.0', fee: '0.0', feeToken: 'USDC', oid: 900088, tid: 700008, crossed: true },
    { coin: '#274340', px: '0.4', sz: '60.0', side: 'B', time: at('2026-11-25T14:02:10Z'), dir: 'Buy', closedPnl: '0.0', fee: '0.0', feeToken: 'USDC', oid: 900080, tid: 700005, crossed: false },
  ],
  historicalOrders: [
    { order: { coin: '#102491', side: 'A', limitPx: '0.78', sz: '100.0', origSz: '100.0', oid: 900103, timestamp: at('2026-12-04T19:05:12Z'), orderType: 'Limit', tif: 'Gtc' }, status: 'open', statusTimestamp: at('2026-12-04T19:05:12Z') },
    { order: { coin: '#274340', side: 'A', limitPx: '0.43', sz: '0.0', origSz: '60.0', oid: 900095, timestamp: at('2026-11-26T02:22:40Z'), orderType: 'Market', tif: 'Ioc' }, status: 'filled', statusTimestamp: at('2026-11-26T02:22:40Z') },
    { order: { coin: '#201150', side: 'B', limitPx: '0.48', sz: '500.0', origSz: '500.0', oid: 900094, timestamp: at('2026-12-04T13:12:00Z'), orderType: 'Limit', tif: 'Gtc' }, status: 'rejected', statusTimestamp: at('2026-12-04T13:12:00Z') },
    { order: { coin: '#102491', side: 'B', limitPx: '0.82', sz: '0.0', origSz: '300.0', oid: 900093, timestamp: at('2026-12-04T12:31:08Z'), orderType: 'Market', tif: 'Ioc' }, status: 'filled', statusTimestamp: at('2026-12-04T12:31:08Z') },
    { order: { coin: '#110741', side: 'A', limitPx: '0.56', sz: '50.0', origSz: '50.0', oid: 900102, timestamp: at('2026-12-04T15:41:30Z'), orderType: 'Limit', tif: 'Gtc' }, status: 'open', statusTimestamp: at('2026-12-04T15:41:30Z') },
    { order: { coin: '#201150', side: 'B', limitPx: '0.38', sz: '100.0', origSz: '100.0', oid: 900101, timestamp: at('2026-12-03T22:10:04Z'), orderType: 'Limit', tif: 'Gtc' }, status: 'open', statusTimestamp: at('2026-12-03T22:10:04Z') },
    { order: { coin: '#110741', side: 'B', limitPx: '0.52', sz: '0.0', origSz: '50.0', oid: 900091, timestamp: at('2026-12-03T20:02:00Z'), orderType: 'Limit', tif: 'Gtc' }, status: 'filled', statusTimestamp: at('2026-12-03T20:15:55Z') },
    { order: { coin: '#201150', side: 'B', limitPx: '0.39', sz: '150.0', origSz: '150.0', oid: 900090, timestamp: at('2026-12-02T09:30:00Z'), orderType: 'Limit', tif: 'Gtc' }, status: 'canceled', statusTimestamp: at('2026-12-02T16:40:12Z') },
    { order: { coin: '#201150', side: 'B', limitPx: '0.43', sz: '0.0', origSz: '200.0', oid: 900088, timestamp: at('2026-12-02T16:48:21Z'), orderType: 'Market', tif: 'Ioc' }, status: 'filled', statusTimestamp: at('2026-12-02T16:48:21Z') },
    { order: { coin: '#274340', side: 'B', limitPx: '0.4', sz: '0.0', origSz: '60.0', oid: 900080, timestamp: at('2026-11-25T13:58:44Z'), orderType: 'Limit', tif: 'Gtc' }, status: 'filled', statusTimestamp: at('2026-11-25T14:02:10Z') },
  ],
}

export const FIXTURE_TRADING = {
  fixtureWallet: '0x00000000000000000000000000000000c0ffee01',
  fixtureBalances: [
    { coin: 'USDC', token: 0, total: '1500.0', hold: '38.0', entryNtl: '0.0' },
    { coin: '+201150', token: 20115, total: '200.0', hold: '0.0', entryNtl: '82.0' },
    { coin: '+102491', token: 10249, total: '300.0', hold: '100.0', entryNtl: '240.0' },
    { coin: '+110741', token: 11074, total: '50.0', hold: '50.0', entryNtl: '26.0' },
  ],
  fixtureActivity: FIXTURE_ACTIVITY,
  testnetBooks: {
    '#201150': {
      levels: [
        [
          { px: '0.4', sz: '220', n: 2 },
          { px: '0.38', sz: '500', n: 3 },
        ],
        [
          { px: '0.42', sz: '180', n: 1 },
          { px: '0.45', sz: '900', n: 4 },
        ],
      ],
    },
    // M6: the France No book the Sell dialog prices against.
    '#102491': {
      levels: [
        [
          { px: '0.74', sz: '120', n: 2 },
          { px: '0.71', sz: '400', n: 3 },
        ],
        [
          { px: '0.77', sz: '150', n: 1 },
          { px: '0.8', sz: '600', n: 2 },
        ],
      ],
    },
  },
}

// M7: made-up rank movement for the Leaderboard's arrows. The captured
// leaderboards predate previousRank, so each row gets one from a fixed
// pattern by rank (positive: was that many places lower, so it moved up;
// null: not ranked 24 hours earlier). None of it is real movement.
const MOVES = [2, 0, -1, 5, null, -3, 0, 1, -2, 9, 0, -1]

async function withMadeUpMovement(file) {
  const board = JSON.parse(await readFile(join(FIXTURES, file), 'utf8'))
  board.movementSince = new Date(Date.parse(board.generatedAt) - 24 * 60 * 60 * 1000).toISOString()
  board.rows = board.rows.map((row, index) => {
    const move = MOVES[index % MOVES.length]
    return { ...row, previousRank: move === null ? null : Math.max(1, index + 1 + move) }
  })
  return board
}

// Announce after page load so the next navigation starts without providers.
// The synthetic extensions reject all requests, including connection.
export const announceWallets = `await page.evaluate(() => {
  for (const [rdns, name] of [['app.phantom', 'Phantom'], ['io.metamask', 'MetaMask'], ['io.rabby', 'Rabby']]) {
    const info = { uuid: rdns, name, rdns, icon: '' };
    const provider = { request: async () => { throw { code: 4001 }; } };
    window.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail: { info, provider } }));
  }
});`

export async function loadConfig() {
  const manifest = JSON.parse(await readFile(join(FIXTURES, 'manifest.json'), 'utf8'))
  const wsBooks = JSON.parse(await readFile(join(FIXTURES, manifest.hyperliquid.wsBooks), 'utf8'))
  // Public labels fetched separately for the IDs missing from the frozen
  // catalogues. Synthetic wallet activity stays separate from these records.
  const inlineBodies = JSON.parse(await readFile(join(FIXTURES, 'backend/outcome_labels.json'), 'utf8'))
  for (const [key, hit] of Object.entries(manifest.routes)) {
    if (key.startsWith('/leaderboard?') && hit.status === 200) inlineBodies[key] = await withMadeUpMovement(hit.file)
  }
  return {
    manifest,
    config: {
      apiBase: manifest.apiBase,
      fixtures: FIXTURES,
      routes: manifest.routes,
      inlineBodies,
      testnetInfo: manifest.hyperliquid.testnetInfo,
      wsBooks,
      coinIcons: manifest.hyperliquid.coinIcons ?? {},
      frozenAtMs: Date.parse(manifest.finishedAt ?? manifest.capturedAt),
      ...FIXTURE_TRADING,
    },
  }
}

// The run-code source: the installer with its config baked in.
export function installSource(config) {
  return `async (page) => (${installFixtureMode.toString()})(page, ${JSON.stringify(config)})\n`
}

export async function writeInstallFile() {
  const { config } = await loadConfig()
  await mkdir(dirname(INSTALL_FILE), { recursive: true })
  await writeFile(INSTALL_FILE, installSource(config))
  return INSTALL_FILE
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = await writeInstallFile()
  console.log(`wrote ${file}\nnext: playwright-cli run-code --filename=${file}`)
}
