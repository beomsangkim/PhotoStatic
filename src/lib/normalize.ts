export const UNKNOWN_LENS = '렌즈 정보 없음'

/** C0/C1 controls and bidi overrides: EXIF strings come from the file, so they must not reorder or hide card text. */
const UNSAFE = '[\\u0000-\\u001f\\u007f-\\u009f\\u200e\\u200f\\u202a-\\u202e\\u2066-\\u2069]'
const UNSAFE_ALL = new RegExp(UNSAFE, 'g')
const UNSAFE_ANY = new RegExp(UNSAFE)
export const hasUnsafeChars = (s: string) => UNSAFE_ANY.test(s)

const clean = (s?: string) => (s ?? '').replace(UNSAFE_ALL, '').replace(/\s+/g, ' ').trim()

const MAKE_SUFFIX = /\s+(CORPORATION|CORP\.?|IMAGING CORP\.?|CO\.,?\s*LTD\.?|COMPANY|INC\.?)$/i

export function normalizeCamera(make?: string, model?: string): string | null {
  let mk = clean(make)
  while (MAKE_SUFFIX.test(mk)) mk = mk.replace(MAKE_SUFFIX, '')
  const md = clean(model)
  if (!mk && !md) return null
  if (!mk) return md
  if (!md) return mk
  if (md.toLowerCase().startsWith(mk.toLowerCase())) return md
  return `${mk} ${md}`
}

/** Placeholders cameras write when no lens reported itself (manual or adapted lenses). */
export const isPlaceholderLens = (l: string) => !l || /^-+$/.test(l) || /^0(\.0)?\s*mm\s*f\/0(\.0)?$/i.test(l)

export function normalizeLens(lens?: string): string {
  const l = clean(lens)
  return isPlaceholderLens(l) ? UNKNOWN_LENS : l
}

/** Reads 'YYYY:MM:DD HH:MM:SS' as written by the camera. weekday: 0 = Monday … 6 = Sunday. */
export function parseExifDate(s?: string): { year: number; month: number; day: number; hour: number; weekday: number } | null {
  const m = /^(\d{4})[:-](\d{2})[:-](\d{2})[ T](\d{2})/.exec(s ?? '')
  if (!m) return null
  const [year, month, day, hour] = m.slice(1).map(Number)
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31 || hour > 23) return null
  const weekday = (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7
  return { year, month, day, hour, weekday }
}
