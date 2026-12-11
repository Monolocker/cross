import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { PageHeader } from '@/components/ui/page-header'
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
      <PanelHeader className="items-start py-3">
        <div className="flex min-w-0 flex-col gap-1">
          <PanelTitle id="wallet-heading">Wallet</PanelTitle>
          <p className="text-sm text-fg-3">Connecting shares your public address only. Nothing is signed until you approve a trading key.</p>
        </div>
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
                ['Chain ID', <span key="c" className="font-mono tabular-nums">{wallet.chainId ?? 'Unknown'}</span>],
                ['Orders go to', network.name],
              ]}
            />
            <div>
              <Button variant="secondary" onClick={wallet.disconnect}>
                Disconnect
              </Button>
            </div>
          </>
        ) : wallet.wallets.length === 0 ? (
          <p className="text-base text-fg-2">No browser wallet detected. Install or unlock a wallet extension, then reload this page.</p>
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

// Settings (29.0; M7 decision 7): the wallet connection and the trading
// key (approve, check, test, forget), with how the key works in the rail.
function SettingsPage({ network, wallet }: SettingsPageProps) {
  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 pt-6 pb-10">
      <PageHeader
        title="Settings"
        subtitle="Your wallet connection and the trading key Cross signs orders with."
        actions={<NetworkBadge network={network} />}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-6">
          <WalletPanel network={network} wallet={wallet} />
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
              <PanelHeader className="items-start py-3">
                <div className="flex min-w-0 flex-col gap-1">
                  <PanelTitle id="trading-key-heading">Trading key</PanelTitle>
                  <p className="text-sm text-fg-3">Connect a wallet to manage your trading key.</p>
                </div>
                <Badge>Not approved</Badge>
              </PanelHeader>
            </Panel>
          )}
        </div>

        <aside aria-label="About the trading key" className="flex flex-col gap-4 lg:sticky lg:top-4">
          <Panel>
            <PanelHeader>
              <PanelTitle className="text-base">How the trading key works</PanelTitle>
            </PanelHeader>
            <PanelBody>
              <ul className="flex list-disc flex-col gap-2 pl-4 text-sm text-fg-2 marker:text-fg-4">
                <li>Cross creates a key in this browser tab. Your wallet signs one approval for it.</li>
                <li>The key places and cancels orders for your account. It can never withdraw or transfer funds.</li>
                <li>It is forgotten when this tab closes, and Hyperliquid drops the approval after 24 hours.</li>
                <li>Your wallet's own key never leaves the wallet.</li>
              </ul>
            </PanelBody>
          </Panel>
          <Panel>
            <PanelHeader>
              <PanelTitle className="text-base">{network.name} only, for now</PanelTitle>
            </PanelHeader>
            <PanelBody className="text-sm text-fg-2">
              Orders run on {network.name} with test funds. Mainnet trading comes after testnet, with the same key flow.
            </PanelBody>
          </Panel>
        </aside>
      </div>
    </div>
  )
}

export default SettingsPage
