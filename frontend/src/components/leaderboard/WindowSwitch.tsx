import { SegmentedControl } from '@/components/ui/segmented-control'
import { WINDOWS, WINDOW_LABELS } from '../../features/leaderboard/options'
import type { LeaderboardWindow } from '../../types/leaderboard'
import { formatTime } from '../../utils/format'

const TITLES: Record<LeaderboardWindow, string> = {
  '24h': 'The last 24 hours',
  '7d': 'The last 7 days',
  '30d': 'The last 30 days',
  all: "Each trader's full history",
}

interface WindowSwitchProps {
  value: LeaderboardWindow
  onChange: (value: LeaderboardWindow) => void
  // The window's start from the response; undefined while loading.
  windowStart: string | null | undefined
}

// 24h / 7d / 30d / All-time (M7 decision 1), with what the window covers
// under it: "since Nov 27, 2026 21:39 UTC (3:39 PM)", UTC first.
function WindowSwitch({ value, onChange, windowStart }: WindowSwitchProps) {
  const start = formatTime(windowStart ?? null)
  return (
    <div className="flex flex-col items-end gap-1 max-sm:items-start">
      <SegmentedControl
        aria-label="Time window"
        value={value}
        onValueChange={onChange}
        options={WINDOWS.map((option) => ({ value: option, label: WINDOW_LABELS[option], title: TITLES[option] }))}
      />
      <span className="text-sm text-fg-3" aria-live="polite">
        {value === 'all' ? (
          "Each trader's full history"
        ) : start === null ? (
          ' '
        ) : (
          <>
            since <span className="font-mono text-fg-2 tabular-nums">{start.utc}</span>
            {start.local !== null && <span className="font-mono tabular-nums"> ({start.local})</span>}
          </>
        )}
      </span>
    </div>
  )
}

export default WindowSwitch
