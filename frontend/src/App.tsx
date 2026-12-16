import type { EventReference } from "./components/ticket/eventReference"
import { useEffect, useMemo, useState } from "react"
import { useAllElsewhere } from "./api/allElsewhere"
import { useMarketDetail, useMarkets } from "./api/queries"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Panel } from "@/components/ui/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { TooltipProvider } from "@/components/ui/tooltip"
import AccountPage from "./components/AccountPage"
import WalletButton from "./components/shell/WalletButton"
import DeployerDirectory from "./components/DeployerDirectory"
import DiscoverPage from "./components/discover/DiscoverPage"
import EventPage from "./components/event/EventPage"
import { focusTicket, TICKET_ID } from "./components/ticket/focusTicket"
import { questionOutcomes } from "./components/event/outcomes"
import { withoutFallbacks } from "./components/market/fallback"
import LeaderboardPage from "./components/LeaderboardPage"
import SettingsPage from "./components/SettingsPage"
import AppHeader from "./components/shell/AppHeader"
import { shortAddress } from "./utils/format"
import FeedTicker from "./components/shell/FeedTicker"
import {
  discoverHref,
  readDiscoverFilters,
  readTraderTab,
  readView,
  viewHref,
  withTraderTab,
  type AppView,
} from "./components/shell/location"
import TraderDashboard from "./components/TraderDashboard"
import { groupByMarket } from "./features/markets/crossVenue"
import type { DiscoverFilters } from "./components/discover/sort"
import { DEFAULT_DISCOVER_FILTERS } from "./features/markets/discoverView"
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

// The app shell: one header row (brand, primary and secondary pages,
// search, network, wallet), the feed strip, then the page. Discover
// shows the market table, or a market's Event page when one is open
// (?market=). Every page has a URL (see shell/location.ts), so refresh,
// Back and shared links land on the same page.
function App() {
  const [selectedMarketId, setSelectedMarketId] = useState<string | null>(() => readMarketLocation())
  // Discover's filters live in its URL too (?tab=…&category=…, M2).
  const [filters, setFilters] = useState<DiscoverFilters>(() => readDiscoverFilters(window.location.search))
  // ?trader= opens the Leaderboard, ?market= Discover, ?view= its page.
  const [view, setView] = useState<AppView>(() => readView(window.location.search))
  // Leaderboard kept here, not inside the view, b/c sidebar and workspace
  // table both need it
  const [leaderboardWindow, setLeaderboardWindow] = useState<LeaderboardWindow>("7d")
  // The trader dashboard (26.3): which trader is open, and its window.
  // Both mirror the URL (?trader=0x…&window=30d), read once at start.
  const [selectedTrader, setSelectedTrader] = useState<string | null>(() => readTraderLocation()?.address ?? null)
  const [traderWindow, setTraderWindow] = useState<LeaderboardWindow>(() => readTraderLocation()?.window ?? "30d")

  // Navigation context only. A Testnet order is always built independently.
  const [handoff, setHandoff] = useState<{ reference: EventReference; account: string | null; chainId: number | null } | null>(
    null,
  )

  // Back / Forward change the URL without reloading; popstate is how the
  // app hears about it, and the URL is then the source of truth.
  useEffect(() => {
    function handlePopState() {
      const trader = readTraderLocation()
      setHandoff((previous) => {
        if (!previous || trader) return null
        const destination = readView(window.location.search)
        return destination === "portfolio" || previous.reference.marketId === readMarketLocation() ? previous : null
      })
      setSelectedTrader(trader?.address ?? null)
      if (trader !== null) {
        setTraderWindow(trader.window)
        setView("leaderboard")
        return
      }
      const market = readMarketLocation()
      const next = readView(window.location.search)
      setSelectedMarketId(market)
      setView(next)
      // Back to Discover's table brings back the filters it had.
      if (next === "discover" && market === null) {
        setFilters(readDiscoverFilters(window.location.search))
      }
    }
    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [])

  const now = useNow(CLOCK_TICK_MS)
  const wallet = useWallet()
  if (handoff && (handoff.account !== wallet.address || handoff.chainId !== wallet.chainId)) {
    // The first connection completes a disconnected handoff. A change
    // of connected account or disconnect must discard it.
    setHandoff(handoff.account === null ? { ...handoff, account: wallet.address, chainId: wallet.chainId } : null)
  }
  const watchlist = useWatchlist()
  const marketsQuery = useMarkets()
  const detailQuery = useMarketDetail(selectedMarketId)
  const elsewhereQuery = useAllElsewhere()

  const markets = useMemo(() => marketsQuery.data ?? [], [marketsQuery.data])
  // What the UI lists: every market but questions' fallback outcomes
  // (owner's call). `markets` still resolves a direct link to one.
  const listed = useMemo(() => withoutFallbacks(markets), [markets])
  const elsewhereByMarket = useMemo(() => groupByMarket(elsewhereQuery.data ?? []), [elsewhereQuery.data])

  // Errors only matter when there is no data to show. A failed
  // background refetch keeps the last good data on screen.
  const listError = marketsQuery.data === undefined && marketsQuery.error !== null ? marketsQuery.error.message : null
  const elsewhereError = elsewhereQuery.data === undefined && elsewhereQuery.error !== null ? elsewhereQuery.error.message : null

  const detail = detailQuery.data ?? null
  const detailError = detail === null && detailQuery.error !== null ? detailQuery.error.message : null

  // A market can settle and drop out of the refreshed list while it is
  // open. The detail response is an OutcomeMarket too, so it keeps the
  // page populated.
  const selectedMarket = markets.find((market) => market.id === selectedMarketId) ?? detail

  // Wait for a deep link to resolve. Polls, filters and chart changes
  // should not repeatedly announce the same destination.
  const destination = selectedTrader && view === "leaderboard"
    ? `Trader ${shortAddress(selectedTrader)}`
    : selectedMarketId && view === "discover"
      ? selectedMarket?.question ?? (detailError ? "Market unavailable" : "")
      : view[0].toUpperCase() + view.slice(1)
  useEffect(() => {
    document.title = destination ? `${destination} · Cross` : "Cross"
  }, [destination])

  // Leaving the leaderboard closes an open trader dashboard. Its history
  // entry becomes the Leaderboard table, so Back returns there.
  function closeTraderUrl() {
    if (selectedTrader !== null) {
      setSelectedTrader(null)
      window.history.replaceState(null, "", viewHref("leaderboard", window.location.pathname))
    }
  }

  // Back to Discover's table, with its filters.
  function closeMarket() {
    setHandoff(null)
    setSelectedMarketId(null)
    if (readMarketLocation() !== null) {
      window.history.pushState(null, "", discoverHref(filters, window.location.pathname))
    }
  }

  // Each page change is a history entry, so Back returns to the page
  // before. The Leaderboard link keeps an open trader dashboard (and its
  // URL) as it is.
  // Discover lands on its table (never an open market) with the given
  // filters, by default the ones it had.
  function handleView(next: AppView, nextFilters: DiscoverFilters = filters) {
    setHandoff(null)
    if (next !== "leaderboard") {
      closeTraderUrl()
    }
    if (next === "discover") {
      setSelectedMarketId(null)
    }
    setView(next)
    if (!(next === "leaderboard" && selectedTrader !== null)) {
      const pathname = window.location.pathname
      const href = next === "discover" ? discoverHref(nextFilters, pathname) : viewHref(next, pathname)
      if (href !== window.location.pathname + window.location.search) {
        window.history.pushState(null, "", href)
      }
    }
    window.scrollTo({ top: 0 })
  }

  // Search, the feed, the table and dashboards open a market's Event
  // page. Each opening is a history entry, so Back returns to the list.
  // From a trader dashboard, the dashboard's URL stays the previous
  // entry, so Back returns to it.
  function openMarket(marketId: string) {
    setHandoff(null)
    setSelectedTrader(null)
    setSelectedMarketId(marketId)
    setView("discover")
    if (readMarketLocation() !== marketId) {
      window.history.pushState(null, "", marketHref(marketId))
    }
    window.scrollTo({ top: 0 })
  }

  // Another outcome of the same question becomes the Event page's (M3b
  // decision 1): a selection, not a navigation, so the URL is replaced
  // (a copied link opens it, Back still leaves the page) and the page
  // does not scroll.
  function pickOutcome(marketId: string) {
    setHandoff(null)
    setSelectedMarketId(marketId)
    window.history.replaceState(null, "", marketHref(marketId))
  }

  // Trader dashboard navigation (26.3). Opening or leaving a dashboard
  // adds a history entry (pushState), so Back returns to where you were;
  // changing its window only rewrites the current entry (replaceState).
  function handleOpenTrader(address: string) {
    setHandoff(null)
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
      // The activity tab (M7) stays as the window changes.
      const tab = readTraderTab(window.location.search)
      window.history.replaceState(null, "", withTraderTab(traderHref({ address: selectedTrader, window: next }), tab))
    }
  }

  function handleCloseTrader() {
    setSelectedTrader(null)
    window.history.pushState(null, "", viewHref("leaderboard", window.location.pathname))
  }

  // The CROSS brand returns to Discover as it first opens: every
  // market, busiest first, no filters, no market open.
  function handleHome() {
    setFilters(DEFAULT_DISCOVER_FILTERS)
    handleView("discover", DEFAULT_DISCOVER_FILTERS)
  }

  // Choosing a deployer reuses the 17.4 deployer filter on Discover.
  function handleSelectDeployer(deployer: string) {
    const next = { ...DEFAULT_DISCOVER_FILTERS, deployer }
    setFilters(next)
    handleView("discover", next)
  }

  // A filter change rewrites the current history entry rather than
  // adding one, so Back leaves Discover instead of undoing filters.
  function updateFilters(patch: Partial<DiscoverFilters>) {
    const next = { ...filters, ...patch }
    setFilters(next)
    window.history.replaceState(null, "", discoverHref(next, window.location.pathname))
  }

  let page
  // The Event page has a ticket to skip to (M4, E-F28).
  let hasTicket = false
  if (view === "portfolio") {
    page = (
      <AccountPage
        reference={handoff?.reference}
        onReturn={() => window.history.back()}
        onDismiss={() => setHandoff(null)}
        network={TESTNET}
        master={wallet.address}
        onOpenSettings={() => handleView("settings")}
        connect={<WalletButton wallet={wallet} onOpenDashboard={handleOpenMyDashboard} />}
      />
    )
  } else if (view === "settings") {
    page = <SettingsPage network={TESTNET} wallet={wallet} />
  } else if (view === "deployers") {
    page = <DeployerDirectory activeVenue={filters.deployer} onSelectVenue={handleSelectDeployer} />
  } else if (view === "leaderboard") {
    page =
      selectedTrader !== null ? (
        <TraderDashboard
          address={selectedTrader}
          timeWindow={traderWindow}
          onWindowChange={handleTraderWindowChange}
          onClose={handleCloseTrader}
          onOpenMarket={openMarket}
        />
      ) : (
        <LeaderboardPage timeWindow={leaderboardWindow} onWindowChange={setLeaderboardWindow} onSelectTrader={handleOpenTrader} />
      )
  } else if (selectedMarketId !== null && selectedMarket !== null) {
    hasTicket = (detail?.status ?? selectedMarket.status) !== "settled"
    page = (
      <EventPage
        // One page per question (M3b): picking another outcome keeps the
        // page, its chart toggles and the scroll position.
        key={selectedMarket.parent !== null ? `q:${selectedMarket.parent.id}` : selectedMarket.id}
        market={selectedMarket}
        detail={detail}
        detailError={detailError}
        network={TESTNET}
        master={wallet.address}
        watched={watchlist.has(selectedMarket.id)}
        onToggleWatch={() => watchlist.toggle(selectedMarket.id)}
        onBack={closeMarket}
        backHref={discoverHref(filters, window.location.pathname)}
        onOpenDiscover={(next) => {
          setFilters(next)
          handleView("discover", next)
        }}
        onSelectMarket={openMarket}
        outcomes={questionOutcomes(markets, selectedMarket)}
        onPickOutcome={pickOutcome}
        marketUpdatedAt={marketsQuery.dataUpdatedAt || detailQuery.dataUpdatedAt}
        refreshFailed={marketsQuery.isRefetchError || detailQuery.isRefetchError}
        initial={handoff?.reference.marketId === selectedMarket.id ? handoff.reference : undefined}
        onOpenSettings={() => handleView("settings")}
        onOpenPortfolio={(reference) => {
          handleView("portfolio")
          setHandoff({ reference, account: wallet.address, chainId: wallet.chainId })
        }}
      />
    )
  } else if (selectedMarketId !== null) {
    // An Event page link whose market is still loading, or unknown.
    page = (
      <div className="mx-auto max-w-page px-6 pt-6">
        {detailError !== null ? (
          <Panel>
            <EmptyState
              title="Market unavailable"
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button onClick={() => void detailQuery.refetch()} disabled={detailQuery.isFetching}>
                    {detailQuery.isFetching ? "Retrying…" : "Retry"}
                  </Button>
                  <Button variant="secondary" onClick={closeMarket}>
                    Back to Discover
                  </Button>
                </div>
              }
            >
              <p>We couldn’t load this market. Check the link or try again.</p>
            </EmptyState>
          </Panel>
        ) : (
          // Shaped like the Event page: header, then the main column and
          // the ticket rail.
          <div role="status" className="flex flex-col gap-4">
            <span className="sr-only">Loading market {selectedMarketId}…</span>
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_314px] xl:grid-cols-[minmax(0,1fr)_360px]">
              <Skeleton className="h-80" />
              <Skeleton className="h-80" />
            </div>
          </div>
        )}
      </div>
    )
  } else {
    page = (
      <DiscoverPage
        markets={listed}
        loading={marketsQuery.isPending}
        error={listError}
        updatedAt={marketsQuery.dataUpdatedAt}
        now={now}
        elsewhereByMarket={elsewhereByMarket}
        elsewhereError={elsewhereError}
        linksPending={elsewhereQuery.isPending}
        linksUpdatedAt={elsewhereQuery.dataUpdatedAt}
        linksRefreshFailed={elsewhereQuery.isRefetchError}
        listRefreshFailed={marketsQuery.isRefetchError}
        onRetryLinks={() => void elsewhereQuery.refetch()}
        watchedIds={watchlist.ids}
        filters={filters}
        onFiltersChange={updateFilters}
        onRetry={() => void marketsQuery.refetch()}
        onRemoveUnlisted={watchlist.remove}
        onToggleWatch={watchlist.toggle}
        onOpenMarket={openMarket}
      />
    )
  }

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-bg text-fg">
        {/* First focus stop: skips the header and the feed strip. */}
        <a
          href="#main"
          onClick={(event) => {
            // Focus the page without adding #main to the URL.
            event.preventDefault()
            document.getElementById("main")?.focus()
          }}
          className="sr-only rounded-control border border-primary bg-raised text-sm font-medium text-fg outline-2 outline-offset-2 outline-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        {hasTicket && (
          <a
            href={`#${TICKET_ID}`}
            onClick={focusTicket}
            className="sr-only rounded-control border border-primary bg-raised text-sm font-medium text-fg outline-2 outline-offset-2 outline-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2"
          >
            Skip to ticket
          </a>
        )}
        <AppHeader
          view={view}
          markets={listed}
          network={TESTNET}
          wallet={wallet}
          onView={handleView}
          onHome={handleHome}
          onSearchSelect={openMarket}
          onOpenDashboard={handleOpenMyDashboard}
        />
        <FeedTicker onSelectMarket={openMarket} />
        <span className="sr-only" aria-live="polite" aria-atomic="true">{destination}</span>
        <main id="main" tabIndex={-1} className="pb-14 outline-none">
          {page}
        </main>
      </div>
    </TooltipProvider>
  )
}

export default App
