import type { MouseEvent } from 'react'
import { cn } from '@/lib/utils'
import type { Network } from '../../features/trading/client'
import type { WalletState } from '../../features/wallet/useWallet'
import type { OutcomeMarket } from '../../types/market'
import { isModifiedClick, viewHref, type AppView } from './location'
import NavSearch from './NavSearch'
import NetworkBadge from './NetworkBadge'
import WalletButton from './WalletButton'

// Primary pages carry the product; the secondary ones sit beside them,
// smaller and fainter (brief: Discover and Portfolio first; Leaderboard,
// Deployers and Settings secondary).
const PRIMARY: { view: AppView; label: string }[] = [
  { view: 'discover', label: 'Discover' },
  { view: 'portfolio', label: 'Portfolio' },
]

const SECONDARY: { view: AppView; label: string }[] = [
  { view: 'leaderboard', label: 'Leaderboard' },
  { view: 'deployers', label: 'Deployers' },
  { view: 'settings', label: 'Settings' },
]

interface NavLinkProps {
  view: AppView
  label: string
  current: boolean
  secondary?: boolean
  onView: (view: AppView) => void
}

// A real link (so it opens in a new tab on Cmd/Ctrl-click) that
// navigates in-app on a plain click. The current page gets ink text and
// a 2px Signal Blue underline sitting on the header's hairline.
function NavLink({ view, label, current, secondary = false, onView }: NavLinkProps) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (isModifiedClick(event)) {
      return
    }
    event.preventDefault()
    onView(view)
  }
  return (
    <a
      href={viewHref(view, window.location.pathname)}
      aria-current={current ? 'page' : undefined}
      onClick={handleClick}
      className={cn(
        'relative inline-flex items-center px-2 font-medium transition-colors duration-100 hover:text-fg',
        'after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 aria-[current=page]:text-fg aria-[current=page]:after:bg-primary',
        secondary ? 'text-sm text-fg-3' : 'text-base text-fg-2',
      )}
    >
      {label}
    </a>
  )
}

interface AppHeaderProps {
  view: AppView
  markets: OutcomeMarket[]
  network: Network
  wallet: WalletState
  onView: (view: AppView) => void
  onHome: () => void
  onSearchSelect: (marketId: string) => void
  onOpenDashboard: (address: string) => void
}

// One 48px row: brand, primary pages, secondary pages, search, network,
// wallet.
function AppHeader({ view, markets, network, wallet, onView, onHome, onSearchSelect, onOpenDashboard }: AppHeaderProps) {
  function handleHome(event: MouseEvent<HTMLAnchorElement>) {
    if (isModifiedClick(event)) {
      return
    }
    event.preventDefault()
    onHome()
  }

  return (
    <header className="border-b border-line bg-bg">
      <div className="mx-auto flex h-12 max-w-[1440px] items-stretch gap-6 px-6">
        <a
          href={window.location.pathname}
          onClick={handleHome}
          title="Back to Discover"
          className="inline-flex items-center text-base font-semibold tracking-[0.16em] text-fg"
        >
          CROSS
        </a>

        <div className="flex items-stretch gap-4">
          <nav aria-label="Primary" className="flex items-stretch">
            {PRIMARY.map((page) => (
              <NavLink key={page.view} {...page} current={view === page.view} onView={onView} />
            ))}
          </nav>
          <span className="my-4 w-px bg-line-strong" aria-hidden="true" />
          <nav aria-label="Secondary" className="flex items-stretch">
            {SECONDARY.map((page) => (
              <NavLink key={page.view} {...page} current={view === page.view} secondary onView={onView} />
            ))}
          </nav>
        </div>

        <div className="flex max-w-[400px] min-w-[240px] flex-1 items-center">
          <NavSearch markets={markets} onSelect={onSearchSelect} />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <NetworkBadge network={network} />
          <WalletButton wallet={wallet} onOpenDashboard={onOpenDashboard} />
        </div>
      </div>
    </header>
  )
}

export default AppHeader
