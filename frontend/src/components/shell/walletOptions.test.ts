import { expect, it } from 'vitest'
import { walletOptions } from './walletOptions'

function wallet(rdns: string, name: string) {
  return { rdns, name, uuid: rdns, icon: '' }
}

it('offers only Rabby and MetaMask in that order, independent of discovery order', () => {
  const rabby = wallet('io.rabby', 'Rabby Wallet')
  const metamask = wallet('io.metamask', 'MetaMask')
  const choices = walletOptions([wallet('app.phantom', 'Phantom'), metamask, rabby])
  expect(choices.map((item) => item.name)).toEqual(['Rabby', 'MetaMask'])
  expect(choices.map((item) => item.provider)).toEqual([rabby, metamask])
})

it('keeps both choices but only connects matching extensions', () => {
  const rabby = wallet('io.rabby', 'Rabby')
  const choices = walletOptions([rabby, wallet('test.other', 'MetaMask')])
  expect(choices[0].provider).toBe(rabby)
  expect(choices[1].provider).toBeUndefined()
  expect(walletOptions([]).every((item) => !item.provider)).toBe(true)
})
