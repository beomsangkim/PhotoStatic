import { describe, expect, it } from 'vitest'
import { findRafJpeg } from './raf'

function header(magic: string, offset: number, length: number): DataView {
  const v = new DataView(new ArrayBuffer(100))
  new Uint8Array(v.buffer).set(new TextEncoder().encode(magic), 0)
  v.setUint32(84, offset)
  v.setUint32(88, length)
  return v
}

describe('findRafJpeg', () => {
  it('reads the embedded jpeg offset and length (big endian)', () => {
    expect(findRafJpeg(header('FUJIFILMCCD-RAW 0201FF383501', 4096, 8192))).toEqual({ offset: 4096, length: 8192 })
  })
  it('rejects other files', () => {
    expect(findRafJpeg(header('NOTAFUJIFILE....', 4096, 8192))).toBeNull()
  })
  it('rejects a zero offset', () => {
    expect(findRafJpeg(header('FUJIFILMCCD-RAW 0201', 0, 10))).toBeNull()
  })
})
