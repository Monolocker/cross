import { describe, expect, it } from 'vitest'
import { isModifiedClick, readView, viewHref } from './location'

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
