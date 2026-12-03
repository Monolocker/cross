import type { Network } from '../features/trading/client'
import type { WalletState } from '../features/wallet/useWallet'
import type { OutcomeMarket } from '../types/market'
import NavSearch from './NavSearch'
import WalletButton from './WalletButton'

// The app's pages (redesign). Discover holds both the market table and,
// when a market is open (?market=), its Event page.
export type AppView = 'discover' | 'portfolio' | 'leaderboard' | 'deployers' | 'settings'

const PAGES: { view: AppView; label: string }[] = [
  { view: 'discover', label: 'Discover' },
  { view: 'portfolio', label: 'Portfolio' },
  { view: 'leaderboard', label: 'Leaderboard' },
  { view: 'deployers', label: 'Deployers' },
]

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

// One row: brand, pages, search, network, wallet, settings.
function AppHeader({ view, markets, network, wallet, onView, onHome, onSearchSelect, onOpenDashboard }: AppHeaderProps) {
  return (
    <header className="shell-header">
      <div className="shell-header-row">
        <button type="button" className="shell-brand" onClick={onHome} title="Back to Discover">
          CROSS
        </button>

        <nav className="shell-nav" aria-label="Main">
          {PAGES.map((page) => (
            <button
              key={page.view}
              type="button"
              className={view === page.view ? 'shell-nav-link shell-nav-link--active' : 'shell-nav-link'}
              aria-current={view === page.view ? 'page' : undefined}
              onClick={() => onView(page.view)}
            >
              {page.label}
            </button>
          ))}
        </nav>

        <div className="shell-search">
          <svg className="shell-search-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <NavSearch markets={markets} onSelect={onSearchSelect} />
        </div>

        <div className="shell-actions">
          {!network.isMainnet && <span className="pill pill--warn">{network.name}</span>}
          <WalletButton wallet={wallet} onOpenDashboard={onOpenDashboard} />
          <button
            type="button"
            className={view === 'settings' ? 'icon-button icon-button--active' : 'icon-button'}
            aria-label="Settings"
            aria-pressed={view === 'settings'}
            title="Settings"
            onClick={() => onView('settings')}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  )
}

export default AppHeader