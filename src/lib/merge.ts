import type { FileRecord, RawExif, Shot } from '../types/exif'
import { normalizeCamera, normalizeLens, parseExifDate } from './normalize'

function shotKey(r: FileRecord): string {
  const e = r.exif
  if (!e.dateTimeOriginal) return `file:${r.fileKey}`
  return `${r.baseName.toLowerCase()}|${e.dateTimeOriginal}|${e.subSec ?? ''}|${e.model ?? ''}`
}

/** Fields already set win; empty ones are filled from the later record. */
function fill(into: RawExif, from: RawExif): RawExif {
  const out: RawExif = { ...into }
  for (const k of Object.keys(from) as (keyof RawExif)[]) {
    if (out[k] === undefined || out[k] === '') (out as Record<string, unknown>)[k] = from[k]
  }
  return out
}

function toShot(id: string, folders: string[], e: RawExif, fileCount: number): Shot {
  const d = parseExifDate(e.dateTimeOriginal)
  const focal35 = e.focal35 ?? e.focal ?? null
  return {
    id,
    rootFolder: folders[0],
    folders,
    camera: normalizeCamera(e.make, e.model),
    lens: normalizeLens(e.lensModel),
    focal35,
    focalIsFallback: e.focal35 === undefined && e.focal !== undefined,
    fNumber: e.fNumber ?? null,
    exposureTime: e.exposureTime ?? null,
    iso: e.iso ?? null,
    year: d?.year ?? null,
    month: d?.month ?? null,
    day: d?.day ?? null,
    hour: d?.hour ?? null,
    weekday: d?.weekday ?? null,
    fileCount,
  }
}

/** Groups RAW+JPG (same base name, capture time and model) into one shot, keeping input order. */
export function mergeShots(records: FileRecord[]): Shot[] {
  const groups = new Map<string, { roots: string[]; exif: RawExif; count: number }>()
  for (const r of records) {
    const key = shotKey(r)
    const g = groups.get(key)
    if (g) {
      g.exif = fill(g.exif, r.exif)
      g.count++
      if (!g.roots.includes(r.rootFolder)) g.roots.push(r.rootFolder)
    } else {
      groups.set(key, { roots: [r.rootFolder], exif: r.exif, count: 1 })
    }
  }
  return [...groups].map(([key, g]) => toShot(key, g.roots, g.exif, g.count))
}
