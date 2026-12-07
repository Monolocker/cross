import { describe, expect, it } from 'vitest'
import type { ListEntry } from '../../features/markets/grouping'
import type { OutcomeMarket } from '../../types/market'
import { cardWatch } from './watchState'

function outcome(id: string, label: string): OutcomeMarket {
  return { id, question: `${label}?`, parent: { id: 'q', title: 'Match', role: 'named', outcomeLabel: label } } as unknown as OutcomeMarket
}

const home = outcome('1', 'Shakhtar')
const away = outcome('2', 'Bayern')
const draw = outcome('3', 'Draw')
const match: ListEntry = { kind: 'question', key: 'qq', id: 'q', title: 'Match', named: [away, home, draw], fallback: null, totalNamed: 3 }
const lead = { marketId: '2', label: 'Bayern' }

describe('cardWatch', () => {
  it('watches the lead when nothing on the card is watched', () => {
    expect(cardWatch(match, lead, new Set())).toEqual({ watched: [], toggle: ['2'], names: 'Bayern' })
  })

  it('stays filled when a non-lead outcome is watched, and a press stops watching it', () => {
    const state = cardWatch(match, lead, new Set(['1']))
    expect(state.watched).toEqual([{ id: '1', name: 'Shakhtar' }])
    expect(state.toggle).toEqual(['1'])
    expect(state.names).toBe('Shakhtar')
  })

  it('names every watched outcome', () => {
    expect(cardWatch(match, lead, new Set(['1', '3', 'other'])).names).toBe('Shakhtar, Draw')
  })

  it('needs no outcome name on a single market', () => {
    const single: ListEntry = { kind: 'market', key: '9', market: outcome('9', 'Yes') }
    expect(cardWatch(single, { marketId: '9', label: 'Yes' }, new Set()).names).toBe('')
  })
})
