import { ChartNoAxesColumn, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Kbd } from '@/components/ui/kbd'
import { searchMarkets } from '../../features/markets/discovery'
import type { OutcomeMarket } from '../../types/market'
import { formatVolume } from '../../utils/format'
import { AssetLogo, SportIcon } from '../discover/SubFilterIcons'
import { sportKey } from '../discover/subfilters'
import { searchIdentity, searchName } from './searchIdentity'
import { isEditableTarget, isSearchShortcut } from './keyboard'

interface NavSearchProps {
  revealSearch: () => void
  markets: OutcomeMarket[]
  onSelect: (marketId: string) => void
}

const MAX_RESULTS = 8

function SearchResult({ market, choose }: { market: OutcomeMarket; choose: (id: string) => void }) {
  const { title, context } = searchIdentity(market)
  const volume = formatVolume(market.volume24h)
  return (
    <CommandItem
      value={market.id}
      onSelect={() => choose(market.id)}
      aria-label={`${searchName(market)}, #${market.id}, 24h volume ${volume}`}
      className="gap-3 px-3 py-2"
    >
      <span
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-bg-sunk text-primary-text"
        aria-hidden="true"
      >
        {market.underlying ? (
          <AssetLogo coin={market.underlying} className="size-5" />
        ) : market.category === 'sports' ? (
          <SportIcon sport={sportKey(market.sport)} className="size-5" />
        ) : (
          <ChartNoAxesColumn className="size-4 text-fg-3" />
        )}
      </span>
      <span className="min-w-0 flex-1 wrap-anywhere">
        <span className="block font-medium text-fg">{title}</span>
        <span className="block text-sm text-fg-3">
          {context && <>{context} · </>}
          <span className="font-mono tabular-nums">#{market.id}</span>
        </span>
      </span>
      <span className="shrink-0 text-right font-mono tabular-nums">{volume}</span>
    </CommandItem>
  )
}

// The header's market search. Typing lists the best matches (busiest
// first); choosing one opens its Event page. It does not filter the
// Discover table. An empty, focused box lists the trending markets (24h
// volume). Keyboard: "/" focuses it from anywhere, arrow keys move
// through the results, Enter opens the highlighted one, Esc closes the
// list (a second Esc leaves the box).
function NavSearch({ markets, onSelect, revealSearch }: NavSearchProps) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const trending = query.trim() === ''
  const { results, total } = useMemo(() => {
    // Trending: only markets that traded in the last 24h.
    const pool = trending ? markets.filter((market) => (market.volume24h ?? 0) > 0) : searchMarkets(markets, query)
    const results = [...pool].sort((a, b) => (b.volume24h ?? -1) - (a.volume24h ?? -1)).slice(0, MAX_RESULTS)
    return { results, total: trending ? 0 : pool.length }
  }, [markets, query, trending])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || !isSearchShortcut(event) || isEditableTarget(event.target)) {
        return
      }
      event.preventDefault()
      if (inputRef.current?.closest('[inert], [aria-hidden="true"]')) return
      if (inputRef.current?.getClientRects().length) inputRef.current.focus()
      else revealSearch()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [revealSearch])

  function choose(marketId: string) {
    onSelect(marketId)
    setQuery('')
    setOpen(false)
    inputRef.current?.blur()
  }

  const showList = open && (results.length > 0 || !trending)

  return (
    <Command shouldFilter={false} loop label="Search markets" className="relative w-full">
      <div className="flex h-8 items-center gap-2 rounded-control border border-line-strong bg-surface px-3 transition-colors duration-100 focus-within:border-primary focus-within:outline-1 focus-within:outline-solid focus-within:outline-offset-0 focus-within:outline-primary">
        <Search className="size-4 shrink-0 text-fg-3" aria-hidden="true" />
        <CommandInput
          asChild
          ref={inputRef}
          value={query}
          placeholder="Search markets"
          aria-label="Search markets"
          autoComplete="off"
          spellCheck={false}
          onValueChange={(value) => {
            setQuery(value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              if (open) {
                setOpen(false)
              } else {
                event.currentTarget.blur()
              }
            } else if (event.key === 'ArrowDown' && !open) {
              setOpen(true)
            }
          }}
          // The search box's own outline is its border (focus-within above).
          className="focus-visible:outline-none"
        >
          {/* cmdk supplies these attributes for a permanently open list.
              Override them on the slotted input while the popup is absent. */}
          <input
            aria-expanded={showList}
            {...(!showList && { 'aria-controls': undefined })}
            {...(!showList || results.length === 0 ? { 'aria-activedescendant': undefined } : {})}
          />
        </CommandInput>
        {query === '' && <Kbd aria-hidden="true">/</Kbd>}
      </div>
      {showList && (
        // preventDefault keeps focus in the box, so a click on a result
        // lands before the box's blur closes the list.
        <div
          className="absolute top-full left-0 z-50 mt-1 flex max-h-[min(32rem,60dvh)] w-full flex-col overflow-hidden rounded-panel border border-line-strong bg-raised shadow-lg sm:w-[min(34rem,calc(100vw-12rem))] lg:right-0 lg:left-auto"
          onMouseDown={(event) => event.preventDefault()}
        >
          <CommandList className="min-h-0 max-h-none">
            <CommandEmpty className="wrap-anywhere">
              No market matches “{query.trim()}”. Try a ticker or team name, or clear the search to see trending markets.
            </CommandEmpty>
            {results.length > 0 && (
              <CommandGroup
                heading={
                  <span className="flex justify-between px-1 pb-1">
                    <span>{trending ? 'Trending' : 'Markets'}</span>
                    <span>24h volume</span>
                  </span>
                }
              >
                {results.map((market) => (
                  <SearchResult key={market.id} market={market} choose={choose} />
                ))}
              </CommandGroup>
            )}
          </CommandList>
          {total > results.length && (
            <p className="border-t border-line px-3 py-2 text-sm text-fg-3">
              Showing the {results.length} busiest of {total} matches. Keep typing to narrow.
            </p>
          )}
        </div>
      )}
    </Command>
  )
}

export default NavSearch
