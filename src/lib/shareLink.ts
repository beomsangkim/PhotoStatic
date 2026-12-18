import type { CardData } from '../types/exif'

function toBase64Url(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}

export function encodeCard(c: CardData): string {
  return toBase64Url(new TextEncoder().encode(JSON.stringify(c)))
}

const MAX_STR = 120
const strOrNull = (v: unknown) => v === null || (typeof v === 'string' && v.length <= MAX_STR)
const intIn = (v: unknown, lo: number, hi: number) => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi

function isCard(v: unknown): v is CardData {
  if (!v || typeof v !== 'object') return false
  const c = v as Record<string, unknown>
  return (
    c.v === 1 &&
    intIn(c.shots, 0, 1e9) &&
    strOrNull(c.period) &&
    strOrNull(c.camera) &&
    strOrNull(c.lens) &&
    strOrNull(c.filterLabel) &&
    (c.peakHour === null || intIn(c.peakHour, 0, 23)) &&
    (c.theme === 'dark' || c.theme === 'light') &&
    Array.isArray(c.focalTop) &&
    c.focalTop.length <= 3 &&
    c.focalTop.every((f) => f && typeof f.label === 'string' && f.label.length <= 20 && intIn(f.pct, 0, 100))
  )
}

export function decodeCard(s: string): CardData | null {
  try {
    const parsed: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(fromBase64Url(s)))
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
