import { useState } from 'react'
import { C, FONT_MONO, FONT_SANS, WEEKDAYS_KO } from '../../lib/theme'
import { formatHourRange, formatInt } from '../../lib/format'
import { delay } from '../../lib/motion'

const mix = (a: string, b: string, t: number) =>
  '#' +
  [1, 3, 5]
    .map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) + (parseInt(b.slice(i, i + 2), 16) - parseInt(a.slice(i, i + 2), 16)) * t).toString(16).padStart(2, '0'))
    .join('')
const RAMP = [0.16, 0.34, 0.54, 0.76, 1].map((t) => mix(C.panel, C.accent, t))

/** Weekday × hour grid with hourly totals on top and approximate golden-hour brackets. */
export function HourHeatmap({ heat, hours }: { heat: number[][]; hours: number[] }) {
  const [hover, setHover] = useState<{ d: number; h: number } | null>(null)
  const W = 960, lw = 24, cw = (W - lw) / 24, ch = 20, gap = 3, mh = 44, top = mh + 14
  const gmax = Math.max(1, ...heat.flat())
  const tmax = Math.max(1, ...hours)
  const peak = hours.some((v) => v > 0) ? hours.indexOf(Math.max(...hours)) : -1
  const yb = top + 7 * (ch + gap) + 14
  const ly = yb + 46
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${ly + 6}`} width="100%" role="img" aria-label="요일별 시간대 촬영 분포">
        {hours.map((v, h) => {
          const bh = Math.max(1.5, (mh * v) / tmax)
          return <rect key={h} x={lw + h * cw + gap / 2} y={mh - bh} width={cw - gap} height={bh} rx={1.5} fill={h === peak ? C.accent : C.bar} className="anim-grow-y" style={delay(120 + h * 22)} />
        })}
        {heat.map((row, d) => (
          <g key={d}>
            <text x={0} y={top + d * (ch + gap) + ch - 5} fontFamily={FONT_SANS} fontSize={11} fill={C.ink3}>
              {WEEKDAYS_KO[d]}
            </text>
            {row.map((v, h) => (
              <rect
                key={h}
                x={lw + h * cw + gap / 2}
                y={top + d * (ch + gap)}
                width={cw - gap}
                height={ch}
                rx={2}
                className="anim-fade"
                style={delay(200 + h * 22 + d * 8)}
                fill={v === 0 ? C.bg : RAMP[Math.min(4, Math.floor((v / gmax) * 5))]}
                stroke={hover?.d === d && hover.h === h ? C.ink : v === 0 ? C.line : 'none'}
                strokeWidth={1}
                onMouseEnter={() => setHover({ d, h })}
                onMouseLeave={() => setHover(null)}
              />
            ))}
          </g>
        ))}
        {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => (
          <text key={h} x={lw + h * cw + cw / 2} y={yb} textAnchor="middle" fontFamily={FONT_MONO} fontSize={11} fill={C.ink2}>
            {String(h).padStart(2, '0')}
          </text>
        ))}
        {[[5, 7], [17, 19]].map(([a, b]) => {
          const x1 = lw + a * cw + 1, x2 = lw + (b + 1) * cw - 1, y = yb + 12
          return (
            <g key={a}>
              <path d={`M${x1},${y - 4} V${y} H${x2} V${y - 4}`} fill="none" stroke={C.ink3} />
              <text x={(x1 + x2) / 2} y={y + 14} textAnchor="middle" fontFamily={FONT_SANS} fontSize={10} fill={C.ink3}>
                골든아워(근사)
              </text>
            </g>
          )
        })}
        <text x={W - 138} y={ly} textAnchor="end" fontFamily={FONT_SANS} fontSize={10} fill={C.ink3}>적음</text>
        {RAMP.map((c, i) => <rect key={c} x={W - 130 + i * 20} y={ly - 9} width={18} height={10} rx={2} fill={c} />)}
        <text x={W - 26} y={ly} fontFamily={FONT_SANS} fontSize={10} fill={C.ink3}>많음</text>
      </svg>
      {hover && (
        <div
          className="pointer-events-none absolute rounded border border-line bg-bg px-2.5 py-1.5 text-xs"
          style={{ left: `${((lw + hover.h * cw) / W) * 100}%`, top: `${((top + hover.d * (ch + gap)) / (ly + 6)) * 100}%`, transform: 'translate(-30%, -110%)' }}
        >
          <div className="text-ink">{WEEKDAYS_KO[hover.d]}요일 <span className="num">{formatHourRange(hover.h)}</span></div>
          <div className="num text-ink2">{formatInt(heat[hover.d][hover.h])}컷</div>
        </div>
      )}
    </div>
  )
}
