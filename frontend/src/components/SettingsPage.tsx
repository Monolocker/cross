import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { compactOrderLimits } from './ticket/safeguardLines'
import { Panel, PanelBody, PanelHeader, PanelTitle } from '@/components/ui/panel'
import type { Network } from '../features/trading/client'
import { safeIcon, type WalletInfo } from '../features/wallet/eip1193'
import type { WalletState } from '../features/wallet/useWallet'
import { shortAddress } from '../utils/format'
import TradingKeyPanel from './TradingKeyPanel'
import Facts from './settings/Facts'
import NetworkBadge from './shell/NetworkBadge'

function WalletIcon({ info }: { info: WalletInfo }) {
  const icon = safeIcon(info.icon)
  return icon === null ? null : <img className="size-5 shrink-0 rounded-sm" src={icon} alt="" width={20} height={20} />
}

// The connected wallet, or the wallets this browser offers to connect.
function WalletPanel({ network, wallet }: { network: Network; wallet: WalletState }) {
  const connected = wallet.status === 'connected' && wallet.address !== null && wallet.wallet !== null
  return (
    <Panel aria-labelledby="wallet-heading">
      <PanelHeader className="flex-wrap gap-2 py-3">
        <PanelTitle id="wallet-heading">Wallet</PanelTitle>
        <Badge variant={connected ? 'up' : 'neutral'}>
          {connected ? 'Connected' : wallet.status === 'connecting' ? 'Connecting…' : 'Not connected'}
        </Badge>
      </PanelHeader>
      <PanelBody className="flex flex-col gap-4">
        {connected && wallet.address !== null && wallet.wallet !== null ? (
          <>
            <Facts
              rows={[
                [
                  'Wallet',
                  <span key="w" className="inline-flex items-center gap-2">
                    <WalletIcon info={wallet.wallet} />
                    {wallet.wallet.name}
                  </span>,
                ],
                [
                  'Account',
                  <span key="a" className="font-mono tabular-nums" title={wallet.address}>
                    {shortAddress(wallet.address)}
                  </span>,
                ],
                [
                  'Chain ID',
                  <span key="c" className="font-mono tabular-nums">
                    {wallet.chainId ?? 'Unknown'}
                  </span>,
                ],
                ['Order network', network.name],
              ]}
            />
            <div>
              <Button variant="secondary" onClick={wallet.disconnect}>
                Disconnect
              </Button>
            </div>
          </>
        ) : wallet.wallets.length === 0 ? (
          <p className="text-base text-fg-2">
            No browser wallet detected. Install or unlock a wallet extension, then reload this page.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {wallet.wallets.map((info) => (
              <Button
                key={info.uuid}
                variant="secondary"
                size="lg"
                disabled={wallet.status === 'connecting'}
                onClick={() => wallet.connect(info.uuid)}
              >
                <WalletIcon info={info} />
                Connect {info.name}
              </Button>
            ))}
          </div>
        )}
        <p className="text-sm text-fg-3 text-pretty">
          Connecting shares your public address. Your private key stays in your wallet.
        </p>
        {wallet.error !== null && (
          <Callout variant="error" role="alert">
            {wallet.error}
          </Callout>
        )}
      </PanelBody>
    </Panel>
  )
}

interface SettingsPageProps {
  network: Network
  wallet: WalletState
}

// Keep network limits and approval scope next to the trading key.
function SettingsPage({ network, wallet }: SettingsPageProps) {
  return (
    <div className="mx-auto flex max-w-[1080px] flex-col gap-4 px-6 pt-4 pb-10">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
        <NetworkBadge network={network} />
      </header>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <WalletPanel network={network} wallet={wallet} />
        <div className="flex min-w-0 flex-col gap-4">
          {wallet.address !== null && wallet.provider !== null ? (
            <TradingKeyPanel
              key={`trading-key:${wallet.address}`}
              network={network}
              provider={wallet.provider}
              master={wallet.address}
              chainId={wallet.chainId}
            />
          ) : (
            <Panel aria-labelledby="trading-key-heading">
              <PanelHeader className="flex-wrap gap-2 py-3">
                <PanelTitle id="trading-key-heading">Trading key</PanelTitle>
                <Badge>Not approved</Badge>
              </PanelHeader>
              <PanelBody>
                <p className="text-fg-2">Connect a wallet to approve a trading key for this tab.</p>
                <p className="mt-2 text-sm text-fg-3">
                  A trading key can place and cancel orders. It cannot transfer or withdraw funds.
                </p>
              </PanelBody>
            </Panel>
          )}
          {!network.isMainnet && (
            <section aria-label="Testnet order limits" className="px-1">
              <h2 className="font-medium">Testnet order limits</h2>
              <dl className="mt-2 grid grid-cols-3 gap-3">
                {compactOrderLimits().map(({ label, value }) => (
                  <div key={label}>
                    <dt className="text-sm text-fg-3">{label}</dt>
                    <dd className="font-mono tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-2 text-sm text-fg-3">Orders use test funds. Mainnet trading is unavailable.</p>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

export default SettingsPage
