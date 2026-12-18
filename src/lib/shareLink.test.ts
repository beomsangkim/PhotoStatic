import { describe, expect, it } from 'vitest'
import type { CardData } from '../types/exif'
import { buildShareUrl, decodeCard, encodeCard, readCardFromHash } from './shareLink'

const card: CardData = {
  v: 1,
  period: '2025.01 — 2026.12',
  shots: 1486,
  camera: 'NIKON Z 6_2',
  lens: 'NIKKOR Z 35mm f/1.8 S',
  focalTop: [{ label: '28–35mm', pct: 46 }, { label: '50mm', pct: 22 }, { label: '~24mm', pct: 14 }],
  peakHour: 18,
  filterLabel: '도쿄 · Z 6II',
  theme: 'dark',
}

describe('shareLink', () => {
  it('round-trips unicode card data', () => {
    expect(decodeCard(encodeCard(card))).toEqual(card)
  })
  it('round-trips a card full of nulls', () => {
    const empty: CardData = { ...card, period: null, camera: null, lens: null, focalTop: [], peakHour: null, filterLabel: null, shots: 0 }
    expect(decodeCard(encodeCard(empty))).toEqual(empty)
  })
  it('is url-safe and short enough for a QR code', () => {
    const s = encodeCard(card)
    expect(s).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(s.length).toBeLessThan(600)
  })
  it('rejects garbage, unknown versions and wrong shapes', () => {
    expect(decodeCard('abc')).toBeNull()
    expect(decodeCard('')).toBeNull()
    expect(decodeCard(encodeCard({ ...card, v: 2 } as unknown as CardData))).toBeNull()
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
  const base = { v: 1, period: null, shots: 10, camera: null, lens: null, focalTop: [], peakHour: 3, filterLabel: null, theme: 'dark' }
  const enc = (o: object) => encodeCard(o as never)
  it('rejects absurd numbers and oversized strings', () => {
    expect(decodeCard(enc({ ...base, shots: 1e300 }))).toBeNull()
    expect(decodeCard(enc({ ...base, shots: -1 }))).toBeNull()
    expect(decodeCard(enc({ ...base, peakHour: 24 }))).toBeNull()
    expect(decodeCard(enc({ ...base, focalTop: [{ label: '50mm', pct: 101 }] }))).toBeNull()
    expect(decodeCard(enc({ ...base, camera: 'x'.repeat(121) }))).toBeNull()
    expect(decodeCard(enc(base))).not.toBeNull()
  })
})
