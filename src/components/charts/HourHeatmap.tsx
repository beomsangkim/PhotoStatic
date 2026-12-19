import { useState } from 'react'
import { FONT_MONO, FONT_SANS, WEEKDAYS_KO } from '../../lib/theme'
import { formatHourRange, formatInt } from '../../lib/format'
import { delay } from '../../lib/motion'
import { useTheme } from '../../hooks/useTheme'

/** Weekday × hour grid with hourly totals on top and approximate golden-hour brackets. */
export function HourHeatmap({ heat, hours }: { heat: number[][]; hours: number[] }) {
  const { colors: c } = useTheme()
  const [hover, setHover] = useState<{ d: number; h: number } | null>(null)
  const W = 980, lw = 28, cw = (W - lw) / 24, ch = 22, gap = 3, mh = 48, top = mh + 14
  const gmax = Math.max(1, ...heat.flat())
  const tmax = Math.max(1, ...hours)
  const peak = hours.some((v) => v > 0) ? hours.indexOf(Math.max(...hours)) : -1
  const yb = top + 7 * (ch + gap) + 16
  const ly = yb + 50
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${ly + 6}`} width="100%" role="img" aria-label="요일별 시간대 촬영 분포">
        {hours.map((v, h) => {
          const bh = Math.max(1.5, (mh * v) / tmax)
          return <rect key={h} x={lw + h * cw + gap / 2} y={mh - bh} width={cw - gap} height={bh} rx={2} fill={h === peak ? c.accent : c.bar} className="anim-grow-y" style={delay(120 + h * 22)} />
        })}
        {heat.map((row, d) => (
          <g key={d}>
            <text x={0} y={top + d * (ch + gap) + ch - 6} fontFamily={FONT_SANS} fontSize={13} fill={c.ink2}>
              {WEEKDAYS_KO[d]}
            </text>
            {row.map((v, h) => (
              <rect
                key={h}
                x={lw + h * cw + gap / 2}
                y={top + d * (ch + gap)}
                width={cw - gap}
                height={ch}
                rx={3}
                className="anim-fade"
                style={delay(200 + h * 22 + d * 8)}
                fill={v === 0 ? c.heatEmpty : c.heat[Math.min(4, Math.floor((v / gmax) * 5))]}
                stroke={hover?.d === d && hover.h === h ? c.ink : v === 0 ? c.line : 'none'}
                strokeWidth={hover?.d === d && hover.h === h ? 2 : 1}
                onMouseEnter={() => setHover({ d, h })}
                onMouseLeave={() => setHover(null)}
              />
            ))}
          </g>
        ))}
        {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => (
          <text key={h} x={lw + h * cw + cw / 2} y={yb} textAnchor="middle" fontFamily={FONT_MONO} fontSize={12} fill={c.ink2}>
            {String(h).padStart(2, '0')}시
          </text>
        ))}
        {[[5, 7], [17, 19]].map(([a, b]) => {
          const x1 = lw + a * cw + 1, x2 = lw + (b + 1) * cw - 1, y = yb + 12
          return (
            <g key={a}>
              <path d={`M${x1},${y - 4} V${y} H${x2} V${y - 4}`} fill="none" stroke={c.ink3} />
              <text x={(x1 + x2) / 2} y={y + 16} textAnchor="middle" fontFamily={FONT_SANS} fontSize={12} fill={c.ink2}>
                골든아워(대략)
              </text>
            </g>
          )
        })}
        <text x={W - 158} y={ly} textAnchor="end" fontFamily={FONT_SANS} fontSize={12} fill={c.ink2}>적음</text>
        {c.heat.map((col, i) => <rect key={col} x={W - 150 + i * 22} y={ly - 11} width={20} height={12} rx={2} fill={col} />)}
        <text x={W - 34} y={ly} fontFamily={FONT_SANS} fontSize={12} fill={c.ink2}>많음</text>
      </svg>
      {hover && (
        <div
          className="pointer-events-none absolute rounded-md border border-control bg-panel px-3 py-2 text-[13px] shadow-sm"
          style={{ left: `${((lw + hover.h * cw) / W) * 100}%`, top: `${((top + hover.d * (ch + gap)) / (ly + 6)) * 100}%`, transform: 'translate(-30%, -110%)' }}
        >
          <div className="font-medium text-ink">{WEEKDAYS_KO[hover.d]}요일 <span className="num">{formatHourRange(hover.h)}</span></div>
          <div className="num text-ink2">{formatInt(heat[hover.d][hover.h])}컷</div>
        </div>
      )}
    </div>
  )
}
