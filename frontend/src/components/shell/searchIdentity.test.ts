import { describe, expect, it } from 'vitest'
import { searchIdentity, searchName } from './searchIdentity'

const market = {
  question: 'Buffalo Bills — 2027 NFL winner',
  category: 'sports',
  parent: { id: '200', role: 'named' as const, title: '2027 NFL winner', outcomeLabel: 'Buffalo Bills' },
  competition: 'NFL',
  underlying: null,
}

describe('market identity in global search', () => {
  it('distinguishes a team in a question from the same team in a single matchup', () => {
    expect(searchIdentity(market)).toEqual({ title: 'Buffalo Bills', context: '2027 NFL winner' })
    expect(searchIdentity({ ...market, parent: null, question: 'NFL Regular Season: Patriots v Buffalo Bills' }))
      .toEqual({ title: 'Patriots v Buffalo Bills', context: 'NFL Regular Season' })
  })

  it('names the outcome exactly once for assistive technology even on a shared question', () => {
    expect(searchName(market)).toBe(market.question)
    expect(searchName({ ...market, question: '2027 playoffs' })).toBe('Buffalo Bills — 2027 playoffs')
    expect(searchName({ ...market, parent: null })).toBe(market.question)
  })

  it('retains the range and the full observation date for a price outcome', () => {
    const title = 'BTC price range at Dec 05, 2026 06:00 UTC'
    const outcomeLabel = 'Above 52,534'
    const parent = { ...market.parent, title, outcomeLabel }
    expect(searchIdentity({ ...market, category: 'price', underlying: 'BTC', parent, question: outcomeLabel + ' - ' + title }))
      .toEqual({ title: outcomeLabel, context: title })
  })

  it('never splits an asset prefix, time or unknown market on a colon', () => {
    const question = 'xyz:CL touches 90 by Jan 01, 2027 00:00 UTC'
    expect(searchIdentity({ ...market, parent: null, category: 'price', underlying: 'xyz:CL', question }))
      .toEqual({ title: question, context: null })
    expect(searchIdentity({ ...market, parent: null, category: null, competition: null, question: 'Unknown: event' }))
      .toEqual({ title: 'Unknown: event', context: null })
  })

  it('keeps additional qualifiers and falls back to the full question if the parent lacks a title', () => {
    const question = market.question + ' (postseason only)'
    expect(searchIdentity({ ...market, question }).title).toBe(question)
    expect(searchIdentity({ ...market, parent: { ...market.parent, title: null } }).title).toBe(market.question)
    expect(searchIdentity({ ...market, question: '2027 playoffs' }))
      .toEqual({ title: 'Buffalo Bills', context: '2027 playoffs' })
  })
})
