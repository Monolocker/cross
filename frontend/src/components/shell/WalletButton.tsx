import { ChevronDown, LayoutDashboard, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { safeIcon, type WalletInfo } from '../../features/wallet/eip1193'
import type { WalletState } from '../../features/wallet/useWallet'
import { shortAddress } from '../../utils/format'

interface WalletButtonProps {
  wallet: WalletState
  onOpenDashboard: (address: string) => void
}

function WalletIcon({ info }: { info: WalletInfo }) {
  const icon = safeIcon(info.icon)
  return icon === null ? null : <img className="size-4" src={icon} alt="" width={16} height={16} />
}

// Header control: connect a browser wallet to see your own account.
// Read-only: connecting shares the public address, nothing is signed and
// no key leaves the wallet.
function WalletButton({ wallet, onOpenDashboard }: WalletButtonProps) {
  const { wallets, status, address, error } = wallet

  let control
  if (status === 'connected' && address !== null && wallet.wallet !== null) {
    const connected = wallet.wallet
    control = (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" title={`${address} via ${connected.name}`}>
            <WalletIcon info={connected} />
            <span className="font-mono text-sm tabular-nums">{shortAddress(address)}</span>
            <ChevronDown className="size-3.5 text-fg-3" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Connected with {connected.name} (read-only)</DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => onOpenDashboard(address)}>
            <LayoutDashboard aria-hidden="true" />
            My dashboard
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={wallet.disconnect}>
            <LogOut aria-hidden="true" />
            Disconnect
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  } else if (status === 'connecting') {
    control = (
      <span className="text-sm text-fg-3" role="status" title="Check your wallet to approve the connection.">
        Approve in your wallet…
      </span>
    )
  } else if (wallets.length === 0) {
    control = <span className="text-sm text-fg-3 max-sm:max-w-28 max-sm:text-right max-sm:leading-tight">No browser wallet detected</span>
  } else if (wallets.length === 1) {
    const only = wallets[0]
    control = (
      <Button variant="primary" onClick={() => wallet.connect(only.uuid)}>
        <span className="max-w-36 truncate" title={only.name}>Connect {only.name}</span>
      </Button>
    )
  } else {
    control = (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="primary">
            Connect wallet
            <ChevronDown className="size-3.5" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Choose a wallet</DropdownMenuLabel>
          {wallets.map((info) => (
            <DropdownMenuItem key={info.uuid} onSelect={() => wallet.connect(info.uuid)}>
              <WalletIcon info={info} />
              {info.name}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  return (
    <div className="relative flex items-center">
      {control}
      {error !== null && (
        <p role="alert" className="absolute top-full right-0 z-40 mt-1 w-max max-w-[min(20rem,calc(100vw-3rem))] rounded-control border border-down/40 bg-down-soft px-3 py-2 text-sm wrap-anywhere text-down-text">
          {error}
        </p>
      )}
    </div>
  )
}

export default WalletButton
