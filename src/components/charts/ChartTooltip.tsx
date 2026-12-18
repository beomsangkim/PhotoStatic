import { formatInt } from '../../lib/format'

interface TipProps {
  active?: boolean
  payload?: { payload: { label: string; count: number; pct: number } }[]
}

export function ChartTooltip({ active, payload }: TipProps) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="rounded-md border border-control bg-panel px-3 py-2 text-[13px] shadow-sm">
      <div className="font-medium text-ink">{d.label}</div>
      <div className="num text-ink2">
        {formatInt(d.count)}컷 · {d.pct}%
      </div>
    </div>
  )
}
