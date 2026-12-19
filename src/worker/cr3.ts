import type { RawExif } from '../types/exif'

const CANON_UUID = '85c0b687820f11e08111f4ce462b6a48'

type TagValue = number | string

/** Reads IFD0 of a TIFF block: ASCII, SHORT, LONG and RATIONAL values only. */
export function readTiffTags(view: DataView, start: number, len: number): Map<number, TagValue> {
  const tags = new Map<number, TagValue>()
  const end = start + len
  if (len < 8) return tags
  const order = view.getUint16(start)
  const le = order === 0x4949
  if (!le && order !== 0x4d4d) return tags
  const ifd = start + view.getUint32(start + 4, le)
  if (ifd + 2 > end) return tags
  const count = view.getUint16(ifd, le)
  for (let i = 0; i < count; i++) {
    const p = ifd + 2 + i * 12
    if (p + 12 > end) break
    const tag = view.getUint16(p, le)
    const type = view.getUint16(p + 2, le)
    const n = view.getUint32(p + 4, le)
    if (type === 2) {
      const at = n <= 4 ? p + 8 : start + view.getUint32(p + 8, le)
      if (at + n > end) continue
      const bytes = new Uint8Array(view.buffer, view.byteOffset + at, n)
      const z = bytes.indexOf(0)
      tags.set(tag, new TextDecoder().decode(z >= 0 ? bytes.subarray(0, z) : bytes).trim())
    } else if (type === 3) {
      tags.set(tag, view.getUint16(p + 8, le))
    } else if (type === 4) {
      tags.set(tag, view.getUint32(p + 8, le))
    } else if (type === 5) {
      const at = start + view.getUint32(p + 8, le)
      if (at + 8 > end) continue
      const den = view.getUint32(at + 4, le)
      if (den) tags.set(tag, view.getUint32(at, le) / den)
    }
  }
  return tags
}

interface Box {
  type: string
  start: number
  size: number
  body: number
}

function* boxes(view: DataView, from: number, to: number): Generator<Box> {
  let p = from
  while (p + 8 <= to) {
    let size = view.getUint32(p)
    const type = String.fromCharCode(...new Uint8Array(view.buffer, view.byteOffset + p + 4, 4))
    let body = p + 8
    if (size === 1 && p + 16 <= to) {
      size = Number(view.getBigUint64(p + 8))
      body = p + 16
    } else if (size === 0) size = to - p
    if (size < 8) return
    yield { type, start: p, size, body }
    p += size
  }
}

const hex = (view: DataView, at: number, n: number) =>
  [...new Uint8Array(view.buffer, view.byteOffset + at, n)].map((b) => b.toString(16).padStart(2, '0')).join('')

/** Reads Canon CR3 metadata from the CMT1/CMT2 TIFF blocks inside moov/uuid. Pass the file's first ~512KB. */
export function extractCr3(buf: ArrayBuffer): RawExif | null {
  const view = new DataView(buf)
  const top = [...boxes(view, 0, buf.byteLength)].find((b) => b.type === 'moov')
  if (!top) return null
  const moovEnd = Math.min(top.start + top.size, buf.byteLength)
  const uuid = [...boxes(view, top.body, moovEnd)].find((b) => b.type === 'uuid' && b.body + 16 <= moovEnd && hex(view, b.body, 16) === CANON_UUID)
  if (!uuid) return null
  const uuidEnd = Math.min(uuid.start + uuid.size, buf.byteLength)
  const out: RawExif = {}
  for (const b of boxes(view, uuid.body + 16, uuidEnd)) {
    const len = Math.min(b.start + b.size, buf.byteLength) - b.body
    if (b.type === 'CMT1') {
      const t = readTiffTags(view, b.body, len)
      out.make = t.get(0x010f) as string | undefined
      out.model = t.get(0x0110) as string | undefined
    } else if (b.type === 'CMT2') {
      const t = readTiffTags(view, b.body, len)
      out.exposureTime = t.get(0x829a) as number | undefined
      out.fNumber = t.get(0x829d) as number | undefined
      out.iso = t.get(0x8827) as number | undefined
      out.dateTimeOriginal = t.get(0x9003) as string | undefined
      out.subSec = t.get(0x9291) as string | undefined
      out.focal = t.get(0x920a) as number | undefined
      out.focal35 = t.get(0xa405) as number | undefined
      out.lensModel = t.get(0xa434) as string | undefined
    }
  }
  for (const k of Object.keys(out) as (keyof RawExif)[]) if (out[k] === undefined) delete out[k]
  return Object.keys(out).length ? out : null
}
