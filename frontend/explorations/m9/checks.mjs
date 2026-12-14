// Run with Node 24, independently of the production suite.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { rows, verdict, quoteName, slip, trend, depthPrice, line, units, money, time } from './model.ts'

const fixtures = new URL('../../tests/fixtures/', import.meta.url)
const read = (name) => JSON.parse(readFileSync(new URL(name, fixtures), 'utf8'))
const { routes } = read('manifest.json')
const sides = ['', '&side=1'].map((suffix) => read(routes['/markets/1488/execution?size=500' + suffix].file))
const market = { quality: 'tight', sides }
test('Rank by recorded break-even with the unrounded difference and no single-venue verdict', () => {
  const yes = rows(market, 0, 'Recorded')
  assert.deepEqual(verdict(yes.slice().reverse()), {
    venue: 'Hyperliquid',
    cost: '17.95¢',
    difference: '0.78¢',
    runner: 'Polymarket',
  })
  assert.equal(verdict(yes.slice(0, 1)), null)
  assert.equal(verdict([yes[0], yes[0]]), null)
  assert.equal(verdict(rows(market, 1, 'Recorded')).difference, '1.63¢')
})
test('Keep the venue order, label values and retain local time after UTC', () => {
  const no = rows(market, 1, 'Recorded')
  assert.deepEqual(
    no.map((r) => r.venue),
    ['hyperliquid', 'polymarket', 'kalshi'],
  )
  assert.match(
    quoteName(no[0]),
    /Best ask 81.96¢, Average fill 81.96¢, Cost now \$409.80, Break-even 82.07¢, 21:40:13 UTC/,
  )
  assert.match(time(no[0].bookTime), /^21:40:13 UTC · .+/)
})
test('Never rank a pending, failed, missing, unreliable or partial quote', () => {
  for (const mode of ['Loading', 'Read failed']) assert.deepEqual(rows(market, 0, mode), [])
  assert.deepEqual(rows(market, 1, 'Recorded', true), [])
  assert.deepEqual(rows({ ...market, quality: 'unreliable' }, 0, 'Recorded'), [])
  assert.deepEqual(rows({ ...market, sides: [sides[0], null] }, 1, 'Recorded'), [])
  assert.deepEqual(
    rows({ ...market, sides: [{ venues: [{ ...sides[0].venues[0], filled: 499 }] }] }, 0, 'Recorded'),
    [],
  )
})
test('Keep small slippage visible and distinguish adjacent depth levels', () => {
  assert.equal(slip(0), '0.00¢')
  assert.equal(slip(0.00002452), '<0.01¢')
  assert.equal(depthPrice(0.82076), '82.076¢')
  assert.equal(money(89.64226), '$89.64')
  assert.equal(units(888980), '888,980')
})
test('Trend uses the first and last 7d closes, with a neutral band under 0.1 cent', () => {
  assert.equal(trend([]), 'flat')
  for (const [last, result] of [
    [0.1011, 'up'],
    [0.0996, 'flat'],
    [0.09, 'down'],
  ])
    assert.equal(
      trend([
        ['a', 0.1],
        ['b', 0.5],
        ['c', last],
      ]),
      result,
    )
  assert.equal(line([], 100, 50), '')
  assert.equal(line([1, 2], 100, 50), 'M0.00,47.00L100.00,3.00')
  assert.equal(line([1, 2], 100, 50, true), 'M0.00,47.00H100.00V3.00')
})
