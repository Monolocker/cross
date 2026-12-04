import { describe, expect, it } from 'vitest'
import { DEFAULT_DISCOVER_FILTERS } from '../../features/markets/discoverView'
import type { OutcomeMarket } from '../../types/market'
import { activeSub, assetLabel, matchesSub, sportKey, sportLabel, subFilterItems, subFilterKind } from './subfilters'

function market(id: string, overrides: Partial<OutcomeMarket>): OutcomeMarket {
  return { id, volume24h: 0, sport: null, underlying: null, ...overrides } as OutcomeMarket
}

describe('sport keys', () => {
  it('folds Hyperliquid’s spellings together', () => {
    expect(sportKey('Football')).toBe('football')
    expect(sportKey('football')).toBe('football')
    expect(sportKey('Soccer')).toBe('soccer')
    expect(sportKey('football/soccer')).toBe('soccer')
    expect(sportKey('Esports')).toBe('esports')
    expect(sportKey('Table Tennis')).toBe('table-tennis')
    expect(sportKey(null)).toBe('other')
    expect(sportKey(undefined)).toBe('other')
  })

  it('labels known sports and title-cases the rest', () => {
    expect(sportLabel('esports')).toBe('eSports')
    expect(sportLabel('table-tennis')).toBe('Table Tennis')
  })
})

describe('assets', () => {
  it('drops the dex prefix from the label only', () => {
    expect(assetLabel('xyz:GOLD')).toBe('GOLD')
    expect(assetLabel('BTC')).toBe('BTC')
    expect(matchesSub(market('1', { underlying: 'xyz:GOLD' }), 'asset', 'xyz:GOLD')).toBe(true)
    expect(matchesSub(market('1', { underlying: 'xyz:GOLD' }), 'asset', 'GOLD')).toBe(false)
  })
})

describe('subFilterKind and activeSub', () => {
  it('gives Sports sports, Crypto and Tradfi assets, nothing else', () => {
    expect(subFilterKind('sports')).toBe('sport')
    expect(subFilterKind('crypto')).toBe('asset')
    expect(subFilterKind('tradfi')).toBe('asset')
    expect(subFilterKind('econ')).toBeNull()
    expect(subFilterKind('all')).toBeNull()
  })

  it('reads the sub-filter that belongs to the category', () => {
    expect(activeSub({ ...DEFAULT_DISCOVER_FILTERS, category: 'sports', sport: 'soccer' })).toEqual({
      kind: 'sport',
      value: 'soccer',
    })
    expect(activeSub({ ...DEFAULT_DISCOVER_FILTERS, category: 'crypto', sport: 'soccer' })).toBeNull()
  })
})

describe('subFilterItems', () => {
  it('orders sports by size with Other last, counting what the other filters leave', () => {
    const scope = [
      market('1', { sport: 'Soccer' }),
      market('2', { sport: 'football/soccer' }),
      market('3', { sport: 'Football' }),
      market('4', { sport: null }),
      market('5', { sport: 'Basketball' }),
      market('6', { sport: 'Basketball' }),
      market('7', { sport: 'Basketball' }),
    ]
    const items = subFilterItems(scope, scope.slice(0, 3), 'sport')
    expect(items.map((item) => [item.label, item.count])).toEqual([
      ['Basketball', 0],
      ['Soccer', 2],
      ['Football', 1],
      ['Other', 0],
    ])
  })

  it('orders assets by 24h volume and skips markets with none', () => {
    const scope = [
      market('1', { underlying: 'ETH', volume24h: 50 }),
      market('2', { underlying: 'BTC', volume24h: 30 }),
      market('3', { underlying: 'BTC', volume24h: 40 }),
      market('4', { underlying: null, volume24h: 999 }),
    ]
    expect(subFilterItems(scope, scope, 'asset').map((item) => [item.value, item.count])).toEqual([
      ['BTC', 2],
      ['ETH', 1],
    ])
  })
})
