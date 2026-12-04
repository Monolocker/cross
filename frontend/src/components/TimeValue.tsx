import { formatTime } from '../utils/format'

interface TimeValueProps {
  value: string | null
}

// One market time, displayed the same way everywhere: UTC first (matching
// titles and resolution rules), the viewer's local time underneath,
// fainter and smaller. Times are numbers, so they use the mono face.
function TimeValue({ value }: TimeValueProps) {
  const time = formatTime(value)

  if (time === null) {
    return <>—</>
  }

  return (
    <>
      <span className="block font-mono tabular-nums">{time.utc}</span>
      {time.local !== null && <span className="mt-0.5 block font-mono text-xs text-fg-3 tabular-nums">{time.local}</span>}
    </>
  )
}

export default TimeValue
