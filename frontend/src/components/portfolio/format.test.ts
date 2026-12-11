import { describe, expect, it } from 'vitest'
import { contracts, filledOfSize, percent, priceCents, stamp, statusLabel, statusVariant, tone, usd } from './format'

describe('priceCents', () => {
  it('prints two decimals of a cent', () => {
    expect(priceCents(0.75212)).toBe('75.21¢')
    expect(priceCents(0.41)).toBe('41.00¢')
    expect(priceCents(null)).toBe('—')
  })
})

describe('usd', () => {
  it('prints dollars to the cent with a real minus sign', () => {
    expect(usd(225.636)).toBe('$225.64')
    expect(usd(-14.364)).toBe('−$14.36')
    expect(usd(1234.5)).toBe('$1,234.50')
  })

  it('signs gains when asked', () => {
    expect(usd(28, true)).toBe('+$28.00')
    expect(usd(-2.5, true)).toBe('−$2.50')
  })

  it('never signs a value that rounds to zero', () => {
    expect(usd(-0.004, true)).toBe('$0.00')
    expect(usd(0.001, true)).toBe('$0.00')
  })

  it('is a dash without a value', () => {
    expect(usd(null)).toBe('—')
  })
})

describe('percent', () => {
  it('signs both ways', () => {
    expect(percent(0.3415)).toBe('+34.15%')
    expect(percent(-0.0598)).toBe('−5.98%')
    expect(percent(0)).toBe('0.00%')
    expect(percent(null)).toBe('—')
  })
})

describe('tone', () => {
  it('follows the sign, with sub-cent amounts flat', () => {
    expect(tone(28)).toBe('up')
    expect(tone(-0.01)).toBe('down')
    expect(tone(0.004)).toBe('flat')
    expect(tone(null)).toBe('flat')
  })
})

describe('contracts and filledOfSize', () => {
  it('groups thousands and keeps fractions', () => {
    expect(contracts('300.0')).toBe('300')
    expect(contracts(1250.5)).toBe('1,250.5')
    expect(filledOfSize('100.0', '40.0')).toBe('60 / 100')
  })
})

describe('stamp', () => {
  it('puts UTC first', () => {
    expect(stamp(Date.parse('2026-12-04T19:05:12Z')).utc).toBe('Dec 04, 2026 19:05 UTC')
  })

  it('is a dash for a missing time', () => {
    expect(stamp(0)).toEqual({ utc: '—', local: null })
  })
})

describe('status', () => {
  it('maps to a badge and a label', () => {
    expect(statusVariant('open')).toBe('selected')
    expect(statusVariant('rejected')).toBe('down')
    expect(statusVariant('perpMarginRejected')).toBe('down')
    expect(statusVariant('filled')).toBe('neutral')
    expect(statusLabel('marginCanceled')).toBe('Margin canceled')
    expect(statusLabel('filled')).toBe('Filled')
  })
})
