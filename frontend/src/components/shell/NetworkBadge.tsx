import { Badge } from '@/components/ui/badge'
import type { Network } from '../../features/trading/client'

// Always in the header, impossible to miss (DESIGN.md, Network
// indicator): testnet is the warning amber; mainnet is inverted ink, so
// it stands out without borrowing a meaning color.
function NetworkBadge({ network }: { network: Network }) {
  if (network.isMainnet) {
    return (
      <Badge variant="inverse" className="h-6 px-2" title="Orders go to Hyperliquid mainnet and use real funds.">
        Mainnet
      </Badge>
    )
  }
  return (
    <Badge variant="warn" className="h-6 px-2" title="Orders go to Hyperliquid testnet. Testnet funds have no value.">
      <span className="size-1.5 rounded-full bg-warn" aria-hidden="true" />
      {network.name}
    </Badge>
  )
}

export default NetworkBadge
