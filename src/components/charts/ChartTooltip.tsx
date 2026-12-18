import { formatInt } from '../../lib/format'

interface TipProps {
  active?: boolean
  payload?: { payload: { label: string; count: number; pct: number } }[]
}

export function ChartTooltip({ active, payload }: TipProps) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="rounded border border-line bg-bg px-2.5 py-1.5 text-xs">
      <div className="text-ink">{d.label}</div>
      <div className="num text-ink2">
        {formatInt(d.count)}컷 · {d.pct}%
      </div>
    </div>
  )
}
