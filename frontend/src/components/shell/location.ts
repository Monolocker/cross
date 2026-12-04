import { readMarketLocation } from '../../features/markets/url'
import { readTraderLocation } from '../../features/trader/url'

// Which page the URL asks for (Milestone 1, routing option A: no router
// library). Every page has a URL so refresh, Back and shared links work:
//
//   /                          Discover
//   /?market=<id>              Discover, with that market's Event page open
//   /?view=portfolio           Portfolio (likewise leaderboard, deployers, settings)
//   /?trader=0x…&window=7d     Leaderboard, with that trader's dashboard open
//
// ?market= and ?trader= keep their own helpers in features/; this module
// only adds ?view= for the pages that had no URL before.

export type AppView = 'discover' | 'portfolio' | 'leaderboard' | 'deployers' | 'settings'

const VIEWS: readonly AppView[] = ['discover', 'portfolio', 'leaderboard', 'deployers', 'settings']

function isView(value: string | null): value is AppView {
  return value !== null && (VIEWS as readonly string[]).includes(value)
}

// The page for a query string. A trader link opens the Leaderboard and a
// market link opens Discover, whatever ?view= says; junk means Discover.
export function readView(search: string): AppView {
  if (readTraderLocation(search) !== null) {
    return 'leaderboard'
  }
  if (readMarketLocation(search) !== null) {
    return 'discover'
  }
  const view = new URLSearchParams(search).get('view')
  return isView(view) ? view : 'discover'
}

// The URL for a page with nothing open in it: Discover is the bare path.
export function viewHref(view: AppView, pathname: string): string {
  if (view === 'discover') {
    return pathname
  }
  return `${pathname}?${new URLSearchParams({ view }).toString()}`
}

// True for a click the browser should handle itself (new tab, new
// window, download), so a link with an href only navigates in-app on a
// plain left click.
export function isModifiedClick(event: {
  button: number
  metaKey: boolean
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
}): boolean {
  return event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
}
