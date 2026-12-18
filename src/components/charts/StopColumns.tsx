import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import type { Share } from '../../types/exif'
import { C, FONT_MONO } from '../../lib/theme'
import { ChartTooltip } from './ChartTooltip'
import { reducedMotion } from '../../lib/motion'

/** Columns in natural stop order; the most used stop is the accent. */
export function StopColumns({ data }: { data: Share[] }) {
  const max = Math.max(0, ...data.map((d) => d.count))
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 22, right: 0, bottom: 0, left: 0 }} barCategoryGap="28%">
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={{ stroke: C.line }}
          interval={0}
          tick={{ fill: C.ink2, fontSize: 11, fontFamily: FONT_MONO }}
        />
        <Tooltip cursor={{ fill: C.line, opacity: 0.4 }} content={<ChartTooltip />} />
        <Bar dataKey="count" isAnimationActive={!reducedMotion()} animationBegin={120} animationDuration={560} animationEasing="ease-out" radius={[3, 3, 0, 0]} minPointSize={2}>
          {data.map((d) => (
            <Cell key={d.label} fill={d.count === max && max > 0 ? C.accent : C.bar} />
          ))}
          <LabelList dataKey="pct" position="top" offset={6} formatter={(v: unknown) => `${v}%`} style={{ fontFamily: FONT_MONO, fontSize: 11, fill: C.ink2 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
