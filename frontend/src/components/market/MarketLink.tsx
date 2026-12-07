import type { ComponentProps, MouseEvent } from 'react'
import { marketHref } from '../../features/markets/url'
import { isModifiedClick } from '../shell/location'

type MarketLinkProps = Omit<ComponentProps<'a'>, 'href' | 'onClick'> & {
  marketId: string
  onOpenMarket: (marketId: string) => void
}

// A link to a market's Event page. A plain click opens it in the app as
// before; Cmd/Ctrl-click, middle-click and "Copy link" work like any
// link, so a trader can open several markets in tabs and keep Discover.
export default function MarketLink({ marketId, onOpenMarket, children, ...props }: MarketLinkProps) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (isModifiedClick(event)) return
    event.preventDefault()
    onOpenMarket(marketId)
  }
  return (
    <a href={marketHref(marketId)} onClick={handleClick} {...props}>
      {children}
    </a>
  )
}
