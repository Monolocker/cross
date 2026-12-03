import type { Network } from '../features/trading/client'
import { useTradingKey } from '../features/trading/useTradingKey'
import type { Eip1193Provider } from '../features/wallet/eip1193'
import { shortAddress } from '../utils/format'

interface TradingKeyPanelProps {
  network: Network
  provider: Eip1193Provider
  master: string
  chainId: number | null
}

// Milestone 27.4 (redesigned card): approve a trading key (an agent
// wallet) on testnet. Your wallet signs ONE approval; after that the key
// signs trades in this tab. It cannot withdraw or transfer funds.
// Render it with key={master}: a different account remounts it, so its
// state starts from that account's own stored key.
function TradingKeyPanel({ network, provider, master, chainId }: TradingKeyPanelProps) {
  const tradingKey = useTradingKey({ network, provider, master, chainId })
  const { agent, pendingAddress, status, message, error } = tradingKey
  const busy = status !== 'idle'

  return (
    <section className="card card--padded" aria-labelledby="trading-key-heading">
      <div className="settings-card-head">
        <div>
          <h2 id="trading-key-heading" className="card-title">
            Trading key
          </h2>
          <p className="card-subtitle">Signs orders and cancels for your account on {network.name}. It can never withdraw.</p>
        </div>
        <span className={agent !== null ? 'status-pill status-pill--ok' : 'status-pill'}>
          {agent !== null ? 'Approved' : 'Not approved'}
        </span>
      </div>

      {agent === null ? (
        <>
          <p className="settings-text">
            Trading uses a key created in this tab and approved once by your wallet. It can place and cancel orders for
            your account, never withdraw. It is forgotten when this tab closes.
          </p>
          <div className="settings-actions">
            <button type="button" className="button button--primary" disabled={busy} onClick={tradingKey.approve}>
              Approve trading key
            </button>
          </div>
        </>
      ) : (
        <>
          <dl className="kv settings-kv">
            <div>
              <dt>Key</dt>
              <dd className="mono" title={agent.address}>
                {shortAddress(agent.address)}
              </dd>
            </div>
            <div>
              <dt>Name</dt>
              <dd className="mono">{agent.name}</dd>
            </div>
            <div>
              <dt>Approved</dt>
              <dd>{new Date(agent.approvedAt).toLocaleTimeString()}</dd>
            </div>
            <div>
              <dt>Expires</dt>
              <dd>{new Date(agent.validUntil).toLocaleString()}</dd>
            </div>
          </dl>
          <div className="settings-actions">
            <button type="button" className="button button--secondary" disabled={busy} onClick={tradingKey.check}>
              Check on {network.name}
            </button>
            <button type="button" className="button button--secondary" disabled={busy} onClick={tradingKey.test}>
              Test with a harmless cancel
            </button>
            <button type="button" className="button button--danger" disabled={busy} onClick={tradingKey.forget}>
              Forget key
            </button>
          </div>
        </>
      )}

      {status === 'approving' && pendingAddress !== null && (
        <p className="callout callout--info" role="status">
          Your wallet will ask you to sign <code>HyperliquidTransaction:ApproveAgent</code>. Check that it shows
          hyperliquidChain <code>{network.name}</code>, agentName <code>cross valid_until …</code> (expiry in 24 hours) and
          agentAddress <code>{pendingAddress}</code>.
        </p>
      )}
      {(status === 'checking' || status === 'testing') && (
        <p className="callout callout--info" role="status">
          Asking {network.name}…
        </p>
      )}
      {message !== null && (
        <p className="callout callout--neutral" role="status">
          {message}
        </p>
      )}
      {error !== null && (
        <p className="callout callout--error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}

export default TradingKeyPanel