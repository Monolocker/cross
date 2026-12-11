// The trader PnL chart's y axis (M7 decision 6): even, round ticks
// ("$0, +$10K, +$20K, +$30K") instead of four evenly split values of an
// odd range ("+$32.5K, +$20K, +$7.4K, −$5.2K").

// A tick step of 1, 2, 2.5 or 5 times a power of ten, so that about
// `count` ticks cover the domain.
export function niceStep(range: number, count: number): number {
  if (!Number.isFinite(range) || range <= 0 || count < 2) return 1
  const raw = range / (count - 1)
  const power = 10 ** Math.floor(Math.log10(raw))
  const fraction = raw / power
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10
  return nice * power
}

// The ticks inside [min, max], multiples of a nice step; 0 is always one
// of them when the domain spans it.
export function niceTicks(domain: [number, number], count: number): number[] {
  const [min, max] = domain
  const step = niceStep(max - min, count)
  const first = Math.ceil(min / step) * step
  const ticks: number[] = []
  for (let value = first; value <= max + step * 1e-9; value += step) {
    // Snap away float noise (0.30000000000000004) and negative zero.
    const snapped = Number((Math.round(value / step) * step).toPrecision(12))
    ticks.push(snapped === 0 ? 0 : snapped)
  }
  return ticks
}

const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

// Axis labels: "+$32.5K", "−$5K", "$0". A real minus sign, like the
// tables (portfolio/format.ts).
export function compactUsd(value: number): string {
  if (value === 0) return '$0'
  return `${value < 0 ? '−' : '+'}$${compact.format(Math.abs(value))}`
}
