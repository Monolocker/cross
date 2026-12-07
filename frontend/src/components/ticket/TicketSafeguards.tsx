import { useId, useMemo } from 'react'
import { readAgent } from '../../features/trading/agentStore'
import type { Network } from '../../features/trading/client'
import { useNow } from '../../hooks/useNow'
import { cn } from '@/lib/utils'
import NetworkBadge from '../shell/NetworkBadge'
import { ticketSafeguards } from './safeguardLines'

interface TicketSafeguardsProps {
  network: Network
  // The connected wallet, or null: the trading key belongs to it.
  master: string | null
  className?: string
}

// The rules every order from this app must pass, in view in both tickets
// (M4, critique E-F11). The values are the ones checkTicket enforces; the
// key line reads the trading key from sessionStorage each minute, so its
// time left stays current and an expired key shows as gone.
function TicketSafeguards({ network, master, className }: TicketSafeguardsProps) {
  const now = useNow(60_000)
  const headingId = useId()
  const lines = useMemo(() => {
    const agent = master === null ? null : readAgent(network, master)
    return ticketSafeguards({ master, keyValidUntil: agent?.validUntil ?? null, now })
  }, [network, master, now])

  return (
    <section aria-labelledby={headingId} className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center justify-between gap-2">
        <h3 id={headingId} className="text-sm font-medium text-fg-2">
          Safeguards
        </h3>
        <NetworkBadge network={network} />
      </div>
      <dl className="flex flex-col gap-1">
        {lines.map((line) => (
          <div key={line.label} className="grid grid-cols-[88px_minmax(0,1fr)] gap-2 text-sm">
            <dt className="text-fg-3">{line.label}</dt>
            <dd className={line.tone === 'warn' ? 'text-warn-text' : 'text-fg-2'}>{line.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default TicketSafeguards
