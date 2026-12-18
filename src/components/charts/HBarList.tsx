import type { Share } from '../../types/exif'
import { formatInt } from '../../lib/format'
import { delay } from '../../lib/motion'

/** Horizontal bars with direct % labels; the largest bar is the accent, the rest gray. */
export function HBarList({ data, labelWidth, monoLabels }: { data: Share[]; labelWidth: number; monoLabels?: boolean }) {
  const max = Math.max(0, ...data.map((d) => d.count))
  return (
    <ul className="space-y-1.5">
      {data.map((d, i) => {
        const top = d.count === max && max > 0
        return (
          <li
            key={d.label}
            title={`${d.label} · ${formatInt(d.count)}컷 · ${d.pct}%`}
            className="grid items-center gap-3 text-[13px]"
            style={{ gridTemplateColumns: `${labelWidth}px minmax(0,1fr) 40px` }}
          >
            <span className={`truncate ${monoLabels ? 'num text-xs' : ''} ${top ? 'text-ink' : 'text-ink2'}`}>{d.label}</span>
            <span className="h-3 rounded-[2px] bg-panel">
              <span className={`anim-grow-x block h-full rounded-[2px] ${top ? 'bg-accent' : 'bg-bar'}`} style={{ ...delay(120 + i * 50), width: max ? `${Math.max(d.count ? 1 : 0, (d.count / max) * 100)}%` : 0 }} />
            </span>
            <span className="anim-fade num text-right text-xs text-ink2" style={delay(420 + i * 50)}>{d.pct}%</span>
          </li>
        )
      })}
    </ul>
  )
}
