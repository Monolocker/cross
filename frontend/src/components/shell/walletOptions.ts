import type { WalletInfo } from '../../features/wallet/eip1193'

const choices = [
  { name: 'Rabby', rdns: 'io.rabby', url: 'https://rabby.io/' },
  { name: 'MetaMask', rdns: 'io.metamask', url: 'https://metamask.com/download' },
]

// Match the extension's announced ID, never just its display name.
export function walletOptions(wallets: WalletInfo[]) {
  return choices.map((choice) => ({
    ...choice,
    provider: wallets.find((info) => info.rdns === choice.rdns),
  }))
}
