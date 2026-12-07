// Tabs through each page in fixture mode and fails when a focused control
// shows no focus indicator (DESIGN.md, Keyboard: focus rings are always
// visible), or sits mostly out of view: off-screen, or clipped by an
// ancestor that hides overflow (the feed ticker once paused mid-slide with
// its focused item off the left edge). Catches the Tailwind v4 trap where `outline-none` (or
// `outline-hidden`) sets --tw-outline-style: none, so a later
// `focus-visible:outline-2` draws a 2px outline of style none.
//
//   npm run build && npx vite preview --port 4173 --strictPort &
//   npm run focus:check
//
// Options:
//   --base <url>   the app (default http://localhost:4173)
//   --tabs <n>     Tab presses per page (default 160)

import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadConfig, writeInstallFile } from './install.mjs'

const SESSION = 'cross-focus'
const CLI_CONFIG = join(dirname(fileURLToPath(import.meta.url)), 'cli.config.json')

function arg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`)
  return index === -1 ? fallback : process.argv[index + 1]
}
const base = arg('base', 'http://localhost:4173').replace(/\/$/, '')
const tabs = Number(arg('tabs', '160'))

const { manifest } = await loadConfig()
const m = manifest.markets
const PAGES = [
  { name: 'discover', query: '' },
  { name: 'discover-category', query: '?category=sports' },
  { name: 'event-multi-outcome', query: `?market=${m.multiOutcome}` },
  { name: 'event-tight-price', query: `?market=${m.tightPrice}` },
]

function cli(...args) {
  return execFileSync('playwright-cli', [`-s=${SESSION}`, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
}

const installFile = await writeInstallFile()
try {
  cli('close')
} catch {
  // No session yet.
}
cli('open', `--config=${CLI_CONFIG}`)
cli('run-code', `--filename=${installFile}`)
cli('resize', '1440', '900')

let failures = 0
for (const target of PAGES) {
  const url = `${base}/${target.query}`
  // A focused element passes when it, or the box around it (a search
  // field draws its ring on its wrapper), shows an outline with a style
  // and width, or a box-shadow (table rows use an inset bar), and at
  // least half of it is inside the window and every clipping ancestor.
  const out = cli(
    'run-code',
    `async (page) => {
      await page.goto(${JSON.stringify(url)});
      await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(400);
      const seen = new Set();
      const bad = [];
      for (let i = 0; i < ${tabs}; i++) {
        await page.keyboard.press('Tab');
        const result = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return null;
          const shows = (node) => {
            const cs = getComputedStyle(node);
            const outline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
            return outline || cs.boxShadow !== 'none';
          };
          let ring = shows(el);
          let node = el.parentElement;
          for (let depth = 0; !ring && node && depth < 2; depth++, node = node.parentElement) ring = shows(node);
          const box = el.getBoundingClientRect();
          let left = Math.max(box.left, 0), right = Math.min(box.right, innerWidth);
          let top = Math.max(box.top, 0), bottom = Math.min(box.bottom, innerHeight);
          for (let up = el.parentElement; up; up = up.parentElement) {
            const cs = getComputedStyle(up);
            if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
            const clip = up.getBoundingClientRect();
            left = Math.max(left, clip.left); right = Math.min(right, clip.right);
            top = Math.max(top, clip.top); bottom = Math.min(bottom, clip.bottom);
          }
          const area = box.width * box.height;
          const inView = area > 0 && Math.max(0, right - left) * Math.max(0, bottom - top) >= area / 2;
          const ok = ring && inView;
          const label = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || '').trim().slice(0, 50);
          const path = el.tagName.toLowerCase() + (el.getAttribute('role') ? '[role=' + el.getAttribute('role') + ']' : '');
          return { ok, why: ring ? 'out of view' : 'no indicator', key: path + '|' + label, path, label };
        });
        if (result === null || seen.has(result.key)) continue;
        seen.add(result.key);
        if (!result.ok) bad.push(result.path + ' "' + result.label + '" (' + result.why + ')');
      }
      return JSON.stringify({ checked: seen.size, bad });
    }`,
  )
  // run-code prints the returned string JSON-encoded on the line after
  // "### Result".
  const encoded = out.match(/### Result\n(".*")/)?.[1]
  const json = encoded === undefined ? undefined : JSON.parse(encoded)
  if (json === undefined) {
    console.log(`${target.name}: could not read the result\n${out}`)
    failures += 1
    continue
  }
  const { checked, bad } = JSON.parse(json)
  console.log(`${target.name}: ${checked} focus stops, ${bad.length} not visibly focused`)
  for (const line of bad) console.log(`  - ${line}`)
  failures += bad.length
}

cli('close')
if (failures > 0) {
  console.log(`\nFAIL: ${failures} focus stop(s) not visibly focused`)
  process.exit(1)
}
console.log('\nOK: every focus stop shows an indicator, in view')
