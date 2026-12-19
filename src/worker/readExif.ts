import exifr from 'exifr'
import type { RawExif, SkipReason } from '../types/exif'
import { extractCr3 } from './cr3'
import { findRafJpeg } from './raf'
import { isPlaceholderLens } from '../lib/normalize'

const PICK = [
  'Make', 'Model', 'LensModel', 'Lens', 'LensInfo', 'LensMake', 'FocalLengthIn35mmFormat', 'FocalLength', 'FNumber',
  'ExposureTime', 'ISO', 'ISOSpeedRatings', 'DateTimeOriginal', 'SubSecTimeOriginal',
]
const OPTS = { pick: PICK, reviveValues: false, translateValues: false, mergeOutput: true }

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const num = (v: unknown) => {
  const n = Array.isArray(v) ? v[0] : v
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : undefined
}

const lensName = (v: unknown) => {
  const s = str(v)
  return s && !isPlaceholderLens(s) ? s : undefined
}
const trimNum = (n: number) => String(Math.round(n * 10) / 10)

/** Many bodies (fixed-lens compacts, older DSLRs) skip LensModel but write LensInfo: [min mm, max mm, min f, max f]. */
function lensFromInfo(info: unknown, make: unknown): string | undefined {
  if (!Array.isArray(info) || info.length < 2) return undefined
  const [lo, hi, fLo, fHi] = info.map((v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0))
  if (!lo) return undefined
  const mm = hi && hi !== lo ? `${trimNum(lo)}-${trimNum(hi)}mm` : `${trimNum(lo)}mm`
  const f = fLo ? ` f/${trimNum(fLo)}${fHi && fHi !== fLo ? `-${trimNum(fHi)}` : ''}` : ''
  const brand = str(make)
  return `${brand ? `${brand} ` : ''}${mm}${f}`
}

export function mapExifr(o: Record<string, unknown>): RawExif {
  const out: RawExif = {
    make: str(o.Make),
    model: str(o.Model),
    lensModel: lensName(o.LensModel) ?? lensName(o.Lens) ?? lensFromInfo(o.LensInfo, o.LensMake),
    focal35: num(o.FocalLengthIn35mmFormat),
    focal: num(o.FocalLength),
    fNumber: num(o.FNumber),
    exposureTime: num(o.ExposureTime),
    iso: num(o.ISO) ?? num(o.ISOSpeedRatings),
    dateTimeOriginal: str(o.DateTimeOriginal),
    subSec: str(o.SubSecTimeOriginal),
  }
  for (const k of Object.keys(out) as (keyof RawExif)[]) if (out[k] === undefined) delete out[k]
  return out
}

/** Same type rules as mapExifr, for parsers that return RawExif-shaped values (CR3). */
export function sanitizeRaw(e: RawExif): RawExif {
  const o = e as Record<keyof RawExif, unknown>
  const out: RawExif = {
    make: str(o.make),
    model: str(o.model),
    lensModel: str(o.lensModel),
    focal35: num(o.focal35),
    focal: num(o.focal),
    fNumber: num(o.fNumber),
    exposureTime: num(o.exposureTime),
    iso: num(o.iso),
    dateTimeOriginal: str(o.dateTimeOriginal),
    subSec: str(o.subSec),
  }
  for (const k of Object.keys(out) as (keyof RawExif)[]) if (out[k] === undefined) delete out[k]
  return out
}

const MEANINGFUL: (keyof RawExif)[] = ['make', 'model', 'fNumber', 'exposureTime', 'iso', 'focal', 'focal35', 'dateTimeOriginal']
const hasData = (e: RawExif) => MEANINGFUL.some((k) => e[k] !== undefined)

const RAF_PREVIEW_BYTES = 256 * 1024
const CR3_HEAD_BYTES = 512 * 1024

async function parseWithExifr(input: Blob): Promise<RawExif | SkipReason> {
  try {
    const o = (await exifr.parse(input, OPTS)) as Record<string, unknown> | undefined
    return o ? mapExifr(o) : 'no-exif'
  } catch (e) {
    return /unknown file format|invalid/i.test(String(e)) ? 'unsupported' : 'read-error'
  }
}

/** Reads the fields we need, touching only the start of the file. */
export async function readExif(file: File, ext: string): Promise<RawExif | SkipReason> {
  let result: RawExif | SkipReason
  try {
    if (ext === 'raf') {
      const loc = findRafJpeg(new DataView(await file.slice(0, 100).arrayBuffer()))
      if (!loc) return 'unsupported'
      result = await parseWithExifr(file.slice(loc.offset, loc.offset + Math.min(loc.length, RAF_PREVIEW_BYTES)))
    } else if (ext === 'cr3') {
      const head = await file.slice(0, CR3_HEAD_BYTES).arrayBuffer()
      const ftyp = new TextDecoder('ascii').decode(new Uint8Array(head, 4, Math.min(4, Math.max(0, head.byteLength - 4))))
      if (ftyp !== 'ftyp') return 'unsupported'
      const raw = extractCr3(head)
      result = raw ? sanitizeRaw(raw) : 'no-exif'
    } else {
      result = await parseWithExifr(file)
    }
  } catch {
    return 'read-error'
  }
  if (typeof result === 'string') return result
  return hasData(result) ? result : 'no-exif'
}
