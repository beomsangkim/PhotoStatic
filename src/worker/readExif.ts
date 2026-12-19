import exifr from 'exifr'
import type { RawExif, SkipReason } from '../types/exif'
import { extractCr3 } from './cr3'
import { findRafJpeg } from './raf'

const PICK = [
  'Make', 'Model', 'LensModel', 'FocalLengthIn35mmFormat', 'FocalLength', 'FNumber',
  'ExposureTime', 'ISO', 'ISOSpeedRatings', 'DateTimeOriginal', 'SubSecTimeOriginal',
]
const OPTS = { pick: PICK, reviveValues: false, translateValues: false, mergeOutput: true }

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const num = (v: unknown) => {
  const n = Array.isArray(v) ? v[0] : v
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : undefined
}

export function mapExifr(o: Record<string, unknown>): RawExif {
  const out: RawExif = {
    make: str(o.Make),
    model: str(o.Model),
    lensModel: str(o.LensModel),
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
