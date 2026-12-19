import type { Shot } from '../types/exif'

/** 53 week columns × 7 weekday rows, Monday first; the last column holds the last shooting day. */
export const DAILY_WEEKS = 53
export const DAILY_CELLS = DAILY_WEEKS * 7

const DAY = 86_400_000
const dayNumber = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) / DAY
const iso = (n: number) => new Date(n * DAY).toISOString().slice(0, 10)
const parseIso = (s: string) => dayNumber(+s.slice(0, 4), +s.slice(5, 7), +s.slice(8, 10))
/** 0 = Monday … 6 = Sunday */
const weekdayOf = (n: number) => (new Date(n * DAY).getUTCDay() + 6) % 7

/** First day (a Monday) of the window that ends on `end` ('YYYY-MM-DD'). */
export function windowStart(end: string): string {
  const e = parseIso(end)
  return iso(e - weekdayOf(e) - (DAILY_WEEKS - 1) * 7)
}

/** Shots per day for the 53 weeks ending on the last shooting day; cell index = week * 7 + weekday. */
export function dailyWindow(shots: Shot[]): { end: string; counts: number[] } | null {
  let last = -Infinity
  for (const s of shots) if (s.year !== null && s.month !== null && s.day !== null) last = Math.max(last, dayNumber(s.year, s.month, s.day))
  if (!Number.isFinite(last)) return null
  const end = iso(last)
  const start = parseIso(windowStart(end))
  const counts = new Array(DAILY_CELLS).fill(0)
  for (const s of shots) {
    if (s.year === null || s.month === null || s.day === null) continue
    const i = dayNumber(s.year, s.month, s.day) - start
    if (i >= 0 && i < DAILY_CELLS) counts[i]++
  }
  return { end, counts }
}

/** 0 for no shots, else 1–4 on a square-root scale of the busiest day so one huge day does not flatten the rest. */
export function toLevels(counts: number[]): number[] {
  let max = 0
  for (const c of counts) if (c > max) max = c
  return counts.map((c) => {
    if (!c) return 0
    const r = Math.sqrt(c / max)
    return r <= 0.25 ? 1 : r <= 0.5 ? 2 : r <= 0.75 ? 3 : 4
  })
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

/** Two 0–4 levels per base64url character (5 × 5 = 25 values), keeping the share link short. */
export function packLevels(levels: number[]): string {
  let out = ''
  for (let i = 0; i < levels.length; i += 2) out += ALPHABET[levels[i] * 5 + (levels[i + 1] ?? 0)]
  return out
}

/** Inverse of packLevels for a full window; null when the string is not one. */
export function unpackLevels(s: string): number[] | null {
  if (s.length !== Math.ceil(DAILY_CELLS / 2)) return null
  const out: number[] = []
  for (const ch of s) {
    const v = ALPHABET.indexOf(ch)
    if (v < 0 || v >= 25) return null
    out.push(Math.floor(v / 5), v % 5)
  }
  return out.slice(0, DAILY_CELLS)
}

/** Card chart shapes (hours, weekdays, apertures) are stored 0–SHAPE_MAX, one url-safe character per value. */
export const SHAPE_MAX = 60

export function packShape(values: number[]): string {
  return values.map((v) => ALPHABET[Math.max(0, Math.min(63, Math.round(v)))] ?? 'A').join('')
}

/** -1 marks a character that is not in the alphabet, so validation rejects it. */
export function unpackShape(s: string): number[] {
  return Array.from(s, (ch) => ALPHABET.indexOf(ch))
}
