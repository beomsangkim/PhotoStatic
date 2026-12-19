import type { CardData } from '../types/exif'
import { APERTURE_STOPS } from './bins'
import { SHAPE_MAX, packShape, unpackLevels, unpackShape } from './daily'
import { hasUnsafeChars } from './normalize'

function toBase64Url(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}

/** Fields in link order; the link carries values only, so it stays short enough for a QR code. */
const pairs = (l: { label: string; pct: number }[]) => l.map((x) => [x.label, x.pct])
const unpairs = (v: unknown) => (Array.isArray(v) ? v.map((x) => (Array.isArray(x) ? { label: x[0], pct: x[1] } : null)) : v)

export function encodeCard(c: CardData): string {
  const tuple = [
    c.v, c.period, c.shots, c.days, c.cameraCount, c.lensCount, pairs(c.cameras), pairs(c.focalTop),
    packShape(c.aperture), packShape(c.hours), packShape(c.weekdays), c.peakHour, c.peakWeekday,
    c.daily && [c.daily.end, c.daily.levels], c.iso, c.shutter, c.lens, c.filterLabel, c.theme,
  ]
  return toBase64Url(new TextEncoder().encode(JSON.stringify(tuple)))
}

function fromTuple(t: unknown): unknown {
  if (!Array.isArray(t) || t.length !== 19) return null
  const shape = (v: unknown) => (typeof v === 'string' ? unpackShape(v) : null)
  const d = t[13]
  return {
    v: t[0], period: t[1], shots: t[2], days: t[3], cameraCount: t[4], lensCount: t[5], cameras: unpairs(t[6]), focalTop: unpairs(t[7]),
    aperture: shape(t[8]), hours: shape(t[9]), weekdays: shape(t[10]), peakHour: t[11], peakWeekday: t[12],
    daily: Array.isArray(d) ? { end: d[0], levels: d[1] } : d, iso: t[14], shutter: t[15], lens: t[16], filterLabel: t[17], theme: t[18],
  }
}

/** Longest string a card field may hold; toCardData clips to this so every card it makes can be shared. */
export const MAX_STR = 120
/** A real link is well under 1KB; anything far longer is not worth decoding. */
const MAX_HASH = 4096
const safeStr = (v: unknown, max: number) => typeof v === 'string' && v.length <= max && !hasUnsafeChars(v)
const strOrNull = (v: unknown) => v === null || safeStr(v, MAX_STR)
const intIn = (v: unknown, lo: number, hi: number) => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi
const intOrNull = (v: unknown, lo: number, hi: number) => v === null || intIn(v, lo, hi)
const shapeOf = (v: unknown, len: number) => Array.isArray(v) && v.length === len && v.every((x) => intIn(x, 0, SHAPE_MAX))
const labelled = (v: unknown, max: number, labelMax: number) =>
  Array.isArray(v) && v.length <= max && v.every((f) => f && safeStr(f.label, labelMax) && intIn(f.pct, 0, 100))

function isDaily(v: unknown): boolean {
  if (v === null) return true
  const d = v as Record<string, unknown>
  return !!d && typeof d.end === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.end) && typeof d.levels === 'string' && unpackLevels(d.levels) !== null
}

function isCard(v: unknown): v is CardData {
  if (!v || typeof v !== 'object') return false
  const c = v as Record<string, unknown>
  return (
    c.v === 2 &&
    intIn(c.shots, 0, 1e9) &&
    intIn(c.days, 0, 1e6) &&
    intIn(c.cameraCount, 0, 1e4) &&
    intIn(c.lensCount, 0, 1e4) &&
    strOrNull(c.period) &&
    strOrNull(c.lens) &&
    strOrNull(c.filterLabel) &&
    strOrNull(c.shutter) &&
    intOrNull(c.iso, 0, 1e7) &&
    intOrNull(c.peakHour, 0, 23) &&
    intOrNull(c.peakWeekday, 0, 6) &&
    (c.theme === 'dark' || c.theme === 'light') &&
    labelled(c.cameras, 4, MAX_STR) &&
    labelled(c.focalTop, 4, 20) &&
    shapeOf(c.aperture, APERTURE_STOPS.length) &&
    shapeOf(c.hours, 24) &&
    shapeOf(c.weekdays, 7) &&
    isDaily(c.daily)
  )
}

export function decodeCard(s: string): CardData | null {
  if (s.length > MAX_HASH) return null
  try {
    const parsed = fromTuple(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(fromBase64Url(s))))
    return isCard(parsed) ? parsed : null
  } catch {
    return null
  }
}

/** undefined = not a card link; null = a card link that could not be read. */
export function readCardFromHash(hash: string): CardData | null | undefined {
  if (!hash.startsWith('#c=')) return undefined
  return decodeCard(hash.slice(3))
}

export function buildShareUrl(c: CardData, base?: string): string {
  const b = base ?? (import.meta.env?.VITE_PUBLIC_URL || location.origin + location.pathname)
  return `${b}#c=${encodeCard(c)}`
}
