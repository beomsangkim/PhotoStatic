import { describe, expect, it } from 'vitest'
import { normalizeCamera, normalizeLens, parseExifDate } from './normalize'

describe('normalizeCamera', () => {
  it('drops a make the model already repeats', () => {
    expect(normalizeCamera('NIKON CORPORATION', 'NIKON Z 6_2')).toBe('NIKON Z 6_2')
    expect(normalizeCamera('Canon', 'Canon EOS R6')).toBe('Canon EOS R6')
  })
  it('joins make and model otherwise, without corporate suffixes', () => {
    expect(normalizeCamera('SONY', 'ILCE-7M4')).toBe('SONY ILCE-7M4')
    expect(normalizeCamera('FUJIFILM', 'X-T5')).toBe('FUJIFILM X-T5')
    expect(normalizeCamera('OLYMPUS IMAGING CORP.', 'E-M5')).toBe('OLYMPUS E-M5')
    expect(normalizeCamera('Apple', 'iPhone 15 Pro')).toBe('Apple iPhone 15 Pro')
  })
  it('collapses whitespace and handles missing parts', () => {
    expect(normalizeCamera('  NIKON  ', '  Z  8 ')).toBe('NIKON Z 8')
    expect(normalizeCamera(undefined, 'X100V')).toBe('X100V')
    expect(normalizeCamera(undefined, undefined)).toBeNull()
  })
})

describe('normalizeLens', () => {
  it('treats empty and placeholder values as unknown', () => {
    expect(normalizeLens('')).toBe('Unknown Lens')
    expect(normalizeLens(undefined)).toBe('Unknown Lens')
    expect(normalizeLens('----')).toBe('Unknown Lens')
    expect(normalizeLens('0.0 mm f/0.0')).toBe('Unknown Lens')
  })
  it('trims real names', () => {
    expect(normalizeLens(' NIKKOR Z 35mm f/1.8 S ')).toBe('NIKKOR Z 35mm f/1.8 S')
  })
})

describe('parseExifDate', () => {
  it('reads year, month, day, hour and weekday without time zones', () => {
    expect(parseExifDate('2025:03:14 18:22:01')).toEqual({ year: 2025, month: 3, day: 14, hour: 18, weekday: 4 })
    expect(parseExifDate('2025:03:15 10:00:00')).toEqual({ year: 2025, month: 3, day: 15, hour: 10, weekday: 5 })
    expect(parseExifDate('2025:03:16 23:59:59')).toEqual({ year: 2025, month: 3, day: 16, hour: 23, weekday: 6 })
  })
  it('rejects empty and zeroed dates', () => {
    expect(parseExifDate('0000:00:00 00:00:00')).toBeNull()
    expect(parseExifDate('')).toBeNull()
    expect(parseExifDate(undefined)).toBeNull()
    expect(parseExifDate('garbage')).toBeNull()
  })
})

describe('control characters', () => {
  it('strips control and bidi-override characters from EXIF strings', () => {
    expect(normalizeCamera('NIK\u0000ON', 'Z\u202e 8\u0007')).toBe('NIKON Z 8')
    expect(normalizeLens('35mm\u2066 f/1.8')).toBe('35mm f/1.8')
  })
})
