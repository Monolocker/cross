// An ask in cents to 2 decimals, the same everywhere an ask appears
// outside the order book (M3c decision 2a): the strip, the outcome
// table, Discover and Compare venues all print 39.95¢, never 40.0¢ in
// one place and 39.95¢ in another. Break-even costs differ by fractions of a
// cent between venues, which is the comparison. The order book keeps its
// own grouping (0.001¢ to 1¢); a mid is labelled "mid" and keeps
// formatPrice.
export function formatAsk(price: number | null): string {
  if (price === null) return '—'
  return `${(price * 100).toFixed(2)}¢`
}
