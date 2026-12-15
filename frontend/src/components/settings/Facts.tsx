import type { ReactNode } from 'react'

// Rows of label and value, the label muted (Settings' panels). Below
// 640px the label sits above its value.
function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="flex flex-col divide-y divide-line-soft text-base">
      {rows.map(([label, value]) => (
        <div key={label} className="grid grid-cols-1 gap-0.5 py-1.5 sm:grid-cols-[100px_minmax(0,1fr)] sm:items-baseline sm:gap-4">
          <dt className="text-fg-3">{label}</dt>
          <dd className="min-w-0 text-fg wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export default Facts
