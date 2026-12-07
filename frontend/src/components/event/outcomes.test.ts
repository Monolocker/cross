import { describe, expect, it } from 'vitest'
import type { OutcomeMarket } from '../../types/market'
import { assignColors, defaultCharted, outcomeLabel, questionOutcomes, sideAsks, toggleCharted, withCurrent } from './outcomes'

type Quality = 'tight' | 'wide' | 'unreliable'

function outcome(id: string, price: number, options: { quality?: Quality; role?: 'named' | 'fallback'; parent?: string | null; bid?: number; ask?: number } = {}): OutcomeMarket {
  const parent = options.parent === undefined ? '200' : options.parent
  const quality = options.quality ?? 'tight'
  return {
    id,
    question: `Outcome ${id} — question`,
    parent: parent === null ? null : { id: parent, title: 'Question', role: options.role ?? 'named', outcomeLabel: `Team ${id}` },
    sides: [{ index: 0, label: 'Yes', coin: `#${id}0`, price }, { index: 1, label: 'No', coin: `#${id}1`, price: 1 - price }],
    book: { quality, source: 'sweep', bid: options.bid ?? price - 0.001, ask: options.ask ?? price + 0.001, spread: 0.002, checkedAt: '' },
  } as unknown as OutcomeMarket
}

describe('questionOutcomes', () => {
  const bills = outcome('1488', 0.18)
  const chiefs = outcome('1491', 0.09)
  const ravens = outcome('1489', 0.5, { quality: 'unreliable' })
  const fallback = outcome('1486', 0.5, { role: 'fallback', quality: 'unreliable' })
  const other = outcome('9', 0.7, { parent: '300' })

  it('lists the question’s outcomes: usable by price, unreliable after, no Fallback', () => {
    expect(questionOutcomes([fallback, ravens, chiefs, other, bills], chiefs).map((one) => one.id)).toEqual([
      '1488',
      '1491',
      '1489',
    ])
  })

  it('keeps the Fallback, last, when it is the page’s own market', () => {
    expect(questionOutcomes([fallback, ravens, chiefs, other, bills], fallback).map((one) => one.id)).toEqual([
      '1488',
      '1491',
      '1489',
      '1486',
    ])
  })

  it('is empty outside a question, or with one outcome listed', () => {
    expect(questionOutcomes([bills], outcome('5', 0.3, { parent: null }))).toEqual([])
    expect(questionOutcomes([other], other)).toEqual([])
  })

  it('names an outcome by its label in the question', () => {
    expect(outcomeLabel(bills)).toBe('Team 1488')
    expect(outcomeLabel(outcome('5', 0.3, { parent: null }))).toBe('Outcome 5 — question')
  })
})

describe('sideAsks', () => {
  it('prices No as 1 − the Yes bid', () => {
    const asks = sideAsks(outcome('1', 0.18, { bid: 0.179, ask: 0.181 }))
    expect(asks.yes).toBeCloseTo(0.181)
    expect(asks.no).toBeCloseTo(0.821)
  })

  it('has no asks on an unreliable book', () => {
    expect(sideAsks(outcome('1', 0.5, { quality: 'unreliable' }))).toEqual({ yes: null, no: null })
  })
})

describe('charted outcomes', () => {
  const list = [outcome('a', 0.4), outcome('b', 0.3), outcome('u', 0.5, { quality: 'unreliable' }), outcome('c', 0.2), outcome('d', 0.1)]

  it('starts with the page’s outcome and the two highest-priced usable others', () => {
    expect(defaultCharted(list, 'c')).toEqual(['c', 'a', 'b'])
    expect(defaultCharted(list, 'a')).toEqual(['a', 'b', 'c'])
  })

  it('toggles within the limits', () => {
    expect(toggleCharted(['a', 'b'], 'c', 'a')).toEqual(['a', 'b', 'c'])
    expect(toggleCharted(['a', 'b', 'c'], 'd', 'a')).toEqual(['a', 'b', 'c'])
    expect(toggleCharted(['a', 'b'], 'b', 'a')).toEqual(['a'])
    expect(toggleCharted(['a', 'b'], 'a', 'a')).toEqual(['a', 'b'])
    expect(toggleCharted(['b'], 'b', 'a')).toEqual(['b'])
  })

  it('adds a new page outcome, replacing the latest line when full', () => {
    expect(withCurrent(['a', 'b'], 'd')).toEqual(['a', 'b', 'd'])
    expect(withCurrent(['a', 'b', 'c'], 'd')).toEqual(['a', 'b', 'd'])
    expect(withCurrent(['a', 'b'], 'a')).toEqual(['a', 'b'])
  })
})

describe('assignColors', () => {
  it('keeps each line’s color and gives a new line the free one', () => {
    const first = assignColors(new Map(), ['a', 'b', 'c'])
    expect([...first]).toEqual([['a', 0], ['b', 1], ['c', 2]])
    const dropped = assignColors(first, ['a', 'c'])
    expect([...dropped]).toEqual([['a', 0], ['c', 2]])
    const added = assignColors(dropped, ['a', 'c', 'd'])
    expect(added.get('d')).toBe(1)
    expect(added.get('c')).toBe(2)
  })
})
