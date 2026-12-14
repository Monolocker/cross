import { ChartNoAxesColumn, Landmark } from 'lucide-react'
import { useId, useState } from 'react'
import type { OutcomeMarket } from '../../types/market'
import { AssetLogo, SportIcon } from './SubFilterIcons'
import { assetLabel, coinIconUrl, sportKey } from './subfilters'

export function MarketMark({ market, large = false }: { market: OutcomeMarket; large?: boolean }) {
  const size = large ? 'size-16' : 'size-5'
  if (market.underlying) return <AssetLogo coin={market.underlying} className={size} />
  if (market.category === 'sports') return <SportIcon sport={sportKey(market.sport)} className={size} />
  if (large && market.category === 'economics') return <Landmark className={size} strokeWidth={1.5} aria-hidden="true" />
  return <ChartNoAxesColumn className={size} aria-hidden="true" />
}

// Map the artwork's light and dark areas to the same inks as the field.
// An alpha-only mask would turn opaque logos into featureless tiles.
function AssetArt({ coin }: { coin: string }) {
  const id = useId()
  const [failed, setFailed] = useState(false)
  return (
    <g transform="rotate(32)" stroke="none">
      <defs>
        <clipPath id={id + 'disc'}>
          <circle r="38" />
        </clipPath>
        <filter id={id + 'ink'} colorInterpolationFilters="sRGB">
          {/* Lift local contrast before tinting so gradients and transparent marks retain their detail. */}
          <feFlood floodColor="var(--color-primary)" result="base" />
          <feComposite in="SourceGraphic" in2="base" operator="over" />
          <feColorMatrix type="luminanceToAlpha" result="tone" />
          <feGaussianBlur stdDeviation="8" edgeMode="duplicate" result="blur" />
          <feComposite in="tone" in2="blur" operator="arithmetic" k2="1.8" k3="-0.8" />
          <feComponentTransfer result="light">
            <feFuncA type="gamma" amplitude="1" exponent="1.75" offset="0" />
          </feComponentTransfer>
          <feFlood floodColor="var(--color-primary-text)" />
          <feComposite in2="light" operator="in" result="highlights" />
          <feFlood floodColor="var(--color-primary-tint)" result="shadows" />
          <feComposite in="highlights" in2="shadows" operator="over" />
          <feComposite in2="SourceAlpha" operator="in" />
        </filter>
      </defs>
      {failed ? (
        <text textAnchor="middle" dy=".35em" fill="var(--color-primary-text)" className="font-mono text-xl font-semibold">
          {assetLabel(coin).charAt(0)}
        </text>
      ) : (
        <image
          href={coinIconUrl(coin)}
          x="-38"
          y="-38"
          width="76"
          height="76"
          clipPath={'url(#' + id + 'disc)'}
          filter={'url(#' + id + 'ink)'}
          onError={() => setFailed(true)}
        />
      )}
    </g>
  )
}

// Adapted from the M9 field study. Only use football artwork for a known sport.
export default function MarketArt({ market }: { market: OutcomeMarket }) {
  const id = useId()
  const football = sportKey(market.sport) === 'football'
  return (
    <svg
      className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[52%] text-primary lg:block"
      aria-hidden="true"
      viewBox="78 0 262 226"
      preserveAspectRatio="xMaxYMid meet"
    >
      <defs>
        <pattern id={id + 'h'} width="4" height="4" patternTransform="rotate(32)" patternUnits="userSpaceOnUse">
          <path d="M0 0V4" stroke="currentColor" strokeWidth="1.3" />
        </pattern>
        <path id={id + 'b'} d="M-104 0Q-68 -59 0 -59T104 0Q68 59 0 59T-104 0Z" />
        <clipPath id={id + 'c'}>
          <use href={'#' + id + 'b'} />
        </clipPath>
      </defs>
      <g transform="rotate(27 183 102)" fill="currentColor" opacity=".29">
        {Array.from({ length: 10 }, (_, i) => (
          <g key={i} transform={'translate(' + (i * 59 - 85) + ' 0)'}>
            <rect width="1" y="-120" height="510" />
            <path d="M6 4V7h48V4M6 173v3h48v-3" stroke="currentColor" strokeDasharray="1 5" fill="none" />
            {football && (
              <text x="0" y="215" fontWeight="700" className="font-mono text-xl tabular-nums" textAnchor="middle">
                {(5 - Math.abs(4 - i)) * 10}
              </text>
            )}
          </g>
        ))}
      </g>
      <g transform="translate(214 103) rotate(-32)" stroke="currentColor" strokeWidth="1.6" fill="none">
        {football ? (
          <>
            <use href={'#' + id + 'b'} fill="var(--color-primary-tint)" />
            <g clipPath={'url(#' + id + 'c)'}>
              <path d="M-104 0Q-8 43 104 0V60H-104Z" fill={'url(#' + id + 'h)'} />
              {Array.from({ length: 15 }, (_, i) => (
                <path key={i} d={'M-104 0Q0 ' + (43 + i * 7) + ' 104 0'} opacity=".65" strokeWidth=".7" />
              ))}
              <path d="M-104 0Q0 -72 104 0M-104 0Q0 14 104 0" />
              <path d="M-73 -55Q-46 -10 -72 58M73 -55Q47 -10 72 58" strokeWidth="11" opacity=".8" />
              <path d="M-104 0Q0 -114 104 0M-104 0Q0 -110 104 0" opacity=".6" />
              {Array.from({ length: 9 }, (_, i) => (
                <path
                  key={i}
                  d="M0 -7q3 7 0 14"
                  strokeWidth="4"
                  stroke="var(--color-primary-text)"
                  transform={'translate(' + (i * 8 - 32) + ' ' + (-36 + (i - 4) ** 2 * 0.23) + ') rotate(' + (i - 4) * 3 + ')'}
                />
              ))}
            </g>
          </>
        ) : (
          <>
            {[54, 60, 67, 74, 89].map((r) => (
              <circle key={r} r={r} strokeDasharray={r === 89 ? '1 6' : ''} />
            ))}
            <circle r="54" fill={'url(#' + id + 'h)'} />
            <circle
              r="39"
              fill={market.underlying ? 'color-mix(in srgb, var(--color-primary) 50%, var(--color-primary-line))' : 'var(--color-primary-tint)'}
            />
            {market.underlying ? (
              <AssetArt key={market.underlying} coin={market.underlying} />
            ) : (
              <foreignObject x="-32" y="-32" width="64" height="64" transform="rotate(32)" className="text-primary-text">
                <MarketMark market={market} large />
              </foreignObject>
            )}
          </>
        )}
      </g>
    </svg>
  )
}
