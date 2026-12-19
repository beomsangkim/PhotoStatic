import { describe, expect, it } from 'vitest'
import type { CardData } from '../types/exif'
import { buildShareUrl, decodeCard, encodeCard, readCardFromHash } from './shareLink'

const card: CardData = {
  v: 2,
  period: '2025.01 — 2026.12',
  shots: 1486,
  days: 212,
  cameraCount: 3,
  lensCount: 7,
  cameras: [{ label: 'NIKON Z 6_2', pct: 48 }, { label: 'FUJIFILM X100V', pct: 32 }, { label: 'RICOH GR IIIx', pct: 20 }],
  focalTop: [{ label: '28–35mm', pct: 46 }, { label: '50mm', pct: 22 }, { label: '~24mm', pct: 14 }, { label: '70–85mm', pct: 8 }],
  aperture: [11, 53, 60, 28, 14, 9, 2, 0],
  hours: Array.from({ length: 24 }, (_, i) => (i * 37) % 61),
  weekdays: [24, 21, 25, 23, 33, 60, 53],
  peakHour: 18,
  peakWeekday: 5,
  daily: { end: '2026-12-30', levels: 'ABCDEFGHIJKLMNOPQRSTUVWXY'.repeat(8).slice(0, 186) },
  iso: 400,
  shutter: '1/250',
  lens: 'NIKKOR Z 35mm f/1.8 S',
  filterLabel: '도쿄 · Z 6II',
  theme: 'dark',
}

describe('shareLink', () => {
  it('round-trips unicode card data', () => {
    expect(decodeCard(encodeCard(card))).toEqual(card)
  })
  it('round-trips a card full of nulls', () => {
    const empty: CardData = { ...card, period: null, cameras: [], lens: null, focalTop: [], peakHour: null, peakWeekday: null, daily: null, iso: null, shutter: null, filterLabel: null, shots: 0 }
    expect(decodeCard(encodeCard(empty))).toEqual(empty)
  })
  it('is url-safe and short enough for a QR code', () => {
    const s = encodeCard(card)
    expect(s).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(s.length).toBeLessThan(800)
  })
  it('rejects garbage, unknown versions and wrong shapes', () => {
    expect(decodeCard('abc')).toBeNull()
    expect(decodeCard('')).toBeNull()
    expect(decodeCard(encodeCard({ ...card, v: 1 } as unknown as CardData))).toBeNull()
    expect(decodeCard(encodeCard({ ...card, hours: [1, 2] }))).toBeNull()
    expect(decodeCard(encodeCard({ ...card, cameras: Array(5).fill({ label: 'X', pct: 1 }) }))).toBeNull()
    expect(decodeCard(encodeCard({ ...card, daily: { end: 'yesterday', levels: card.daily!.levels } }))).toBeNull()
    expect(decodeCard(encodeCard({ ...card, daily: { end: '2026-12-30', levels: '!!' } }))).toBeNull()
    expect(decodeCard(encodeCard({ ...card, shots: 'many' } as unknown as CardData))).toBeNull()
    expect(decodeCard(encodeCard({ ...card, theme: 'neon' } as unknown as CardData))).toBeNull()
  })
  it('reads the card from a location hash', () => {
    expect(readCardFromHash('')).toBeUndefined()
    expect(readCardFromHash('#other')).toBeUndefined()
    expect(readCardFromHash('#c=abc')).toBeNull()
    expect(readCardFromHash('#c=' + encodeCard(card))).toEqual(card)
  })
  it('builds a link on the given base', () => {
    expect(buildShareUrl(card, 'https://x.app/')).toBe('https://x.app/#c=' + encodeCard(card))
  })
})

describe('decodeCard bounds', () => {
  const base = card
  const enc = (o: object) => encodeCard(o as never)
  it('rejects absurd numbers and oversized strings', () => {
    expect(decodeCard(enc({ ...base, shots: 1e300 }))).toBeNull()
    expect(decodeCard(enc({ ...base, shots: -1 }))).toBeNull()
    expect(decodeCard(enc({ ...base, peakHour: 24 }))).toBeNull()
    expect(decodeCard(enc({ ...base, focalTop: [{ label: '50mm', pct: 101 }] }))).toBeNull()
    expect(decodeCard(enc({ ...base, cameras: [{ label: 'x'.repeat(121), pct: 10 }] }))).toBeNull()
    expect(decodeCard(enc({ ...base, hours: new Array(24).fill(61) }))).toBeNull()
    expect(decodeCard(enc({ ...base, peakWeekday: 7 }))).toBeNull()
    expect(decodeCard(enc(base))).not.toBeNull()
  })
})

describe('shareLink hardening', () => {
  it('rejects bidi overrides and control characters in labels', () => {
    expect(decodeCard(encodeCard({ ...card, lens: 'evil\u202eabc' }))).toBeNull()
    expect(decodeCard(encodeCard({ ...card, cameras: [{ label: 'a\u0000b', pct: 10 }] }))).toBeNull()
  })
  it('rejects oversized hashes without decoding them', () => {
    expect(readCardFromHash('#c=' + 'A'.repeat(20000))).toBeNull()
  })
})
