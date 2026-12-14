// Run from anywhere. Build a single local HTML file, never the production bundle.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const root = dirname(fileURLToPath(import.meta.url))
const output = resolve(process.argv[2] || root + '/.preview')
const shots = resolve(process.argv[3] || root + '/../../tests/screenshots/baseline')
const fixtures = resolve(root, '../../tests/fixtures')
const read = (name) => JSON.parse(readFileSync(resolve(fixtures, name), 'utf8'))
const { routes } = read('manifest.json')
const get = (key) => read(routes[key].file)
const list = get('/markets')
const markets = ['1488', '53902', '1491', '53915', '1487', '1490', '1492', '58157', '1489'].map((id) => {
  const { question, parent, change24h, volume24h, book } = list.find((m) => m.id === id)
  const base = '/markets/' + id
  const sides = [0, 1].map((side) => {
    const key = base + '/execution?size=500' + (side ? '&side=1' : '')
    if (!routes[key]) return null
    const { venues, marketId, size } = get(key)
    if (marketId !== id || size !== 500) throw Error(key)
    const { asks, bids, fetchedAt } = get(base + '/book?side=' + side)
    return { venues, asks: asks.slice(0, 5), bids: bids.slice(0, 5), fetchedAt }
  })
  return {
    id,
    name: parent?.outcomeLabel || question,
    question,
    quality: book.quality,
    change24h,
    volume24h,
    sides,
    links: get(base + '/links'),
    sports: !!parent,
    history: get(base + '/candles?range=1w').candles.map((c) => [c.time, c.close]),
  }
})
const rankings = get('/leaderboard?window=7d&limit=100').rows.slice(0, 12)
const { stats, pnlSeries, address, resolved } = get('/traders/' + rankings[0].address + '?window=7d')
const data = {
  markets,
  rankings,
  deployers: get('/deployers'),
  trader: { stats, pnlSeries, address, resolved: resolved.slice(0, 4) },
  references: ['discover', 'event-multi-outcome'].map(
    (n) => 'data:image/png;base64,' + readFileSync(resolve(shots, n + '@1440.png')).toString('base64'),
  ),
}
const tokens = readFileSync(root + '/../../src/styles/tailwind.css', 'utf8')
  .split('@theme static {')[1]
  .split('}')[0]
  .replace(/^.*\*: initial;.*$/gm, '')
const css = readFileSync(root + '/style.css', 'utf8')
const result = await build({
  root,
  configFile: false,
  publicDir: false,
  define: { 'process.env.NODE_ENV': '"production"' },
  build: { write: false, lib: { entry: root + '/entry.tsx', formats: ['iife'], name: 'M9' } },
})
const js = (Array.isArray(result) ? result[0] : result).output.find((o) => o.type === 'chunk').code
mkdirSync(output, { recursive: true })
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data:">
<title>Cross · M9 design review</title>
<link rel="stylesheet" media="print" onload="this.media='all'" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap">
<style>:root{${tokens}}\n${css}</style></head>
<body><div id="root"></div><script type="application/json" id="snapshot">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>
<script>${js.replaceAll('</script', '<\\/script')}</script></body></html>`
writeFileSync(resolve(output, 'index.html'), html)
console.log(resolve(output, 'index.html'))
