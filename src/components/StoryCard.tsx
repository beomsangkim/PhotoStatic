import { forwardRef, type ReactNode } from 'react'
import type { CardData } from '../types/exif'
import { CARD_THEMES, FONT_MONO } from '../lib/theme'
import { formatHourRange, formatInt } from '../lib/format'
import { fitFontSize } from '../lib/cardText'
import { APERTURE_STOPS } from '../lib/bins'
import { DAILY_WEEKS, unpackLevels, windowStart } from '../lib/daily'
import { CREATOR_HANDLE, SHOW_CREDIT } from '../lib/site'

const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
const ym = (iso: string) => `${iso.slice(0, 4)}.${iso.slice(5, 7)}`

/** The 1080×1920 story card. Everything is set in IBM Plex Mono so export needs one font. */
/** Camera names keep every character on the card: longer names get a smaller size so they stay within about two lines. */
function fitSize(label: string, columns: number): number {
  const perLine = columns <= 2 ? 30 : 15
  return label.length <= perLine ? 23 : label.length <= perLine * 2 ? 20 : 17
}

export const StoryCard = forwardRef<HTMLDivElement, { data: CardData }>(function StoryCard({ data: d }, ref) {
  const c = CARD_THEMES[d.theme]
  const label = (t: string) => <div style={{ fontSize: 24, letterSpacing: '.14em', color: c.t3 }}>{t}</div>
  const rule = `2px solid ${c.line}`

  /** Columns sharing one baseline; a value of 0 still draws a hairline so the axis reads. */
  const columns = (values: number[], height: number, gap: number) => (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap, height }}>
      {values.map((v, i) => {
        const max = Math.max(1, ...values)
        return <div key={i} style={{ flex: 1, height: `${Math.max(1.5, (v / max) * 100)}%`, background: v ? c.accent : c.line, borderRadius: '3px 3px 0 0' }} />
      })}
    </div>
  )
  const axis = (labels: ReactNode[], spread = false) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 20, color: c.t3 }}>
      {labels.map((l, i) => (
        <span key={i} style={spread ? { flex: 1, textAlign: 'center' } : undefined}>
          {l}
        </span>
      ))}
    </div>
  )
  const mini = (title: string, value: string | null, chart: ReactNode) => (
    <div style={{ borderTop: rule, paddingTop: 24, minWidth: 0 }}>
      {label(title)}
      <div style={{ fontSize: 38, fontWeight: 500, margin: '8px 0 20px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{value ?? '—'}</div>
      {chart}
    </div>
  )

  const apIdx = d.aperture.some((v) => v > 0) ? d.aperture.indexOf(Math.max(...d.aperture)) : -1
  const levels = d.daily && unpackLevels(d.daily.levels)
  const lastIdx = d.daily ? (DAILY_WEEKS - 1) * 7 + ((new Date(`${d.daily.end}T00:00:00Z`).getUTCDay() + 6) % 7) : -1
  const facts: [string, string | null][] = [
    ['ISO', d.iso === null ? null : formatInt(d.iso)],
    ['SHUTTER', d.shutter],
    ['LENS', d.lens],
  ]

  return (
    <div
      ref={ref}
      style={{
        width: 1080,
        height: 1920,
        background: c.bg,
        color: c.text,
        padding: '112px 104px 96px',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: FONT_MONO,
        boxSizing: 'border-box',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <div style={{ fontSize: 30, letterSpacing: '.24em', fontWeight: 500 }}>EXIF LOG</div>
        <div style={{ fontSize: 30, color: c.t2 }}>{d.period ?? ''}</div>
      </div>

      <div style={{ marginTop: 56, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24 }}>
        <div style={{ minWidth: 0 }}>
          {label('SHOTS')}
          <div style={{ fontSize: fitFontSize(formatInt(d.shots), 172, 640, 96), lineHeight: 1, fontWeight: 500, letterSpacing: '-.04em', marginTop: 16 }}>{formatInt(d.shots)}</div>
        </div>
        <div style={{ textAlign: 'right', fontSize: 28, lineHeight: 1.65, color: c.t2, whiteSpace: 'nowrap' }}>
          {(
            [
              [d.cameraCount, d.cameraCount === 1 ? 'camera' : 'cameras'],
              [d.lensCount, d.lensCount === 1 ? 'lens' : 'lenses'],
              [d.days, d.days === 1 ? 'day' : 'days'],
            ] as const
          ).map(([n, w]) => (
            <div key={w}>
              <span style={{ color: c.text, fontWeight: 500 }}>{formatInt(n)}</span> {w}
            </div>
          ))}
        </div>
      </div>

      <div style={{ borderTop: rule, marginTop: 44, padding: '28px 0 30px' }}>
        <div style={{ marginBottom: 20 }}>{label('CAMERAS')}</div>
        {d.cameras.length === 0 ? (
          <div style={{ fontSize: 34, color: c.t2 }}>—</div>
        ) : (
          <>
            <div style={{ display: 'flex', gap: 4, height: 34 }}>
              {d.cameras.map((cam, i) => (
                <div key={cam.label} style={{ flex: `${Math.max(cam.pct, 1)} 0 0`, background: cam.label === 'OTHER' ? c.seg[3] : c.seg[i], borderRadius: 3 }} />
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${d.cameras.length}, minmax(0, 1fr))`, gap: 20, marginTop: 18 }}>
              {d.cameras.map((cam, i) => {
                return (
                  <div key={cam.label} style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ width: 18, height: 18, borderRadius: 3, background: cam.label === 'OTHER' ? c.seg[3] : c.seg[i], flexShrink: 0 }} />
                      <span style={{ fontSize: 34, fontWeight: 500 }}>{cam.pct}%</span>
                    </div>
                    <div style={{ fontSize: fitSize(cam.label, d.cameras.length), color: c.t2, lineHeight: 1.3, marginTop: 6, overflowWrap: 'anywhere' }}>{cam.label}</div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>

      <div style={{ borderTop: rule, padding: '28px 0 30px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 20 }}>
          {label('DAILY')}
          <span style={{ fontSize: 22, color: c.t3, letterSpacing: '.08em' }}>LAST 53 WEEKS</span>
        </div>
        {levels && d.daily ? (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${DAILY_WEEKS}, 1fr)`, gridTemplateRows: 'repeat(7, 1fr)', gridAutoFlow: 'column', gap: 3, height: 7 * 13 + 6 * 3 }}>
              {levels.map((lv, i) => (
                <div key={i} style={{ borderRadius: 2, background: i > lastIdx ? 'transparent' : lv ? c.heat[lv - 1] : c.track }} />
              ))}
            </div>
            {axis([ym(windowStart(d.daily.end)), ym(d.daily.end)])}
          </>
        ) : (
          <div style={{ fontSize: 30, color: c.t2 }}>—</div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 56, rowGap: 30 }}>
        {mini(
          'FOCAL',
          d.focalTop[0]?.label ?? null,
          <div>
            {d.focalTop.map((f) => (
              <div key={f.label} style={{ display: 'grid', gridTemplateColumns: '128px 1fr', gap: 14, alignItems: 'center', height: 32, fontSize: 22 }}>
                <span>{f.label}</span>
                <div style={{ height: 12, background: c.track, borderRadius: 2 }}>
                  <div style={{ width: `${(f.pct / Math.max(1, d.focalTop[0].pct)) * 100}%`, height: '100%', background: c.accent, borderRadius: 2 }} />
                </div>
              </div>
            ))}
          </div>,
        )}
        {mini(
          'APERTURE',
          apIdx < 0 ? null : APERTURE_STOPS[apIdx].label,
          <>
            {columns(d.aperture, 104, 8)}
            {axis(APERTURE_STOPS.map((s) => s.label.replace('f/', '')), true)}
          </>,
        )}
        {mini(
          'TIME OF DAY',
          d.peakHour === null ? null : formatHourRange(d.peakHour),
          <>
            {columns(d.hours, 104, 3)}
            {axis(['00', '12', '24'])}
          </>,
        )}
        {mini(
          'WEEKDAY',
          d.peakWeekday === null ? null : WEEKDAYS[d.peakWeekday],
          <>
            {columns(d.weekdays, 104, 10)}
            {axis(['M', 'T', 'W', 'T', 'F', 'S', 'S'], true)}
          </>,
        )}
      </div>

      <div style={{ display: 'flex', gap: 40, alignItems: 'baseline', borderTop: rule, borderBottom: rule, padding: '26px 0', marginTop: 30, fontSize: 28, minWidth: 0 }}>
        {facts.map(([k, v]) => (
          <div key={k} style={{ display: 'flex', gap: 14, alignItems: 'baseline', minWidth: 0, flex: k === 'LENS' ? '1 1 0' : '0 0 auto', justifyContent: k === 'LENS' ? 'flex-end' : undefined }}>
            <span style={{ fontSize: 22, letterSpacing: '.14em', color: c.t3 }}>{k}</span>
            <span style={k === 'LENS' ? { textAlign: 'right', lineHeight: 1.25, overflowWrap: 'anywhere', fontSize: v && v.length > 26 ? 22 : undefined } : { whiteSpace: 'nowrap' }}>{v ?? '—'}</span>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 24 }}>
        <div style={{ fontSize: 24, letterSpacing: '.12em', color: c.t3, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{d.filterLabel ?? ''}</div>
        <div style={{ fontSize: 24, color: c.t3, flexShrink: 0 }}>
          <span style={{ letterSpacing: '.2em' }}>exif log</span>{SHOW_CREDIT && ` by @${CREATOR_HANDLE}`}
        </div>
      </div>
    </div>
  )
})

/** Shows the card scaled to a given width; the inner node stays 1080×1920 for export. */
export const ScaledCard = forwardRef<HTMLDivElement, { data: CardData; width: number }>(function ScaledCard({ data, width }, ref) {
  const s = width / 1080
  return (
    <div style={{ width, height: 1920 * s, overflow: 'hidden', borderRadius: 4 }} className="border border-line">
      <div style={{ transform: `scale(${s})`, transformOrigin: 'top left', width: 1080, height: 1920 }}>
        <StoryCard ref={ref} data={data} />
      </div>
    </div>
  )
})
