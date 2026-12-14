import { useId } from 'react'
import { Bitcoin, Droplet, Gem } from 'lucide-react'
import { line, venues, type Market, type Venue } from './model'

export function Mark() {
  return (
    <svg width="30" height="27" viewBox="0 0 32 28" aria-hidden="true">
      <path fill="var(--blue)" d="M0 3h7l8 9-4 4zM16 17l4-4 11 12h-8z" />
      <path fill="currentColor" d="M0 25 19 3h10L10 25z" />
    </svg>
  )
}

export function VenueLabel({ name }: { name: Venue['venue'] }) {
  return (
    <span className={'venue ' + name}>
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
        {name === 'hyperliquid' ? (
          <path d="M1 12C1 6 4 3 7 3c4 0 4 5 7 5s3-3 6-3c4 0 4 14 0 14-3 0-3-3-6-3s-3 5-7 5c-3 0-6-3-6-9" />
        ) : name === 'polymarket' ? (
          <path d="M3 7 21 2v20L3 17zm2 0 14 4V5zm0 2v6l10-3zm0 8 14 3v-7z" fillRule="evenodd" />
        ) : (
          <path d="M3 3h5v9l8-9h6l-9 10 9 8h-7l-7-7v7H3z" />
        )}
      </svg>
      {venues[name]}
    </span>
  )
}

export function Trace({ values, step = false }: { values: number[]; step?: boolean }) {
  return values.length < 2 ? (
    <span className="dim">—</span>
  ) : (
    <svg className="trace" viewBox="0 0 120 34" preserveAspectRatio="none" aria-hidden="true">
      <path
        d={line(values, 120, 34, step)}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
      />
    </svg>
  )
}

const teams: Record<string, string> = {
  '1488': 'BUF',
  '1491': 'KC',
  '1492': 'DAL',
  '1490': 'SEA',
  '1489': 'BAL',
  '1487': 'LA',
}
export function SymbolMark({ m }: { m: Market }) {
  return (
    <span className={'symbol s' + m.id} aria-hidden="true">
      {teams[m.id] ?? (m.id === '53902' ? <Bitcoin /> : m.id === '58157' ? <Gem /> : <Droplet />)}
    </span>
  )
}

// Engraved field lines and laced football, drawn entirely from the existing palette.
export function Field({ kind = 'sports' }: { kind?: string }) {
  const id = useId()
  const color =
    kind === 'sports' ? 'var(--blue)' : kind === 'Crypto' ? 'var(--color-warn)' : 'var(--color-series-1)'
  return (
    <svg
      className="field"
      aria-hidden="true"
      viewBox="0 0 340 226"
      preserveAspectRatio="xMaxYMid slice"
      style={{ color }}
    >
      <defs>
        <pattern
          id={id + 'h'}
          width="4"
          height="4"
          patternTransform="rotate(32)"
          patternUnits="userSpaceOnUse"
        >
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
            {kind === 'sports' && (
              <text x="0" y="215" fontWeight="700" fontSize="30" textAnchor="middle">
                {(5 - Math.abs(4 - i)) * 10}
              </text>
            )}
          </g>
        ))}
      </g>
      <g transform="translate(214 103) rotate(-32)" stroke="currentColor" strokeWidth="1.6" fill="none">
        {kind === 'sports' ? (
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
                  transform={
                    'translate(' +
                    (i * 8 - 32) +
                    ' ' +
                    (-36 + (i - 4) ** 2 * 0.23) +
                    ') rotate(' +
                    (i - 4) * 3 +
                    ')'
                  }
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
            <g transform="translate(-36 -36)">
              {kind === 'Crypto' ? <Bitcoin size={72} /> : <Droplet size={72} />}
            </g>
          </>
        )}
      </g>
    </svg>
  )
}
