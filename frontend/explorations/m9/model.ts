export interface Venue {
  venue: 'hyperliquid' | 'polymarket' | 'kalshi'
  feeBasis: string
  bestAsk: number
  averagePrice: number
  feeNow: number
  feeIfWins: number
  costPerContract: number
  breakEven: number
  filled: number
  slippage: number
  bookTime: string
}
interface Level {
  price: number
  size: number
}
export interface Quote {
  venues: Venue[]
  asks: Level[]
  bids: Level[]
  fetchedAt: string
}
export interface Market {
  id: string
  name: string
  question: string
  sports: boolean
  quality: string
  change24h: number | null
  volume24h: number
  history: [string, number][]
  sides: (Quote | null)[]
  links: { note: string; venue: string }[]
}
interface Stats {
  address: string
  volume: number
  netPnl: number
  markets: number
  wins: number
  losses: number
  fees: number
}
interface Deployer {
  venue: string
  marketCount: number
  volume24h: number
  questionCount: number
  bookQuality: Record<string, number>
  topMarketQuestion: string | null
}
export interface Snapshot {
  markets: Market[]
  rankings: Stats[]
  deployers: Deployer[]
  references: string[]
  trader: {
    address: string
    stats: Omit<Stats, 'address'>
    pnlSeries: { time: string; pnl: number }[]
    resolved: { title: string; netPnl: number; fees: number; volume: number }[]
  }
}
export const scenarios = [
  'Recorded',
  'Sparse',
  'Loading',
  'Delayed side',
  'Old books',
  'Unreliable',
  'Read failed',
  'Cap warning',
] as const
export type Scenario = (typeof scenarios)[number]
export const venues = { hyperliquid: 'Hyperliquid', polymarket: 'Polymarket', kalshi: 'Kalshi' }
export const units = (n: number) => n.toLocaleString('en-US')
export const money = (n: number) =>
  '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const cents = (n: number) => (n * 100).toFixed(2) + '¢'
export const time = (s: string) =>
  s.slice(11, 19) +
  ' UTC · ' +
  new Date(s).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  })
export function rows(m: Market, side: number, mode: Scenario, waiting = false) {
  if (waiting || mode === 'Loading' || mode === 'Read failed' || m.quality === 'unreliable') return []
  const quotes = m.sides[side]?.venues ?? []
  return Object.keys(venues).flatMap((name) =>
    quotes.filter((q) => q.venue === name && q.filled === 500 && Number.isFinite(q.breakEven)),
  )
}
export function line(points: number[], w: number, h: number, step = false) {
  if (points.length < 2) return ''
  const low = Math.min(...points),
    span = Math.max(...points) - low || 1
  return points
    .map((p, i) => {
      const x = ((w * i) / (points.length - 1)).toFixed(2),
        y = (h - 3 - ((h - 6) * (p - low)) / span).toFixed(2)
      return i && step ? 'H' + x + 'V' + y : (i ? 'L' : 'M') + x + ',' + y
    })
    .join('')
}

export function verdict(quotes: Venue[]) {
  const [first, second] = quotes.slice().sort((a, b) => a.breakEven - b.breakEven)
  if (!second || first.breakEven === second.breakEven) return null
  return {
    venue: venues[first.venue],
    cost: cents(first.breakEven),
    difference: cents(second.breakEven - first.breakEven),
    runner: venues[second.venue],
  }
}
export function slip(v: number) {
  return v > 0 && v < 0.0001 ? '<0.01¢' : cents(v)
}

export const depthPrice = (price: number) => (price * 100).toFixed(3) + '¢'
export const quoteName = (q: Venue) =>
  [
    venues[q.venue],
    'Best ask ' + cents(q.bestAsk),
    'Average fill ' + cents(q.averagePrice),
    'Cost now ' + money(q.costPerContract * 500),
    'Break-even ' + cents(q.breakEven),
    time(q.bookTime),
  ].join(', ')

export function trend(history: [string, number][]) {
  if (history.length < 2) return 'flat'
  const difference = history[history.length - 1][1] - history[0][1]
  return Math.abs(difference) < 0.001 ? 'flat' : difference > 0 ? 'up' : 'down'
}
export const pages = ['Portfolio', 'Leaderboard', 'Trader', 'Deployers', 'Settings'] as const
export type Page = (typeof pages)[number]
export const categories = ['All markets', 'Sports', 'Crypto', 'Commodities', 'Linked']
