/** Test helper: builds a minimal TIFF (IFD0 only) and ISO-BMFF boxes. */
type Entry = { tag: number; ascii?: string; short?: number; long?: number; rational?: [number, number] }

export function tiff(entries: Entry[], little = true): Uint8Array {
  const n = entries.length
  const ifdSize = 2 + n * 12 + 4
  const dataStart = 8 + ifdSize
  const buf = new DataView(new ArrayBuffer(dataStart + 1024))
  const u8 = new Uint8Array(buf.buffer)
  u8.set(little ? [0x49, 0x49] : [0x4d, 0x4d], 0)
  buf.setUint16(2, 42, little)
  buf.setUint32(4, 8, little)
  buf.setUint16(8, n, little)
  let dataOff = dataStart
  entries.forEach((e, i) => {
    const p = 10 + i * 12
    buf.setUint16(p, e.tag, little)
    if (e.ascii !== undefined) {
      const bytes = [...new TextEncoder().encode(e.ascii), 0]
      buf.setUint16(p + 2, 2, little)
      buf.setUint32(p + 4, bytes.length, little)
      if (bytes.length <= 4) u8.set(bytes, p + 8)
      else {
        buf.setUint32(p + 8, dataOff, little)
        u8.set(bytes, dataOff)
        dataOff += bytes.length
      }
    } else if (e.short !== undefined) {
      buf.setUint16(p + 2, 3, little)
      buf.setUint32(p + 4, 1, little)
      buf.setUint16(p + 8, e.short, little)
    } else if (e.long !== undefined) {
      buf.setUint16(p + 2, 4, little)
      buf.setUint32(p + 4, 1, little)
      buf.setUint32(p + 8, e.long, little)
    } else if (e.rational) {
      buf.setUint16(p + 2, 5, little)
      buf.setUint32(p + 4, 1, little)
      buf.setUint32(p + 8, dataOff, little)
      buf.setUint32(dataOff, e.rational[0], little)
      buf.setUint32(dataOff + 4, e.rational[1], little)
      dataOff += 8
    }
  })
  return u8.slice(0, dataOff)
}

export function box(type: string, ...payload: Uint8Array[]): Uint8Array {
  const len = 8 + payload.reduce((a, p) => a + p.length, 0)
  const out = new Uint8Array(len)
  new DataView(out.buffer).setUint32(0, len)
  out.set(new TextEncoder().encode(type), 4)
  let o = 8
  for (const p of payload) {
    out.set(p, o)
    o += p.length
  }
  return out
}

export function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0))
  let o = 0
  for (const p of parts) {
    out.set(p, o)
    o += p.length
  }
  return out
}

export const CANON_UUID = new Uint8Array([0x85, 0xc0, 0xb6, 0x87, 0x82, 0x0f, 0x11, 0xe0, 0x81, 0x11, 0xf4, 0xce, 0x46, 0x2b, 0x6a, 0x48])
