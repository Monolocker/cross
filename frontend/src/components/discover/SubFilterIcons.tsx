import { useState, type SVGProps } from 'react'
import { Gamepad2, Trophy } from 'lucide-react'
import { cn } from '@/lib/utils'
import { assetLabel, coinIconUrl } from './subfilters'

// Icons for Discover's sub-filters (M2d). Always beside their text label,
// so they are decorative: hidden from screen readers, never the only cue.

type IconProps = SVGProps<SVGSVGElement>

function Stroke({ children, className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('size-4 shrink-0', className)}
      {...props}
    >
      {children}
    </svg>
  )
}

// An American football: a pointed oval with its laces.
function FootballIcon(props: IconProps) {
  return (
    <Stroke {...props}>
      <ellipse cx="12" cy="12" rx="9.5" ry="5.5" transform="rotate(-45 12 12)" />
      <path d="M9.2 14.8 14.8 9.2" />
      <path d="M10.3 12.3 11.7 13.7M11.3 11.3 12.7 12.7M12.3 10.3 13.7 11.7" />
    </Stroke>
  )
}

// A soccer ball: a centre pentagon with seams running out to the edge.
function SoccerIcon(props: IconProps) {
  return (
    <Stroke {...props}>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 8.6 15.2 10.9 14 14.7H10L8.8 10.9Z" />
      <path d="M12 8.6V2.5M15.2 10.9 21 9M14 14.7 17.6 19.7M10 14.7 6.4 19.7M8.8 10.9 3 9" />
    </Stroke>
  )
}

// A basketball: the two straight seams and the two curved ones.
function BasketballIcon(props: IconProps) {
  return (
    <Stroke {...props}>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 2.5v19M2.5 12h19" />
      <path d="M5.3 5.3c3.4 3.6 3.4 9.8 0 13.4M18.7 5.3c-3.4 3.6-3.4 9.8 0 13.4" />
    </Stroke>
  )
}

// The ball (or controller) for a sport key from subfilters.ts; a trophy
// for any sport without its own.
export function SportIcon({ sport, className }: { sport: string; className?: string }) {
  if (sport === 'football') return <FootballIcon className={className} />
  if (sport === 'soccer') return <SoccerIcon className={className} />
  if (sport === 'basketball') return <BasketballIcon className={className} />
  if (sport === 'esports') return <Gamepad2 className={cn('size-4 shrink-0', className)} strokeWidth={1.5} aria-hidden="true" />
  return <Trophy className={cn('size-4 shrink-0', className)} strokeWidth={1.5} aria-hidden="true" />
}

// An asset's logo: Hyperliquid's own coin icon, or a monogram tile when
// it fails to load (the icon URL is not in Hyperliquid's docs).
export function AssetLogo({ coin, className }: { coin: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex size-4 shrink-0 items-center justify-center rounded-control bg-raised-2 font-mono text-xs font-semibold text-fg-2',
          className,
        )}
      >
        {assetLabel(coin).charAt(0)}
      </span>
    )
  }
  return (
    <img
      src={coinIconUrl(coin)}
      alt=""
      width={16}
      height={16}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn('size-4 shrink-0 rounded-control object-contain', className)}
    />
  )
}
