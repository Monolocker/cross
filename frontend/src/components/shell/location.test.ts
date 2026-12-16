import { describe, expect, it } from 'vitest'
import { DEFAULT_DISCOVER_FILTERS } from '../../features/markets/discoverView'
import {
  discoverHref,
  isModifiedClick,
  PORTFOLIO_TABS,
  portfolioHref,
  readDiscoverFilters,
  readPortfolioTab,
  readTraderTab,
  withTraderTab,
  readView,
  viewHref,
} from './location'

const TRADER = '0x64ff3e95f57fe707fd9970a9b0fb8e84d3bb7f38'

describe('readView', () => {
  it('is Discover for the bare URL and for junk', () => {
    expect(readView('')).toBe('discover')
    expect(readView('?view=nope')).toBe('discover')
    expect(readView('?view=')).toBe('discover')
  })

  it('reads every page from ?view=', () => {
    expect(readView('?view=portfolio')).toBe('portfolio')
    expect(readView('?view=leaderboard')).toBe('leaderboard')
    expect(readView('?view=deployers')).toBe('deployers')
    expect(readView('?view=settings')).toBe('settings')
    expect(readView('?view=discover')).toBe('discover')
  })

  it('keeps the URLs that worked before Milestone 1', () => {
    expect(readView('?market=53183')).toBe('discover')
    expect(readView(`?trader=${TRADER}`)).toBe('leaderboard')
    expect(readView(`?trader=${TRADER}&window=all`)).toBe('leaderboard')
  })

  it('lets a market or trader link win over ?view=', () => {
    expect(readView('?view=settings&market=53183')).toBe('discover')
    expect(readView(`?view=portfolio&trader=${TRADER}`)).toBe('leaderboard')
  })

  it('ignores an invalid market or trader', () => {
    expect(readView('?market=abc&view=portfolio')).toBe('portfolio')
    expect(readView('?trader=0x123&view=deployers')).toBe('deployers')
  })
})

describe('viewHref', () => {
  it('gives Discover the bare path and the rest ?view=', () => {
    expect(viewHref('discover', '/')).toBe('/')
    expect(viewHref('portfolio', '/')).toBe('/?view=portfolio')
    expect(viewHref('settings', '/app/')).toBe('/app/?view=settings')
  })

  it('round-trips through readView', () => {
    for (const view of ['discover', 'portfolio', 'leaderboard', 'deployers', 'settings'] as const) {
      const href = viewHref(view, '/')
      expect(readView(href.slice(1))).toBe(view)
    }
  })
})

describe('isModifiedClick', () => {
  const plain = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false }

  it('is false only for a plain left click', () => {
    expect(isModifiedClick(plain)).toBe(false)
    expect(isModifiedClick({ ...plain, button: 1 })).toBe(true)
    expect(isModifiedClick({ ...plain, metaKey: true })).toBe(true)
    expect(isModifiedClick({ ...plain, ctrlKey: true })).toBe(true)
    expect(isModifiedClick({ ...plain, shiftKey: true })).toBe(true)
    expect(isModifiedClick({ ...plain, altKey: true })).toBe(true)
  })
})

describe('Discover filters in the URL', () => {
  it('reads the defaults from a bare or junk URL', () => {
    expect(readDiscoverFilters('')).toEqual(DEFAULT_DISCOVER_FILTERS)
    expect(readDiscoverFilters('?tab=nope&category=x&closes=soon&sort=random')).toEqual(DEFAULT_DISCOVER_FILTERS)
  })

  it('reads every filter', () => {
    expect(readDiscoverFilters('?tab=gaps&category=sports&deployer=out&closes=under-24h&sort=movers')).toEqual({
      tab: 'gaps',
      category: 'sports',
      deployer: 'out',
      close: 'under-24h',
      sort: 'movers',
      sport: null,
      asset: null,
    })
  })

  it('reads a sub-filter only inside its own category', () => {
    expect(readDiscoverFilters('?category=sports&sport=soccer').sport).toBe('soccer')
    expect(readDiscoverFilters('?category=tradfi&asset=xyz:GOLD').asset).toBe('xyz:GOLD')
    expect(readDiscoverFilters('?category=crypto&sport=soccer').sport).toBeNull()
    expect(readDiscoverFilters('?sport=soccer&asset=BTC')).toEqual(DEFAULT_DISCOVER_FILTERS)
    expect(readDiscoverFilters('?category=sports&sport=Not%20A%20Slug').sport).toBeNull()
  })

  it('writes a sub-filter with its category, and drops a stray one', () => {
    expect(discoverHref({ ...DEFAULT_DISCOVER_FILTERS, category: 'crypto', asset: 'BTC' }, '/')).toBe(
      '/?category=crypto&asset=BTC',
    )
    expect(discoverHref({ ...DEFAULT_DISCOVER_FILTERS, sport: 'soccer' }, '/')).toBe('/')
  })

  it("keeps Hyperliquid's own deployer (the empty name) apart from no filter", () => {
    expect(readDiscoverFilters('?deployer=').deployer).toBe('')
    expect(readDiscoverFilters('').deployer).toBeNull()
    expect(discoverHref({ ...DEFAULT_DISCOVER_FILTERS, deployer: '' }, '/')).toBe('/?deployer=')
  })

  it('ignores an absurdly long deployer', () => {
    expect(readDiscoverFilters(`?deployer=${'x'.repeat(101)}`).deployer).toBeNull()
  })

  it('writes only what differs from the defaults', () => {
    expect(discoverHref(DEFAULT_DISCOVER_FILTERS, '/')).toBe('/')
    expect(discoverHref({ ...DEFAULT_DISCOVER_FILTERS, tab: 'watchlist' }, '/')).toBe('/?tab=watchlist')
    expect(discoverHref({ ...DEFAULT_DISCOVER_FILTERS, close: '1-7d', sort: 'soonest' }, '/')).toBe(
      '/?closes=1-7d&sort=soonest',
    )
  })

  it('round-trips', () => {
    const filters = {
      tab: 'all',
      category: 'tradfi',
      deployer: 'out',
      close: 'awaiting',
      sort: 'newest',
      sport: null,
      asset: 'xyz:GOLD',
    } as const
    expect(readDiscoverFilters(discoverHref(filters, '/').slice(1))).toEqual(filters)
  })

  it('keeps LIVE in the URL and falls back to Trending for the retired default sort', () => {
    expect(readDiscoverFilters('?sort=default').sort).toBe('trending')
    const live = readDiscoverFilters('?sort=live')
    expect(live.sort).toBe('live')
    expect(discoverHref(live, '/')).toBe('/?sort=live')
  })

  it('leaves a filtered Discover URL on Discover', () => {
    expect(readView('?tab=gaps&category=sports')).toBe('discover')
  })
})

describe('Portfolio tab', () => {
  it('is Positions for the bare Portfolio URL and for junk', () => {
    expect(readPortfolioTab('?view=portfolio')).toBe('positions')
    expect(readPortfolioTab('?view=portfolio&tab=nope')).toBe('positions')
  })

  it('leaves Positions out of the URL', () => {
    expect(portfolioHref('positions', '/')).toBe('/?view=portfolio')
    expect(portfolioHref('orders', '/')).toBe('/?view=portfolio&tab=orders')
  })

  it('round-trips every tab and stays on Portfolio', () => {
    for (const tab of PORTFOLIO_TABS) {
      const search = portfolioHref(tab, '/').slice(1)
      expect(readPortfolioTab(search)).toBe(tab)
      expect(readView(search)).toBe('portfolio')
    }
  })
})

describe('trader tab', () => {
  it('reads the tab, All by default', () => {
    expect(readTraderTab('?trader=0xabc&window=7d&tab=orders')).toBe('orders')
    expect(readTraderTab('?trader=0xabc&window=7d')).toBe('all')
    expect(readTraderTab('?trader=0xabc&tab=nope')).toBe('all')
  })

  it('adds and removes the tab on a trader URL', () => {
    expect(withTraderTab('/?trader=0xabc&window=7d', 'open')).toBe('/?trader=0xabc&window=7d&tab=open')
    expect(withTraderTab('/?trader=0xabc&window=7d&tab=open', 'all')).toBe('/?trader=0xabc&window=7d')
    expect(withTraderTab('/?trader=0xabc&window=7d&tab=open', 'resolved')).toBe('/?trader=0xabc&window=7d&tab=resolved')
  })
})
