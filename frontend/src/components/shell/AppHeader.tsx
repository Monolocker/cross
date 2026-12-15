import { ChevronDown, Search } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import type { Network } from '../../features/trading/client'
import type { WalletState } from '../../features/wallet/useWallet'
import type { OutcomeMarket } from '../../types/market'
import { isModifiedClick, viewHref, type AppView } from './location'
import NavSearch from './NavSearch'
import NetworkBadge from './NetworkBadge'
import WalletButton from './WalletButton'

// Primary pages carry the product; the secondary ones sit beside them,
// quieter (brief: Discover and Portfolio first; Leaderboard,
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
        'relative inline-flex items-center px-2 font-medium sm:px-0 transition-colors duration-100 hover:text-fg',
        'after:absolute after:inset-x-2 after:-bottom-px sm:after:inset-x-0 after:h-0.5 aria-[current=page]:text-fg aria-[current=page]:after:bg-primary',
        secondary ? 'text-fg-3' : 'text-fg-2',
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

// One 52px desktop row: brand, primary pages, secondary pages, search, network,
// wallet. Below 1024px the nav has its own row so the network and wallet
// stay in view. Below 640px (PF-5, M7 decision 9) it is two rows: brand,
// network and wallet on top; the primary pages, a "More" menu holding
// the secondary ones, and a search button below. The search opens as a
// third row. The network badge never hides.
function AppHeader({ view, markets, network, wallet, onView, onHome, onSearchSelect, onOpenDashboard }: AppHeaderProps) {
  function handleHome(event: MouseEvent<HTMLAnchorElement>) {
    if (isModifiedClick(event)) {
      return
    }
    event.preventDefault()
    onHome()
  }

  // Phone only: the search row, opened by the search button.
  const [searchOpen, setSearchOpen] = useState(false)
  const revealSearch = useCallback(() => setSearchOpen(true), [])
  const searchRow = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (searchOpen) searchRow.current?.querySelector('input')?.focus()
  }, [searchOpen])
  const secondaryCurrent = SECONDARY.find((page) => page.view === view)

  return (
    <header className="border-b border-line bg-bg">
      <div className="mx-auto flex max-w-page flex-wrap items-stretch gap-x-3 px-4 sm:px-6 lg:h-13 lg:flex-nowrap lg:gap-x-5 xl:gap-x-8">
        <a
          href={window.location.pathname}
          onClick={handleHome}
          title="Back to Discover"
          className="order-1 inline-flex h-12 shrink-0 items-center gap-1.5 text-base font-bold tracking-[0.12em] text-fg sm:gap-2 sm:text-lg lg:h-full"
        >
          <svg viewBox="0 0 32 28" className="w-5 sm:w-7" aria-hidden="true">
            <path className="fill-primary" d="M0 3h7l8 9-4 4zM16 17l4-4 11 12h-8z" />
            <path fill="currentColor" d="M0 25 19 3h10L10 25z" />
          </svg>
          CROSS
        </a>

        <div className="order-3 flex h-10 w-full shrink-0 items-stretch gap-4 xl:gap-6 border-t border-line-soft sm:order-5 lg:order-2 lg:h-auto lg:w-auto lg:border-0">
          <nav aria-label="Primary" className="flex items-stretch gap-4 max-sm:-ml-2 max-sm:gap-0 xl:gap-6">
            {PRIMARY.map((page) => (
              <NavLink key={page.view} {...page} current={view === page.view} onView={onView} />
            ))}
          </nav>
          <nav aria-label="Secondary" className="flex items-stretch gap-4 max-sm:hidden xl:gap-6">
            {SECONDARY.map((page) => (
              <NavLink key={page.view} {...page} current={view === page.view} secondary onView={onView} />
            ))}
          </nav>
          <div className="flex items-center sm:hidden">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn('h-8', secondaryCurrent !== undefined && 'text-fg')}
                  aria-label={secondaryCurrent !== undefined ? `More pages (on ${secondaryCurrent.label})` : 'More pages'}
                >
                  {secondaryCurrent?.label ?? 'More'}
                  <ChevronDown className="size-3.5" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {SECONDARY.map((page) => (
                  <DropdownMenuItem key={page.view} onSelect={() => onView(page.view)} aria-current={view === page.view ? 'page' : undefined}>
                    {page.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="ml-auto flex items-center sm:hidden">
            <Button
              variant="ghost"
              size="icon"
              aria-label={searchOpen ? 'Close search' : 'Search markets'}
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen(!searchOpen)}
            >
              <Search aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div
          ref={searchRow}
          className={cn(
            'order-4 w-full items-center pb-2 sm:order-3 sm:ml-auto sm:flex sm:max-w-96 sm:min-w-0 sm:flex-1 sm:pb-0',
            searchOpen ? 'flex' : 'hidden',
          )}
        >
          <NavSearch markets={markets} revealSearch={revealSearch} onSelect={(id) => { setSearchOpen(false); onSearchSelect(id) }} />
        </div>

        <div className="order-2 ml-auto flex h-12 shrink-0 items-center gap-2 sm:order-4 sm:ml-0 lg:h-full xl:gap-4">
          <NetworkBadge network={network} />
          <WalletButton wallet={wallet} onOpenDashboard={onOpenDashboard} />
        </div>
      </div>
    </header>
  )
}

export default AppHeader
