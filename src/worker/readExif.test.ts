import { describe, expect, it } from 'vitest'
import { mapExifr, readExif } from './readExif'
import { concat, tiff } from './tiffBuilder'

function jpeg(withExif: boolean): File {
  const parts: Uint8Array[] = [new Uint8Array([0xff, 0xd8])]
  if (withExif) {
    const t = tiff([{ tag: 0x010f, ascii: 'NIKON CORPORATION' }, { tag: 0x0110, ascii: 'NIKON Z 6_2' }])
    const payload = concat(new TextEncoder().encode('Exif\0\0'), t)
    const len = payload.length + 2
    parts.push(new Uint8Array([0xff, 0xe1, len >> 8, len & 0xff]), payload)
  }
  parts.push(new Uint8Array([0xff, 0xda, 0, 2]), new Uint8Array(64), new Uint8Array([0xff, 0xd9]))
  return new File([concat(...parts).buffer as ArrayBuffer], 'a.jpg')
}

describe('mapExifr', () => {
  it('maps exifr keys to RawExif', () => {
    expect(
      mapExifr({
        Make: 'Canon', Model: 'EOS R6', LensModel: 'RF35', FocalLengthIn35mmFormat: 35, FocalLength: 35,
        FNumber: 1.8, ExposureTime: 0.004, ISO: 800, DateTimeOriginal: '2025:03:14 18:22:01', SubSecTimeOriginal: '12',
      }),
    ).toEqual({
      make: 'Canon', model: 'EOS R6', lensModel: 'RF35', focal35: 35, focal: 35, fNumber: 1.8, exposureTime: 0.004,
      iso: 800, dateTimeOriginal: '2025:03:14 18:22:01', subSec: '12',
    })
  })
  it('accepts ISOSpeedRatings arrays and drops junk', () => {
    expect(mapExifr({ ISOSpeedRatings: [400, 0], FNumber: 0, Make: '' })).toEqual({ iso: 400 })
  })
})

describe('readExif', () => {
  it('reads make and model from a jpeg', async () => {
    expect(await readExif(jpeg(true), 'jpg')).toMatchObject({ make: 'NIKON CORPORATION', model: 'NIKON Z 6_2' })
  })
  it('reports a jpeg without exif', async () => {
    expect(await readExif(jpeg(false), 'jpg')).toBe('no-exif')
  })
  it('reports a file that is not what its extension says', async () => {
    expect(await readExif(new File([new Uint8Array(200).fill(7)], 'x.jpg'), 'jpg')).toBe('unsupported')
    expect(await readExif(new File([new Uint8Array(200).fill(7)], 'x.raf'), 'raf')).toBe('unsupported')
    expect(await readExif(new File([new Uint8Array(200).fill(7)], 'x.cr3'), 'cr3')).toBe('unsupported')
  })
})

describe('sanitizeRaw', () => {
  it('drops zero/non-finite numbers and mistyped values from parser output', async () => {
    const { sanitizeRaw } = await import('./readExif')
    expect(sanitizeRaw({ make: 3 as unknown as string, model: ' Canon EOS R6 ', focal: 0, fNumber: 0, iso: NaN, lensModel: 5 as unknown as string, exposureTime: 0.004 })).toEqual({
      model: 'Canon EOS R6',
      exposureTime: 0.004,
    })
  })
})
