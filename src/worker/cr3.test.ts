import { describe, expect, it } from 'vitest'
import { extractCr3 } from './cr3'
import { CANON_UUID, box, concat, tiff } from './tiffBuilder'

function cr3(little: boolean): ArrayBuffer {
  const cmt1 = tiff([{ tag: 0x010f, ascii: 'Canon' }, { tag: 0x0110, ascii: 'Canon EOS R6' }], little)
  const cmt2 = tiff(
    [
      { tag: 0x829a, rational: [1, 250] },
      { tag: 0x829d, rational: [18, 10] },
      { tag: 0x8827, short: 800 },
      { tag: 0x9003, ascii: '2025:03:14 18:22:01' },
      { tag: 0x920a, rational: [35, 1] },
      { tag: 0xa434, ascii: 'RF35mm F1.8 MACRO IS STM' },
    ],
    little,
  )
  const uuid = box('uuid', CANON_UUID, box('CNCV', new Uint8Array(4)), box('CMT1', cmt1), box('CMT2', cmt2))
  return concat(box('ftyp', new TextEncoder().encode('crx '), new Uint8Array(4)), box('moov', uuid)).buffer as ArrayBuffer
}

describe('extractCr3', () => {
  it('reads make, model and exposure from CMT1/CMT2 (little endian)', () => {
    expect(extractCr3(cr3(true))).toEqual({
      make: 'Canon',
      model: 'Canon EOS R6',
      exposureTime: 1 / 250,
      fNumber: 1.8,
      iso: 800,
      dateTimeOriginal: '2025:03:14 18:22:01',
      focal: 35,
      lensModel: 'RF35mm F1.8 MACRO IS STM',
    })
  })
  it('reads big-endian TIFF blocks too', () => {
    expect(extractCr3(cr3(false))?.model).toBe('Canon EOS R6')
  })
  it('returns null without a moov box', () => {
    expect(extractCr3(box('ftyp', new TextEncoder().encode('crx ')).buffer as ArrayBuffer)).toBeNull()
  })
})
