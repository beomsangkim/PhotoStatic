import { forwardRef } from 'react'
import type { CardData } from '../types/exif'
import { CARD_THEMES, FONT_MONO } from '../lib/theme'
import { formatHourRange, formatInt } from '../lib/format'
import { fitFontSize } from '../lib/cardText'
import { CREATOR_HANDLE } from '../lib/site'

const INNER = 1080 - 104 * 2

/** The 1080×1920 story card. Everything is set in IBM Plex Mono so export needs one font. */
export const StoryCard = forwardRef<HTMLDivElement, { data: CardData }>(function StoryCard({ data: d }, ref) {
  const c = CARD_THEMES[d.theme]
  const label = (t: string) => <div style={{ fontSize: 26, letterSpacing: '.14em', color: c.t3 }}>{t}</div>
  const row = (k: string, v: string | null, size: number) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '34px 0', borderTop: `2px solid ${c.line}` }}>
      {label(k)}
      <div style={{ fontSize: fitFontSize(v ?? '—', size, INNER), fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden' }}>{v ?? '—'}</div>
    </div>
  )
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
      <div style={{ marginTop: 150 }}>
        {label('SHOTS')}
        <div style={{ fontSize: 250, lineHeight: 1, fontWeight: 500, letterSpacing: '-.04em', marginTop: 22 }}>{formatInt(d.shots)}</div>
      </div>
      <div style={{ marginTop: 120 }}>
        {row('CAMERA', d.camera, 60)}
        {row('LENS', d.lens, 52)}
        <div style={{ padding: '34px 0', borderTop: `2px solid ${c.line}` }}>
          <div style={{ marginBottom: 22 }}>{label('FOCAL LENGTH')}</div>
          {d.focalTop.length === 0 && <div style={{ fontSize: 34, color: c.t2 }}>—</div>}
          {d.focalTop.map((f) => (
            <div key={f.label} style={{ display: 'grid', gridTemplateColumns: '200px 1fr 110px', alignItems: 'center', gap: 28, height: 58 }}>
              <div style={{ fontSize: 34 }}>{f.label}</div>
              <div style={{ height: 14, background: c.track, borderRadius: 2 }}>
                <div style={{ width: `${f.pct}%`, height: '100%', background: c.accent, borderRadius: 2 }} />
              </div>
              <div style={{ fontSize: 34, textAlign: 'right', color: c.t2 }}>{f.pct}%</div>
            </div>
          ))}
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            padding: '34px 0',
            borderTop: `2px solid ${c.line}`,
            borderBottom: `2px solid ${c.line}`,
          }}
        >
          {label('PEAK HOUR')}
          <div style={{ fontSize: 52, fontWeight: 500 }}>{d.peakHour === null ? '—' : formatHourRange(d.peakHour)}</div>
        </div>
      </div>
      <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 24 }}>
        <div style={{ fontSize: 24, letterSpacing: '.12em', color: c.t3, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{d.filterLabel ?? ''}</div>
        <div style={{ fontSize: 24, color: c.t3, flexShrink: 0 }}>
          <span style={{ letterSpacing: '.2em' }}>exif log</span> by @{CREATOR_HANDLE}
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
