import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { Panel, PanelBody, PanelHeader, PanelTitle } from '@/components/ui/panel'
import { cn } from '@/lib/utils'
import type { Network } from '../features/trading/client'
import { useTradingKey } from '../features/trading/useTradingKey'
import type { Eip1193Provider } from '../features/wallet/eip1193'
import { useNow } from '../hooks/useNow'
import { formatTime, shortAddress } from '../utils/format'
import { timeLeft } from './settings/expiry'
import Facts from './settings/Facts'

interface TradingKeyPanelProps {
  network: Network
  provider: Eip1193Provider
  master: string
  chainId: number | null
}

// A time from ms, UTC first and local second, in one line.
function When({ ms }: { ms: number }) {
  const time = formatTime(new Date(ms).toISOString())
  if (time === null) return <>—</>
  return (
    <span className="font-mono tabular-nums">
      <span className="whitespace-nowrap text-fg">{time.utc}</span>
      {time.local !== null && (
        <>
          {' '}
          <span className="whitespace-nowrap text-fg-3">({time.local})</span>
        </>
      )}
    </span>
  )
}

// Milestone 27.4 (on the design system in M7, decision 7): approve a
// trading key (an agent wallet) on testnet. Your wallet signs ONE
// approval; after that the key signs trades in this tab. It cannot
// withdraw or transfer funds. Render it with key={master}: a different
// account remounts it, so its state starts from that account's own key.
// The expiry is always visible, UTC first, with the time left beside it
// (amber under an hour).
function TradingKeyPanel({ network, provider, master, chainId }: TradingKeyPanelProps) {
  const tradingKey = useTradingKey({ network, provider, master, chainId })
  const { agent, pendingAddress, status, message, error } = tradingKey
  const busy = status !== 'idle'
  const now = useNow(30_000)
  const left = agent === null ? null : timeLeft(agent.validUntil, now)

  return (
    <Panel aria-labelledby="trading-key-heading">
      <PanelHeader className="items-start py-3">
        <div className="flex min-w-0 flex-col gap-1">
          <PanelTitle id="trading-key-heading">Trading key</PanelTitle>
          <p className="text-sm text-fg-3">Signs orders and cancels for your account on {network.name}. It can never withdraw.</p>
        </div>
        <Badge variant={agent !== null ? 'up' : 'neutral'}>{agent !== null ? 'Approved' : 'Not approved'}</Badge>
      </PanelHeader>
      <PanelBody className="flex flex-col gap-4">
        {agent === null ? (
          <>
            <p className="max-w-[68ch] text-base text-fg-2">
              Trading uses a key created in this tab and approved once by your wallet. It can place and cancel orders for your
              account, never withdraw. It is forgotten when this tab closes.
            </p>
            <div>
              <Button variant="primary" disabled={busy} onClick={tradingKey.approve}>
                Approve trading key
              </Button>
            </div>
          </>
        ) : (
          <>
            <Facts
              rows={[
                [
                  'Key',
                  <span key="k" className="font-mono tabular-nums" title={agent.address}>
                    {shortAddress(agent.address)}
                  </span>,
                ],
                ['Name', <span key="n" className="font-mono">{agent.name}</span>],
                ['Approved', <When key="a" ms={agent.approvedAt} />],
                [
                  'Expires',
                  <span key="e" className="flex flex-col gap-0.5">
                    <When ms={agent.validUntil} />
                    {left !== null && (
                      <span className={cn('text-sm', left.expired ? 'text-down-text' : left.soon ? 'text-warn-text' : 'text-fg-3')}>
                        {left.expired ? 'Expired: approve a new key to trade' : left.soon ? `Expires ${left.text}` : left.text}
                      </span>
                    )}
                  </span>,
                ],
              ]}
            />
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" disabled={busy} onClick={tradingKey.check}>
                Check on {network.name}
              </Button>
              <Button variant="secondary" disabled={busy} onClick={tradingKey.test}>
                Test with a harmless cancel
              </Button>
              <Button variant="danger" disabled={busy} onClick={tradingKey.forget}>
                Forget key
              </Button>
            </div>
          </>
        )}
        {status === 'approving' && pendingAddress !== null && (
          <Callout role="status" title="Check what your wallet shows">
            It will ask you to sign <code className="font-mono">HyperliquidTransaction:ApproveAgent</code> with hyperliquidChain{' '}
            <code className="font-mono">{network.name}</code>, agentName <code className="font-mono">cross valid_until …</code> (expiry
            in 24 hours) and agentAddress <code className="font-mono break-all">{pendingAddress}</code>.
          </Callout>
        )}
        {(status === 'checking' || status === 'testing') && <Callout role="status">Asking {network.name}…</Callout>}
        {message !== null && <Callout role="status">{message}</Callout>}
        {error !== null && (
          <Callout variant="error" role="alert">
            {error}
          </Callout>
        )}
      </PanelBody>
    </Panel>
  )
}

export default TradingKeyPanel
