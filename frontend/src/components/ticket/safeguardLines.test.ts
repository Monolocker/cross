import { describe, expect, it } from 'vitest'
import { compactOrderLimits, keyLine, orderRuleLines, ticketSafeguards } from './safeguardLines'

const NOW = Date.parse('2026-12-04T21:39:51Z')
const MASTER = '0x0000000000000000000000000000000000000001'

describe('orderRuleLines', () => {
  it('shows all three limits in the compact Event footer', () => {
    expect(compactOrderLimits()).toEqual([
      { label: 'Buy cap', value: '900 USDC' },
      { label: 'Price band', value: '±5¢' },
      { label: 'Minimum', value: '1 USDC' },
    ])
  })

  it('states the enforced values', () => {
    expect(orderRuleLines().map((line) => line.value)).toEqual([
      'Buys up to 900 USDC',
      'Fills at most 5¢ past the best price',
      '1 USDC per order',
    ])
  })
})

describe('keyLine', () => {
  it('asks for a wallet when none is connected', () => {
    expect(keyLine({ master: null, keyValidUntil: null, now: NOW })).toEqual({
      label: 'Trading key',
      value: 'Connect a wallet to approve one',
      tone: 'warn',
    })
  })

  it('asks for a key when there is none or it has expired', () => {
    expect(keyLine({ master: MASTER, keyValidUntil: null, now: NOW }).value).toBe('None: approve one in Settings')
    expect(keyLine({ master: MASTER, keyValidUntil: NOW, now: NOW }).tone).toBe('warn')
  })

  it('gives the expiry UTC first, then the time left', () => {
    const line = keyLine({ master: MASTER, keyValidUntil: NOW + 6 * 3_600_000 + 20 * 60_000, now: NOW })
    expect(line.value).toMatch(/^Expires 03:59:51 UTC \(.+\), 6h 20m left$/)
    expect(line.tone).toBe('normal')
  })

  it('warns in the last hour', () => {
    const line = keyLine({ master: MASTER, keyValidUntil: NOW + 25 * 60_000, now: NOW })
    expect(line.value).toMatch(/25 min left$/)
    expect(line.tone).toBe('warn')
  })
})

describe('ticketSafeguards', () => {
  it('lists the rules, then the key', () => {
    expect(ticketSafeguards({ master: null, keyValidUntil: null, now: NOW }).map((line) => line.label)).toEqual([
      'Order cap',
      'Price band',
      'Minimum',
      'Trading key',
    ])
  })
})
