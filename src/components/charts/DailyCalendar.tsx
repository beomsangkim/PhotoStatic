import { useState } from 'react'
import { FONT_MONO, FONT_SANS, WEEKDAYS_KO } from '../../lib/theme'
import { formatInt } from '../../lib/format'
import { DAILY_WEEKS, toLevels, windowStart } from '../../lib/daily'
import { delay } from '../../lib/motion'
import { useTheme } from '../../hooks/useTheme'

const DAY = 86_400_000
const dateAt = (start: string, i: number) => new Date(Date.parse(`${start}T00:00:00Z`) + i * DAY)

/** Shots per day for the last 53 weeks: one column per week (Monday on top), darker green = more shots. */
export function DailyCalendar({ daily }: { daily: { end: string; counts: number[] } }) {
  const { colors: c } = useTheme()
  const [hover, setHover] = useState<number | null>(null)
  const start = windowStart(daily.end)
  const last = Math.round((Date.parse(`${daily.end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / DAY)
  const levels = toLevels(daily.counts)
  const W = 980, lw = 28, cw = (W - lw) / DAILY_WEEKS, gap = 3, ch = cw, top = 22
  // Month labels on the first week column that starts in a new month.
  const months: { x: number; label: string }[] = []
  for (let w = 0, prev = -1; w < DAILY_WEEKS; w++) {
    const d = dateAt(start, w * 7)
    if (d.getUTCMonth() !== prev) {
      const x = lw + w * cw
      // Skip a label that would collide with the previous one (e.g. a month that starts in the first column).
      if (w < DAILY_WEEKS - 2 && (!months.length || x - months[months.length - 1].x >= cw * 3)) months.push({ x, label: `${d.getUTCMonth() + 1}월` })
      prev = d.getUTCMonth()
    }
  }
  const tip = hover === null ? null : dateAt(start, hover)
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${top + 7 * ch + 4}`} width="100%" role="img" aria-label="최근 53주 일별 촬영량">
        {months.map((m) => (
          <text key={m.x} x={m.x} y={14} fontFamily={FONT_SANS} fontSize={12} fill={c.ink2}>
            {m.label}
          </text>
        ))}
        {[0, 2, 4].map((d) => (
          <text key={d} x={0} y={top + d * ch + ch - 4} fontFamily={FONT_SANS} fontSize={12} fill={c.ink2}>
            {WEEKDAYS_KO[d]}
          </text>
        ))}
        {levels.map((lv, i) =>
          i > last ? null : (
            <rect
              key={i}
              x={lw + Math.floor(i / 7) * cw + gap / 2}
              y={top + (i % 7) * ch + gap / 2}
              width={cw - gap}
              height={ch - gap}
              rx={2}
              className="anim-fade"
              style={delay(120 + Math.floor(i / 7) * 8)}
              fill={lv ? c.heat[lv] : c.heatEmpty}
              stroke={hover === i ? c.ink : lv ? 'none' : c.line}
              strokeWidth={hover === i ? 2 : 1}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            />
          ),
        )}
      </svg>
      <div className="mt-1 flex items-center gap-1.5 text-[12px] text-ink2" style={{ fontFamily: FONT_MONO }}>
        {/* Hovered day sits beside the legend so it never covers the cells. */}
        <span className="mr-auto text-[13px] text-ink" aria-live="polite" style={{ fontFamily: FONT_SANS }}>
          {tip && hover !== null && (
            <>
              <span className="num">{tip.toISOString().slice(0, 10).replace(/-/g, '.')}</span> · <span className="num font-medium">{formatInt(daily.counts[hover])}</span>컷
            </>
          )}
        </span>
        <span style={{ fontFamily: FONT_SANS }}>적음</span>
        {[c.heatEmpty, c.heat[1], c.heat[2], c.heat[3], c.heat[4]].map((fill, i) => (
          <span key={i} className="inline-block size-3 rounded-[2px]" style={{ background: fill, outline: i ? undefined : `1px solid ${c.line}` }} />
        ))}
        <span style={{ fontFamily: FONT_SANS }}>많음</span>
      </div>
    </div>
  )
}
