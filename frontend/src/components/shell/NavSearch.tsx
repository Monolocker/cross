import { Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Kbd } from '@/components/ui/kbd'
import { searchMarkets } from '../../features/markets/discovery'
import type { OutcomeMarket } from '../../types/market'
import { formatVolume } from '../../utils/format'
import { isEditableTarget, isSearchShortcut } from './keyboard'

interface NavSearchProps {
  markets: OutcomeMarket[]
  onSelect: (marketId: string) => void
}

const MAX_RESULTS = 8

// The header's market search. Typing lists the best matches (busiest
// first); choosing one opens its Event page. It does not filter the
// Discover table. An empty, focused box lists the trending markets (24h
// volume). Keyboard: "/" focuses it from anywhere, arrow keys move
// through the results, Enter opens the highlighted one, Esc closes the
// list (a second Esc leaves the box).
function NavSearch({ markets, onSelect }: NavSearchProps) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const trending = query.trim() === ''
  const results = useMemo(() => {
    // Trending: only markets that traded in the last 24h.
    const pool = trending ? markets.filter((market) => (market.volume24h ?? 0) > 0) : searchMarkets(markets, query)
    return [...pool].sort((a, b) => (b.volume24h ?? -1) - (a.volume24h ?? -1)).slice(0, MAX_RESULTS)
  }, [markets, query, trending])
  const total = trending ? 0 : searchMarkets(markets, query).length

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || !isSearchShortcut(event) || isEditableTarget(event.target)) {
        return
      }
      event.preventDefault()
      inputRef.current?.focus()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  function choose(marketId: string) {
    onSelect(marketId)
    setQuery('')
    setOpen(false)
    inputRef.current?.blur()
  }

  const showList = open && (results.length > 0 || !trending)

  return (
    <Command shouldFilter={false} loop label="Search markets" className="relative w-full">
      <div className="flex h-8 items-center gap-2 rounded-control border border-line-strong bg-bg-sunk px-2 transition-colors duration-100 focus-within:border-primary focus-within:outline-1 focus-within:outline-solid focus-within:outline-offset-0 focus-within:outline-primary">
        <Search className="size-4 shrink-0 text-fg-4" aria-hidden="true" />
        <CommandInput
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
        />
        {query === '' && <Kbd aria-hidden="true">/</Kbd>}
      </div>
      {showList && (
        // preventDefault keeps focus in the box, so a click on a result
        // lands before the box's blur closes the list.
        <div
          className="absolute top-full left-0 z-50 mt-1 w-[min(520px,calc(100vw-2rem))] overflow-hidden rounded-panel border border-line-strong bg-raised shadow-lg"
          onMouseDown={(event) => event.preventDefault()}
        >
          <CommandList>
            <CommandEmpty>No market matches “{query.trim()}”.</CommandEmpty>
            {results.length > 0 && (
              <CommandGroup heading={trending ? 'Trending · 24h volume' : undefined}>
                {results.map((market) => (
                  <CommandItem
                    key={market.id}
                    value={market.id}
                    onSelect={() => choose(market.id)}
                    className="flex-col items-start gap-0.5"
                  >
                    <span className="w-full truncate">{market.question}</span>
                    <span className="text-sm text-fg-3">
                      {market.parent !== null && `${market.parent.outcomeLabel} · `}
                      <span className="font-mono tabular-nums">#{market.id}</span> · 24h{' '}
                      <span className="font-mono tabular-nums">{formatVolume(market.volume24h)}</span>
                    </span>
                  </CommandItem>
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
