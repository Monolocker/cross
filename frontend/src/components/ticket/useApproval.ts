import { useEffect, useState } from 'react'
import { readAgent } from '../../features/trading/agentStore'
import type { Network } from '../../features/trading/client'

// Only public approval metadata enters React state. Review and Send also
// read the current key directly at interaction time.
function metadata(network: Network, master: string | null) {
  const agent = master && readAgent(network, master)
  return agent ? { address: agent.address, validUntil: agent.validUntil } : null
}

export function useApproval(network: Network, master: string | null) {
  const [approval, setApproval] = useState(() => metadata(network, master))
  useEffect(() => {
    function refresh() {
      const next = metadata(network, master)
      setApproval((old) => (old?.address === next?.address && old?.validUntil === next?.validUntil ? old : next))
    }
    refresh()
    const timer = window.setInterval(refresh, 1000)
    return () => window.clearInterval(timer)
  }, [network, master])
  return approval
}
