import type { QuoteVenue } from '../../features/markets/crossVenue'

// M9's comparison marks. The adjacent venue name supplies the accessible text.
const marks = {
  hyperliquid: (
    <path
      className="text-venue-hl"
      d="M1 12C1 6 4 3 7 3c4 0 4 5 7 5s3-3 6-3c4 0 4 14 0 14-3 0-3-3-6-3s-3 5-7 5c-3 0-6-3-6-9"
    />
  ),
  polymarket: <path className="text-venue-pm" d="M3 7 21 2v20L3 17zm2 0 14 4V5zm0 2v6l10-3zm0 8 14 3v-7z" fillRule="evenodd" />,
  kalshi: <path className="text-venue-ks" d="M3 3h5v9l8-9h6l-9 10 9 8h-7l-7-7v7H3z" />,
}

export default function VenueLogo({ venue }: { venue: QuoteVenue }) {
  return (
    <svg aria-hidden="true" className="size-5 shrink-0" viewBox="0 0 24 24" fill="currentColor">
      {marks[venue]}
    </svg>
  )
}
