import { useEffect, useState } from 'react'
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import type { Share } from '../../types/exif'
import { FONT_MONO } from '../../lib/theme'
import { reducedMotion } from '../../lib/motion'
import { useTheme } from '../../hooks/useTheme'
import { ChartTooltip } from './ChartTooltip'

/** Columns in natural stop order; the most used stop is the accent. */
export function StopColumns({ data }: { data: Share[] }) {
  const { colors: c } = useTheme()
  const max = Math.max(0, ...data.map((d) => d.count))
  // Animate only the first appearance; theme or filter changes just repaint.
  const [animate, setAnimate] = useState(() => !reducedMotion())
  useEffect(() => {
    const t = setTimeout(() => setAnimate(false), 900)
    return () => clearTimeout(t)
  }, [])
  return (
    <ResponsiveContainer width="100%" height={210}>
      <BarChart data={data} margin={{ top: 24, right: 0, bottom: 0, left: 0 }} barCategoryGap="28%">
        <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: c.control }} interval={0} tick={{ fill: c.ink2, fontSize: 12, fontFamily: FONT_MONO }} />
        <Tooltip cursor={{ fill: c.line, opacity: 0.5 }} content={<ChartTooltip />} />
        <Bar dataKey="count" isAnimationActive={animate} animationBegin={120} animationDuration={560} animationEasing="ease-out" radius={[3, 3, 0, 0]} minPointSize={2}>
          {data.map((d) => (
            <Cell key={d.label} fill={d.count === max && max > 0 ? c.accent : c.bar} />
          ))}
          <LabelList
            dataKey="pct"
            position="top"
            offset={7}
            formatter={(v: unknown) => `${v}%`}
            content={(props) => {
              const { x, y, width, value, index } = props as { x: number; y: number; width: number; value: number; index: number }
              const top = data[index]?.count === max && max > 0
              return (
                <text x={x + width / 2} y={y - 7} textAnchor="middle" fontFamily={FONT_MONO} fontSize={12} fontWeight={top ? 500 : 400} fill={top ? c.ink : c.ink2}>
                  {value}%
                </text>
              )
            }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
