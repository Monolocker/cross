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
//   - refuses POST /links and DELETE /links/{id} (fixtures are read-only),
//   - stubs wss://api.hyperliquid.xyz/ws: answers `subscribe` for l2Book
//     with a fixed snapshot (an empty book for coins without one) and
//     `ping` with `pong`, so the live book renders the same every time,
//   - serves the testnet /info calls the order ticket makes,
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
          'access-control-allow-methods': 'GET, POST, DELETE',
          'access-control-allow-headers': 'content-type',
        },
      })
    }
    if (request.method() !== 'GET') {
      return json(503, { detail: 'Fixture mode is read-only: links cannot be created or removed.' })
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
    if (body.type === 'l2Book') return json(emptyBook(body.coin))
    if (body.type === 'spotClearinghouseState') return json({ balances: [] })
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

  await page.clock.setFixedTime(new Date(CONFIG.frozenAtMs))
  return `fixture mode on: ${Object.keys(CONFIG.routes).length} backend routes, clock frozen at ${new Date(CONFIG.frozenAtMs).toISOString()}`
}

export async function loadConfig() {
  const manifest = JSON.parse(await readFile(join(FIXTURES, 'manifest.json'), 'utf8'))
  const wsBooks = JSON.parse(await readFile(join(FIXTURES, manifest.hyperliquid.wsBooks), 'utf8'))
  return {
    manifest,
    config: {
      apiBase: manifest.apiBase,
      fixtures: FIXTURES,
      routes: manifest.routes,
      testnetInfo: manifest.hyperliquid.testnetInfo,
      wsBooks,
      coinIcons: manifest.hyperliquid.coinIcons ?? {},
      frozenAtMs: Date.parse(manifest.finishedAt ?? manifest.capturedAt),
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
