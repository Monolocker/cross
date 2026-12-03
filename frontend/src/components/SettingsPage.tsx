import type { Network } from '../features/trading/client'
import { safeIcon, type WalletInfo } from '../features/wallet/eip1193'
import type { WalletState } from '../features/wallet/useWallet'
import { shortAddress } from '../utils/format'
import TradingKeyPanel from './TradingKeyPanel'

function WalletIcon({ info }: { info: WalletInfo }) {
  const icon = safeIcon(info.icon)
  return icon === null ? null : <img className="wallet-option-icon" src={icon} alt="" width={20} height={20} />
}

// The connected wallet, or the wallets this browser offers to connect.
function WalletCard({ network, wallet }: { network: Network; wallet: WalletState }) {
  const connected = wallet.status === 'connected' && wallet.address !== null && wallet.wallet !== null

  return (
    <section className="card card--padded" aria-labelledby="wallet-heading">
      <div className="settings-card-head">
        <div>
          <h2 id="wallet-heading" className="card-title">
            Wallet
          </h2>
          <p className="card-subtitle">Connecting shares your public address only. Nothing is signed until you approve a trading key.</p>
        </div>
        <span className={connected ? 'status-pill status-pill--ok' : 'status-pill'}>
          {connected ? 'Connected' : wallet.status === 'connecting' ? 'Connecting…' : 'Not connected'}
        </span>
      </div>

      {connected && wallet.address !== null && wallet.wallet !== null ? (
        <>
          <dl className="kv settings-kv">
            <div>
              <dt>Wallet</dt>
              <dd className="settings-wallet-name">
                <WalletIcon info={wallet.wallet} />
                {wallet.wallet.name}
              </dd>
            </div>
            <div>
              <dt>Account</dt>
              <dd className="mono" title={wallet.address}>
                {shortAddress(wallet.address)}
              </dd>
            </div>
            <div>
              <dt>Chain ID</dt>
              <dd className="mono">{wallet.chainId ?? 'Unknown'}</dd>
            </div>
            <div>
              <dt>Orders go to</dt>
              <dd>{network.name}</dd>
            </div>
          </dl>
          <div className="settings-actions">
            <button type="button" className="button button--secondary" onClick={wallet.disconnect}>
              Disconnect
            </button>
          </div>
        </>
      ) : wallet.wallets.length === 0 ? (
        <p className="settings-text">
          No browser wallet detected. Install or unlock a wallet extension, then reload this page.
        </p>
      ) : (
        <div className="wallet-options">
          {wallet.wallets.map((info) => (
            <button
              key={info.uuid}
              type="button"
              className="wallet-option"
              disabled={wallet.status === 'connecting'}
              onClick={() => wallet.connect(info.uuid)}
            >
              <WalletIcon info={info} />
              <span>Connect {info.name}</span>
            </button>
          ))}
        </div>
      )}

      {wallet.error !== null && (
        <p className="callout callout--error" role="alert">
          {wallet.error}
        </p>
      )}
    </section>
  )
}

interface SettingsPageProps {
  network: Network
  wallet: WalletState
}

// Settings (29.0, redesigned): the wallet connection and the trading key
// (approve, check, test, forget), with how the key works in the rail.
function SettingsPage({ network, wallet }: SettingsPageProps) {
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Your wallet connection and the trading key Cross signs orders with.</p>
        </div>
        {!network.isMainnet && <span className="pill pill--warn">{network.name}</span>}
      </div>

      <div className="discover-layout">
        <div className="settings-main">
          <WalletCard network={network} wallet={wallet} />

          {wallet.address !== null && wallet.provider !== null ? (
            <TradingKeyPanel
              key={`trading-key:${wallet.address}`}
              network={network}
              provider={wallet.provider}
              master={wallet.address}
              chainId={wallet.chainId}
            />
          ) : (
            <section className="card card--padded" aria-labelledby="trading-key-heading">
              <div className="settings-card-head">
                <div>
                  <h2 id="trading-key-heading" className="card-title">
                    Trading key
                  </h2>
                  <p className="card-subtitle">Connect a wallet to manage your trading key.</p>
                </div>
                <span className="status-pill">Not approved</span>
              </div>
            </section>
          )}
        </div>

        <aside className="discover-rail">
          <section className="card card--padded">
            <h2 className="rail-title">How the trading key works</h2>
            <ul className="rail-bullets">
              <li>Cross creates a key in this browser tab. Your wallet signs one approval for it.</li>
              <li>The key places and cancels orders for your account. It can never withdraw or transfer funds.</li>
              <li>It is forgotten when this tab closes, and Hyperliquid drops the approval after 24 hours.</li>
              <li>Your wallet's own key never leaves the wallet.</li>
            </ul>
          </section>
          <section className="card card--padded">
            <h2 className="rail-title">{network.name} only, for now</h2>
            <p className="rail-note">
              Orders run on {network.name} with test funds. Mainnet trading comes after testnet, with the same key flow.
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}

export default SettingsPage