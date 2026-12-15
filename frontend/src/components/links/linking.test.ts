import { describe, expect, it } from 'vitest'
import type { OutcomeMarket, OutcomeMarketDetail } from '../../types/market'
import {
  byOpenFirst,
  canSuggest,
  closeGap,
  closeGapText,
  defaultTool,
  hyperliquidSides,
  isClosedQuote,
  lookalikeSource,
  ourRules,
  reviewPayload,
  safeVenueUrl,
} from './linking'

function market(category: string, title: string | null): OutcomeMarket {
  return { category, parent: title === null ? null : { id: '1', title, role: 'named', outcomeLabel: 'Juventus' } } as unknown as OutcomeMarket
}

describe('canSuggest', () => {
  it('is true only for football match questions', () => {
    expect(canSuggest(market('sports', 'Serie A: Juventus v Inter'))).toBe(true)
    expect(canSuggest(market('sports', '2027 NFL winner'))).toBe(false)
    expect(canSuggest(market('crypto', 'A v B'))).toBe(false)
    expect(canSuggest(market('sports', null))).toBe(false)
    expect(defaultTool(market('sports', 'Serie A: Juventus v Inter'))).toBe('suggestions')
    expect(defaultTool(market('crypto', null))).toBe('manual')
  })
})

describe('ourRules', () => {
  it('joins the market and question rules, skipping blanks', () => {
    const detail = (rules: string | null, group: string | null) =>
      ({ rules, questionGroup: group === null ? null : { rules: group } }) as unknown as OutcomeMarketDetail
    expect(ourRules(detail('Own.', 'Question.'))).toBe('Own.\n\nQuestion.')
    expect(ourRules(detail(null, 'Question.'))).toBe('Question.')
    expect(ourRules(detail(' ', null))).toBeNull()
    expect(ourRules(null)).toBeNull()
  })
})

describe('closed venue markets', () => {
  it('flags only the closed status words, and lists open markets first', () => {
    expect(isClosedQuote({ status: 'closed' })).toBe(true)
    expect(isClosedQuote({ status: 'Settled ' })).toBe(true)
    expect(isClosedQuote({ status: 'active' })).toBe(false)
    expect(isClosedQuote({ status: 'initialized' })).toBe(false)
    const order = byOpenFirst([{ status: 'closed', id: 1 }, { status: 'active', id: 2 }, { status: 'open', id: 3 }]).map((q) => q.id)
    expect(order).toEqual([2, 3, 1])
  })
})

describe('safeVenueUrl', () => {
  it('passes only https links to the venues themselves', () => {
    expect(safeVenueUrl('https://polymarket.com/event/a/b')).toBe('https://polymarket.com/event/a/b')
    expect(safeVenueUrl('https://kalshi.com/markets/kxsb/kxsb/kxsb-27')).toBe('https://kalshi.com/markets/kxsb/kxsb/kxsb-27')
    expect(safeVenueUrl('http://polymarket.com/event/a')).toBeNull()
    expect(safeVenueUrl('https://polymarket.com.evil.test/event/a')).toBeNull()
    expect(safeVenueUrl('javascript:alert(1)')).toBeNull()
    expect(safeVenueUrl('not a url')).toBeNull()
    expect(safeVenueUrl(null)).toBeNull()
  })
})

describe('lookalikeSource', () => {
  it('names a deployer rather than showing its bare dex code', () => {
    expect(lookalikeSource('xyz')).toBe('Deployer xyz')
    expect(lookalikeSource('')).toBe('Hyperliquid')
  })
})

describe('hyperliquidSides', () => {
  const side = (label: string, index: number) => ({ index, label, coin: `#${index}`, price: null })
  it("names a question outcome's Yes, and a two-sided market's own sides", () => {
    const parent = { id: '1', title: 'NFL winner', role: 'named', outcomeLabel: 'Buffalo Bills' } as unknown as OutcomeMarket['parent']
    expect(hyperliquidSides({ sides: [side('Yes', 0), side('No', 1)], parent, question: 'NFL winner' })).toEqual({ first: 'Yes on Buffalo Bills', second: 'No' })
    expect(hyperliquidSides({ sides: [side('Yes', 0), side('No', 1)], parent: null, question: 'BTC above 100k?' })).toEqual({ first: 'Yes', second: 'No' })
    expect(hyperliquidSides({ sides: [side('ATL', 0), side('DET', 1)], parent: null, question: 'ATL v DET' })).toEqual({ first: 'ATL', second: 'DET' })
  })
})

describe('closeGap', () => {
  const game = { eventAt: '2026-12-06T18:00:00Z', resolvesBy: '2027-03-06T18:00:00Z' }
  const season = { eventAt: null, resolvesBy: '2027-02-21T12:00:00Z' }
  it('passes a market that closes around the event', () => {
    expect(closeGap(game, '2026-12-06T15:15:00Z')).toBeNull()
    expect(closeGap(game, '2026-12-08T15:15:00Z')).toBeNull()
    expect(closeGap(season, '2027-02-28T00:00:00Z')).toBeNull()
    expect(closeGap(game, null)).toBeNull()
    expect(closeGap({ eventAt: null, resolvesBy: null }, '2030-01-01T00:00:00Z')).toBeNull()
  })
  it('flags a season-long market linked to one game, and a close long after resolve-by', () => {
    const gap = closeGap(game, '2027-04-01T03:59:00Z')
    expect(gap).toEqual({ relation: 'after-event', days: 115, against: game.eventAt })
    expect(gap && closeGapText(gap)).toBe("Closes 115 days after this market's event")
    expect(closeGap(season, '2029-02-13T23:30:00Z')?.relation).toBe('after-deadline')
  })
  it('flags a market that closes before the event', () => {
    const gap = closeGap(game, '2026-12-04T00:00:00Z')
    expect(gap?.relation).toBe('before-event')
    expect(gap && closeGapText(gap)).toBe("Closes 3 days before this market's event")
  })
})

describe('reviewing existing venue links', () => {
  const link = { matchLevel: 'comparable', note: 'Different postponement deadlines.' } as const

  it('retains the original note when reaffirming a manual link', () => {
    expect(reviewPayload(link, 'comparable', null)).toEqual(link)
  })

  it('replaces an automatic disclaimer with the approved comparison', () => {
    const auto = { ...link, source: 'auto', note: 'Rules not reviewed.' } as const
    expect(reviewPayload(auto, 'comparable', null)).toEqual({
      matchLevel: 'comparable',
      note: 'Payouts match in the normal case but may differ in edge cases.',
    })
  })

  it('records a known date difference when the note is missing', () => {
    const gap = { days: 39, relation: 'after-deadline', against: '2027-02-21T12:00:00Z' } as const
    expect(reviewPayload({ ...link, note: '  ' }, 'comparable', gap).note).toBe(closeGapText(gap) + '.')
  })

  it('does not reuse a superseded assessment when changing levels', () => {
    expect(reviewPayload(link, 'identical', null)).toEqual({ matchLevel: 'identical', note: '' })
    expect(reviewPayload({ ...link, matchLevel: 'identical' }, 'comparable', null).note).toContain('may differ')
  })
})
