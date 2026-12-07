// A wall-clock time to the second, UTC first and the viewer's local time
// second (DESIGN.md, the UTC Rule): "14:37:48 UTC" and "8:37:48 AM".
// For live data such as the order book's last update.
export interface ClockTime {
  utc: string
  local: string
}

const utcClock = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
})

const localClock = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
})

export function clockTime(value: string | null): ClockTime | null {
  if (value === null) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return { utc: `${utcClock.format(date)} UTC`, local: localClock.format(date) }
}

// "21:35:10 UTC (3:35:10 PM)" for a tooltip; null without a usable time.
export function clockLabel(value: string | null): string | null {
  const time = clockTime(value)
  return time === null ? null : `${time.utc} (${time.local})`
}
