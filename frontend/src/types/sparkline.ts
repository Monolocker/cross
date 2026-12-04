// GET /sparklines (M2b): a downsampled price series for every live
// market, built by the backend from its own 5-minute recordings. One
// request covers the whole Discover table, at no Hyperliquid cost.

export type SparklineRange = '7d'

// [unix seconds, side-0 price 0..1], oldest first. Gaps stay gaps: the
// backend never interpolates an empty bucket.
export type SparklinePoint = [number, number]

export interface Sparklines {
    range: SparklineRange
    // Target points per series (the backend buckets the window into this many).
    points: number
    fetchedAt: string
    // Keyed by market id. A live market with fewer than 2 usable
    // recordings is left out rather than sent empty.
    series: Record<string, SparklinePoint[]>
}
