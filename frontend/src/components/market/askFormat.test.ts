import { describe, expect, it } from 'vitest'
import { formatAsk } from './askFormat'

describe('formatAsk', () => {
  it('prints cents to 2 decimals', () => {
    expect(formatAsk(0.3995)).toBe('39.95¢')
    expect(formatAsk(0.4)).toBe('40.00¢')
    expect(formatAsk(0.00049)).toBe('0.05¢')
    expect(formatAsk(0.99999)).toBe('100.00¢')
  })

  it('shows a dash for no ask', () => {
    expect(formatAsk(null)).toBe('—')
  })
})
