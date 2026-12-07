import { describe, expect, it } from 'vitest'
import type { OutcomeMarket } from '../../types/market'
import { isFallback, withoutFallbacks } from './fallback'

function market(id: string, role: 'named' | 'fallback' | null): OutcomeMarket {
  return {
    id,
    parent: role === null ? null : { id: 'q', title: 'Question', role, outcomeLabel: id },
  } as unknown as OutcomeMarket
}

describe('fallback outcomes', () => {
  const named = market('1', 'named')
  const fallback = market('2', 'fallback')
  const binary = market('3', null)

  it('recognises a question’s fallback', () => {
    expect(isFallback(fallback)).toBe(true)
    expect(isFallback(named)).toBe(false)
    expect(isFallback(binary)).toBe(false)
  })

  it('drops fallbacks and keeps everything else in order', () => {
    expect(withoutFallbacks([named, fallback, binary]).map((one) => one.id)).toEqual(['1', '3'])
  })

  it('returns the same list when there is nothing to drop', () => {
    const list = [named, binary]
    expect(withoutFallbacks(list)).toBe(list)
  })
})
