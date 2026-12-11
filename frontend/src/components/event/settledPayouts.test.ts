import { describe, expect, it } from 'vitest'
import { settledPayouts } from './settledPayouts'

describe('settledPayouts', () => {
  it('pays $1 on the winning side and $0 on the other', () => {
    expect(settledPayouts({ settleFraction: 0, details: 'template', winningSideIndex: 1 }, 2)).toEqual([0, 1])
  })

  it('splits by the settle fraction when there is no winner', () => {
    expect(settledPayouts({ settleFraction: 0.25, details: '', winningSideIndex: null }, 2)).toEqual([0.25, 0.75])
  })

  it('says nothing it does not know', () => {
    expect(settledPayouts({ settleFraction: null, details: '', winningSideIndex: null }, 2)).toEqual([null, null])
  })
})
