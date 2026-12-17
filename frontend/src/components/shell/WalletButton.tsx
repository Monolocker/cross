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
import WalletPicker from './WalletPicker'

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
  const { address, wallet: connected } = wallet
  if (wallet.status !== 'connected' || !address || !connected) {
    return <WalletPicker wallet={wallet} />
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button data-wallet-account="" variant="secondary" title={`${address} via ${connected.name}`}>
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
}

export default WalletButton
