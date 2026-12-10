// Other venues (Milestone 22). Mirrors backend/app/models/venue.py.

export type Venue = 'polymarket' | 'kalshi'

// "identical": same payout in every scenario. "comparable": same in the
// normal case, different at the edges, explained by the link's note.
export type MatchLevel = 'identical' | 'comparable'

// Who made a link (M5 extension, decision 1a). "auto" links come from
// the backend's auto-linker: always comparable, with a generated note,
// until a person reviews them. Absent from older backends = "person".
export type LinkSource = 'person' | 'auto'

export interface VenueQuote {
  venue: Venue
  externalId: string
  title: string
  sideLabel: string
  // Dollars per $1 contract for sideLabel; null = no order on that side
  bid: number | null
  ask: number | null
  price: number | null
  status: string
  closesAt: string | null
  rules: string
  fetchedAt: string
  // The market's page on the venue's site (M5); absent from older
  // backends, null when the venue's response lacks what it needs.
  url?: string | null
  // Dollar volume over 24 hours where the venue gives one (Polymarket);
  // null for Kalshi, whose volume is in contracts (M5 extension).
  volume24h?: number | null
}

export interface VenueLink {
  id: number
  marketId: string
  venue: Venue
  externalId: string
  matchLevel: MatchLevel
  note: string
  createdAt: string
  source?: LinkSource
  // The venue lists the two sides the other way round (a Polymarket game
  // puts the away team first): the backend prices our first side on its
  // second outcome, and the quote's sideLabel names that outcome.
  flipped?: boolean
}

// Body of PATCH /links/{id}: a person reviewed the link (M5 extension).
export interface LinkReview {
  matchLevel: MatchLevel
  note: string
}

// A participant only Polymarket and/or Kalshi list, read from the venue
// events behind a question's links (M5 extension, decision 5a). It can't
// be traded in Cross. One quote per venue, Polymarket first.
export interface VenueOutcome {
  label: string
  quotes: VenueQuote[]
}

export interface ElsewhereEntry {
  link: VenueLink
  quote: VenueQuote | null // null = unavailable; see error
  error: string | null
}


// A candidate match on one venue, for a person to confirm (22.2 / 22.3b)
export interface SuggestedPair {
    marketId: string // Hyperliquid outcome id
    outcomeLabel: string
    quote: VenueQuote
  }
  
  export interface Suggestion {
    venue: Venue
    eventTitle: string
    pairs: SuggestedPair[]
    unmatched: string[] // Hyperliquid outcomes with no counterpart
    rules: string // one market's full rules, to compare before confirming
  }
  
  // Body of POST /links: a whole match confirmed at once
  export interface LinkGroupCreate {
    venue: Venue
    matchLevel: MatchLevel
    note: string
    links: { marketId: string; externalId: string }[]
  }