import { Check, Copy, ExternalLink } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { shortAddress } from '../utils/format'

// Hyperliquid's own explorer (listed in the official docs under
// HyperCore tools); /explorer/address/<address> is its address page.
const EXPLORER_URL = 'https://app.hyperliquid.xyz/explorer/address/'
const FEEDBACK_MS = 1500

type CopyState = 'idle' | 'copied' | 'failed'

interface AddressChipProps {
  address: string
  // When given, the short address is a link to the trader's dashboard.
  href?: string
  onOpen?: (address: string) => void
  // In table rows the two icons show on row hover or focus (M7 decision
  // 5); they stay in the tab order either way. The row needs `group`.
  quiet?: boolean
  className?: string
}

// A shortened address in mono with the full one a click away (M7
// decision 5, replacing TraderAddress): copy it, or open it in
// Hyperliquid's explorer. Both icon controls have tooltips and names.
function AddressChip({ address, href, onOpen, quiet = false, className }: AddressChipProps) {
  const [copyState, setCopyState] = useState<CopyState>('idle')

  // Back to the copy icon after a moment; the cleanup cancels the timer
  // if the row disappears first (for example, the window changes).
  useEffect(() => {
    if (copyState === 'idle') return
    const timerId = window.setTimeout(() => setCopyState('idle'), FEEDBACK_MS)
    return () => window.clearTimeout(timerId)
  }, [copyState])

  async function copy() {
    try {
      // The Clipboard API needs a secure context; localhost counts as one.
      await navigator.clipboard.writeText(address)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
  }

  const copyLabel = copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed' : 'Copy address'
  const icons = cn(
    'flex items-center',
    quiet && 'opacity-0 transition-opacity duration-100 group-hover:opacity-100 focus-within:opacity-100',
  )

  return (
    <span className={cn('inline-flex items-center gap-1', className)}>
      {onOpen !== undefined && href !== undefined ? (
        <a
          href={href}
          title={address}
          className="rounded-control font-mono text-base text-fg tabular-nums underline-offset-4 hover:text-primary-text hover:underline"
          onClick={(event) => {
            // A plain click opens it in-app; modified clicks keep the browser's.
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
            event.preventDefault()
            onOpen(address)
          }}
        >
          {shortAddress(address)}
        </a>
      ) : (
        <span title={address} className="font-mono text-base text-fg tabular-nums">
          {shortAddress(address)}
        </span>
      )}
      <span className={icons}>
        <Tooltip content={copyLabel}>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={copyState === 'idle' ? `Copy address ${address}` : copyLabel}
            onClick={() => void copy()}
            className={cn(copyState === 'copied' && 'text-up-text', copyState === 'failed' && 'text-down-text')}
          >
            {copyState === 'copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          </Button>
        </Tooltip>
        <Tooltip content="Open in Hyperliquid explorer">
          <Button asChild size="icon-sm" variant="ghost">
            <a href={`${EXPLORER_URL}${address}`} target="_blank" rel="noopener noreferrer" aria-label={`Open ${address} in Hyperliquid explorer (new tab)`}>
              <ExternalLink aria-hidden="true" />
            </a>
          </Button>
        </Tooltip>
      </span>
      <span className="sr-only" role="status">
        {copyState === 'idle' ? '' : copyLabel}
      </span>
    </span>
  )
}

export default AddressChip
