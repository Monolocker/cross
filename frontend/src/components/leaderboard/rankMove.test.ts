import { describe, expect, it } from 'vitest'
import { rankMove, rankMoveText } from './rankMove'

describe('rankMove', () => {
  it('reads a better rank as up', () => {
    expect(rankMove(2, 5, true)).toEqual({ kind: 'up', places: 3, previous: 5 })
  })
  it('reads a worse rank as down', () => {
    expect(rankMove(4, 1, true)).toEqual({ kind: 'down', places: 3, previous: 1 })
  })
  it('reads an equal rank as same', () => {
    expect(rankMove(3, 3, true)).toEqual({ kind: 'same', previous: 3 })
  })
  it('reads null as new', () => {
    expect(rankMove(3, null, true)).toEqual({ kind: 'new' })
  })
  it('is unknown without movement data', () => {
    expect(rankMove(3, undefined, true)).toEqual({ kind: 'unknown' })
    expect(rankMove(3, 5, false)).toEqual({ kind: 'unknown' })
  })
})

describe('rankMoveText', () => {
  it('says it in words', () => {
    expect(rankMoveText({ kind: 'up', places: 1, previous: 3 })).toBe('Up 1 place (rank 3 then)')
    expect(rankMoveText({ kind: 'down', places: 4, previous: 2 })).toBe('Down 4 places (rank 2 then)')
    expect(rankMoveText({ kind: 'same', previous: 5 })).toBe('No change (rank 5 then)')
    expect(rankMoveText({ kind: 'new' })).toBe('Not ranked 24 hours earlier')
  })
})
