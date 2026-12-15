import { useId } from 'react'
import type { Network } from '../../features/trading/client'
import { useNow } from '../../hooks/useNow'
import { cn } from '@/lib/utils'
import NetworkBadge from '../shell/NetworkBadge'
import { HelpTip } from '../ui/help-tip'
import { compactOrderLimits, keyLine, ticketSafeguards } from './safeguardLines'

interface TicketSafeguardsProps {
  network: Network
  // The connected wallet, or null: the trading key belongs to it.
  master: string | null
  keyValidUntil: number | null
  className?: string
  compact?: boolean
  onOpenSettings?: () => void
}

// The rules every order from this app must pass, in view in both tickets
// (M4, critique E-F11). The values are the ones checkTicket enforces; the
// key line reads the trading key from sessionStorage each second, so its
// time left stays current and an expired key shows as gone.
function TicketSafeguards({ network, compact, master, className, onOpenSettings, keyValidUntil }: TicketSafeguardsProps) {
  const now = useNow(1000)
  const headingId = useId()
  const approval = { master, keyValidUntil, now }
  const lines = compact ? [keyLine(approval)] : ticketSafeguards(approval)

  return (
    <section aria-labelledby={headingId} className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center justify-between gap-2">
        <h3 id={headingId} className="text-sm font-medium text-fg-2">
          {compact ? (
            <>
              {network.name} limits{' '}
              <HelpTip label="How Testnet limits apply">
                Testnet checks the limit or worst permitted price. Fills must stay within the price band of the best opposite
                quote. The mainnet average cannot guarantee a valid Testnet order.
              </HelpTip>
            </>
          ) : (
            'Safeguards'
          )}
        </h3>
        {!compact && <NetworkBadge network={network} />}
      </div>
      {compact && (
        <dl className="flex justify-between gap-2 text-sm text-fg-3">
          {compactOrderLimits().map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd className="font-mono tabular-nums text-fg-2">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <dl className="flex flex-col gap-1">
        {lines.map((line) => (
          <div key={line.label} className="grid grid-cols-[88px_minmax(0,1fr)] gap-2 text-sm">
            <dt className="text-fg-3">{line.label}</dt>
            <dd className={cn('text-right', line.tone === 'warn' && (!compact || master) ? 'text-warn-text' : 'text-fg-2')}>
              {(line.tone === 'warn' && master && onOpenSettings && !keyValidUntil ? 'No active key' : line.value)
                .split(/([0-9][0-9:,.]*[¢hm]?)/)
                .map((part, i) =>
                  i % 2 ? (
                    <span className="font-mono tabular-nums" key={i}>
                      {part}
                    </span>
                  ) : (
                    part
                  ),
                )}
              {line.tone === 'warn' && master && onOpenSettings && (
                <button className="ml-1 cursor-pointer font-sans text-primary-text underline" onClick={onOpenSettings}>
                  Open Settings
                </button>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default TicketSafeguards
