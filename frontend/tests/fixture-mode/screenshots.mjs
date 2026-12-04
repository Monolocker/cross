// Screenshots every page in fixture mode at desktop and phone widths.
//
//   npm run build && npx vite preview --port 4173 --strictPort &
//   npm run screenshots -- --out tests/screenshots/baseline   (or omit --out for tests/screenshots/latest)
//
// Options:
//   --out <dir>     where PNGs go (default tests/screenshots/latest)
//   --base <url>    the app (default http://localhost:4173)
//   --only <name>   one shot by name (repeatable)
//
// Every shot is a full-page PNG named <name>@<width>.png (up to
// MAX_HEIGHT tall), taken with CSS animations disabled (the feed ticker
// would otherwise move).

import { execFileSync } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadConfig, writeInstallFile } from './install.mjs'

const SESSION = 'cross-fixtures'
const CLI_CONFIG = join(dirname(fileURLToPath(import.meta.url)), 'cli.config.json')
// Chromium tiles (and repeats) captures taller than ~16k px, and the
// full Discover table is ~22k px. Shots stop at this height; the
// overflow width is kept, so a page wider than the viewport shows it.
const MAX_HEIGHT = 8000
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]

function arg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`)
  return index === -1 ? fallback : process.argv[index + 1]
}
const only = process.argv.flatMap((value, index) => (process.argv[index - 1] === '--only' ? [value] : []))
const outDir = resolve(arg('out', 'tests/screenshots/latest'))
const base = arg('base', 'http://localhost:4173').replace(/\/$/, '')

const { manifest } = await loadConfig()
const m = manifest.markets

// name -> how to reach it: a URL query, or a nav button to click from Discover.
const SHOTS = [
  { name: 'discover', query: '' },
  { name: 'event-tight-sports', query: `?market=${m.tightSports}` },
  { name: 'event-tight-price', query: `?market=${m.tightPrice}` },
  { name: 'event-wide', query: `?market=${m.wide}` },
  { name: 'event-unreliable', query: `?market=${m.unreliable}` },
  { name: 'event-multi-outcome', query: `?market=${m.multiOutcome}` },
  { name: 'event-settled-linked', query: `?market=${m.settledLinked}` },
  { name: 'event-lookalikes', query: `?market=${m.lookalikes}` },
  { name: 'event-unknown', query: '?market=999999999' },
  { name: 'portfolio', nav: 'Portfolio' },
  { name: 'leaderboard', nav: 'Leaderboard' },
  { name: 'trader', query: `?trader=${manifest.topTrader}&window=7d` },
  { name: 'deployers', nav: 'Deployers' },
  { name: 'settings', nav: 'Settings' },
].filter((shot) => only.length === 0 || only.includes(shot.name))

function cli(...args) {
  return execFileSync('playwright-cli', [`-s=${SESSION}`, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
}

function runCode(source) {
  return cli('run-code', source)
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
    const url = base + '/' + (shot.query ?? '')
    // Navigate, settle, optionally click a nav entry, settle, shoot.
    const clickNav =
      shot.nav === undefined
        ? ''
        : `
        const byRole = page.getByRole('button', { name: ${JSON.stringify(shot.nav)}, exact: true });
        await byRole.first().click();
        await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});`
    runCode(`async (page) => {
      await page.goto(${JSON.stringify(url)});
      await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
      ${clickNav}
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(600);
      const size = await page.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        height: document.documentElement.scrollHeight,
      }));
      await page.screenshot({
        path: ${JSON.stringify(target)},
        fullPage: true,
        clip: { x: 0, y: 0, width: size.width, height: Math.min(size.height, ${MAX_HEIGHT}) },
        animations: 'disabled',
        caret: 'hide',
      });
      return 'ok';
    }`)
    console.log(`shot ${shot.name}@${viewport.width}`)
  }
}

cli('close')
console.log(`\n${SHOTS.length * VIEWPORTS.length} screenshots in ${outDir}`)
