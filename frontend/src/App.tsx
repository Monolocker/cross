import { useEffect, useMemo, useState } from "react"
import { useAllElsewhere } from "./api/allElsewhere"
import { useMarketDetail, useMarkets } from "./api/queries"
import AccountPage from "./components/AccountPage"
import AppHeader, { type AppView } from "./components/AppHeader"
import DeployerDirectory from "./components/DeployerDirectory"
import DiscoverPage from "./components/discover/DiscoverPage"
import EventPage from "./components/event/EventPage"
import FeedTicker from "./components/FeedTicker"
import LeaderboardPanel from "./components/LeaderboardPanel"
import LeaderboardTable from "./components/LeaderboardTable"
import SettingsPage from "./components/SettingsPage"
import TraderDashboard from "./components/TraderDashboard"
import { groupByMarket } from "./features/markets/crossVenue"
import { DEFAULT_DISCOVER_FILTERS, type DiscoverFilters } from "./features/markets/discoverView"
import { marketHref, readMarketLocation } from "./features/markets/url"
import { useWatchlist } from "./features/markets/useWatchlist"
import { readTraderLocation, traderHref } from "./features/trader/url"
import { TESTNET } from "./features/trading/client"
import { useWallet } from "./features/wallet/useWallet"
import { useNow } from "./hooks/useNow"
import type { LeaderboardWindow } from "./types/leaderboard"

// Bucket boundaries are hours and days apart; re-evaluating them once
// a minute is far more precise than they need.
const CLOCK_TICK_MS = 60_000

// The redesign's shell: one header row (brand, pages, search, network,
// wallet, settings), the feed strip, then the page. Discover shows the
// market table, or a market's Event page when one is open (?market=).
// Portfolio, Leaderboard, Deployers and Settings keep their existing
// components for now, inside a light "legacy" surface.
function App() {
  const [selectedMarketId, setSelectedMarketId] = useState<string | null>(() => readMarketLocation())
  const [filters, setFilters] = useState<DiscoverFilters>(DEFAULT_DISCOVER_FILTERS)
  // A shared ?trader= link opens straight into the Leaderboard (26.3).
  const [view, setView] = useState<AppView>(() => (readTraderLocation() !== null ? "leaderboard" : "discover"))
  // Leaderboard kept here, not inside the view, b/c sidebar and workspace
  // table both need it
  const [leaderboardWindow, setLeaderboardWindow] = useState<LeaderboardWindow>("7d")
  // The trader dashboard (26.3): which trader is open, and its window.
  // Both mirror the URL (?trader=0x…&window=30d), read once at start.
  const [selectedTrader, setSelectedTrader] = useState<string | null>(() => readTraderLocation()?.address ?? null)
  const [traderWindow, setTraderWindow] = useState<LeaderboardWindow>(() => readTraderLocation()?.window ?? "30d")

  // Back / Forward change the URL without reloading; popstate is how the
  // app hears about it, and the URL is then the source of truth.
  useEffect(() => {
    function handlePopState() {
      const trader = readTraderLocation()
      setSelectedTrader(trader?.address ?? null)
      if (trader !== null) {
        setTraderWindow(trader.window)
        setView("leaderboard")
        return
      }
      const market = readMarketLocation()
      setSelectedMarketId(market)
      if (market !== null) {
        setView("discover")
      }
    }
    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [])

  const now = useNow(CLOCK_TICK_MS)
  const wallet = useWallet()
  const watchlist = useWatchlist()
  const marketsQuery = useMarkets()
  const detailQuery = useMarketDetail(selectedMarketId)
  const elsewhereQuery = useAllElsewhere()

  const markets = useMemo(() => marketsQuery.data ?? [], [marketsQuery.data])
  const elsewhereByMarket = useMemo(() => groupByMarket(elsewhereQuery.data ?? []), [elsewhereQuery.data])

  // Errors only matter when there is no data to show. A failed
  // background refetch keeps the last good data on screen.
  const listError = marketsQuery.data === undefined && marketsQuery.error !== null ? marketsQuery.error.message : null
  const elsewhereError =
    elsewhereQuery.data === undefined && elsewhereQuery.error !== null ? elsewhereQuery.error.message : null

  const detail = detailQuery.data ?? null
  const detailError = detail === null && detailQuery.error !== null ? detailQuery.error.message : null

  // A market can settle and drop out of the refreshed list while it is
  // open. The detail response is an OutcomeMarket too, so it keeps the
  // page populated.
  const selectedMarket = markets.find((market) => market.id === selectedMarketId) ?? detail

  // Leaving the leaderboard closes an open trader dashboard and its URL.
  function closeTraderUrl() {
    if (selectedTrader !== null) {
      setSelectedTrader(null)
      window.history.replaceState(null, "", traderHref(null))
    }
  }

  function closeMarket() {
    setSelectedMarketId(null)
    if (readMarketLocation() !== null) {
      window.history.pushState(null, "", marketHref(null))
    }
  }

  function handleView(next: AppView) {
    if (next !== "leaderboard") {
      closeTraderUrl()
    }
    // The Discover link always lands on the table, not an open market.
    if (next === "discover" && selectedMarketId !== null) {
      closeMarket()
    }
    setView(next)
    window.scrollTo({ top: 0 })
  }

  // Search, the feed, the table and dashboards open a market's Event
  // page. Each opening is a history entry, so Back returns to the list.
  // From a trader dashboard, the dashboard's URL stays the previous
  // entry, so Back returns to it.
  function openMarket(marketId: string) {
    setSelectedTrader(null)
    setSelectedMarketId(marketId)
    setView("discover")
    if (readMarketLocation() !== marketId) {
      window.history.pushState(null, "", marketHref(marketId))
    }
    window.scrollTo({ top: 0 })
  }

  // Trader dashboard navigation (26.3). Opening or leaving a dashboard
  // adds a history entry (pushState), so Back returns to where you were;
  // changing its window only rewrites the current entry (replaceState).
  function handleOpenTrader(address: string) {
    setSelectedTrader(address)
    setTraderWindow(leaderboardWindow)
    window.history.pushState(null, "", traderHref({ address, window: leaderboardWindow }))
  }

  // Your own account (27.2) is a trader dashboard like any other: the
  // backend serves it by address, so no new endpoint is needed.
  function handleOpenMyDashboard(address: string) {
    setSelectedMarketId(null)
    setView("leaderboard")
    handleOpenTrader(address)
  }

  function handleTraderWindowChange(next: LeaderboardWindow) {
    setTraderWindow(next)
    if (selectedTrader !== null) {
      window.history.replaceState(null, "", traderHref({ address: selectedTrader, window: next }))
    }
  }

  function handleCloseTrader() {
    setSelectedTrader(null)
    window.history.pushState(null, "", traderHref(null))
  }

  // The CROSS brand returns to Discover as it first opens: every
  // market, busiest first, no filters, no market open.
  function handleHome() {
    setFilters(DEFAULT_DISCOVER_FILTERS)
    handleView("discover")
  }

  // Choosing a deployer reuses the 17.4 deployer filter on Discover.
  function handleSelectDeployer(deployer: string) {
    setFilters({ ...DEFAULT_DISCOVER_FILTERS, deployer })
    handleView("discover")
  }

  function updateFilters(patch: Partial<DiscoverFilters>) {
    setFilters((current) => ({ ...current, ...patch }))
  }

  let page
  if (view === "portfolio") {
    page = (
      <div className="page">
        <div className="legacy-surface">
          <AccountPage network={TESTNET} master={wallet.address} onOpenSettings={() => handleView("settings")} />
        </div>
      </div>
    )
  } else if (view === "settings") {
    page = (
      <div className="page page--narrow">
        <div className="legacy-surface">
          <SettingsPage network={TESTNET} wallet={wallet} />
        </div>
      </div>
    )
  } else if (view === "deployers") {
    page = (
      <div className="page page--narrow">
        <div className="page-head">
          <div>
            <h1 className="page-title">Deployers</h1>
            <p className="page-subtitle">Who lists HIP-4 markets. Choose one to see its markets in Discover.</p>
          </div>
        </div>
        <div className="legacy-surface">
          <DeployerDirectory activeVenue={filters.deployer} onSelectVenue={handleSelectDeployer} />
        </div>
      </div>
    )
  } else if (view === "leaderboard") {
    page = (
      <div className="page">
        <div className="legacy-surface legacy-surface--bare">
          <div className="terminal-layout">
            <aside className="market-sidebar">
              <LeaderboardPanel timeWindow={leaderboardWindow} onWindowChange={setLeaderboardWindow} />
            </aside>
            <section className="market-workspace">
              {selectedTrader !== null ? (
                <TraderDashboard
                  address={selectedTrader}
                  timeWindow={traderWindow}
                  onWindowChange={handleTraderWindowChange}
                  onClose={handleCloseTrader}
                  onOpenMarket={openMarket}
                />
              ) : (
                <LeaderboardTable timeWindow={leaderboardWindow} onSelectTrader={handleOpenTrader} />
              )}
            </section>
          </div>
        </div>
      </div>
    )
  } else if (selectedMarketId !== null && selectedMarket !== null) {
    page = (
      <EventPage
        key={selectedMarket.id}
        market={selectedMarket}
        detail={detail}
        detailError={detailError}
        network={TESTNET}
        watched={watchlist.has(selectedMarket.id)}
        onToggleWatch={() => watchlist.toggle(selectedMarket.id)}
        onBack={closeMarket}
        onSelectMarket={openMarket}
        onOpenPortfolio={() => handleView("portfolio")}
      />
    )
  } else if (selectedMarketId !== null) {
    // An Event page link whose market is still loading, or unknown.
    page = (
      <div className="page">
        <div className="card card--padded empty-state">
          <h2>{detailError !== null ? "Market unavailable" : "Loading market…"}</h2>
          <p className="muted">{detailError ?? `Fetching market ${selectedMarketId}.`}</p>
          <button type="button" className="button button--secondary" onClick={closeMarket}>
            Back to Discover
          </button>
        </div>
      </div>
    )
  } else {
    page = (
      <DiscoverPage
        markets={markets}
        loading={marketsQuery.isPending}
        error={listError}
        updatedAt={marketsQuery.dataUpdatedAt}
        now={now}
        elsewhereByMarket={elsewhereByMarket}
        elsewhereError={elsewhereError}
        watchedIds={watchlist.ids}
        filters={filters}
        onFiltersChange={updateFilters}
        onRemoveUnlisted={watchlist.remove}
        onOpenMarket={openMarket}
      />
    )
  }

  return (
    <div className="shell">
      <AppHeader
        view={view}
        markets={markets}
        network={TESTNET}
        wallet={wallet}
        onView={handleView}
        onHome={handleHome}
        onSearchSelect={openMarket}
        onOpenDashboard={handleOpenMyDashboard}
      />
      <div className="shell-feed">
        <FeedTicker onSelectMarket={openMarket} />
      </div>
      <main className="shell-main">{page}</main>
    </div>
  )
}

export default App