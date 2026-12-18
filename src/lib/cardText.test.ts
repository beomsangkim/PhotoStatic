import { describe, expect, it } from 'vitest'
import { fitFontSize, pngFileName } from './cardText'

describe('pngFileName', () => {
  it('uses the local date as YYYYMMDD', () => {
    expect(pngFileName(new Date(2026, 0, 5, 23, 59))).toBe('exif-log-20260105.png')
  })
})

describe('fitFontSize', () => {
  it('keeps the base size when the text fits', () => {
    expect(fitFontSize('NIKON Z 6_2', 60, 872)).toBe(60)
  })
  it('shrinks long text to fit the width at 0.6em per character', () => {
    const s = 'SIGMA 24-70mm F2.8 DG DN | Art 019'
    const size = fitFontSize(s, 52, 872)
    expect(size).toBeLessThan(52)
    expect(s.length * 0.6 * size).toBeLessThanOrEqual(872)
  })
  it('never goes below the floor', () => {
    expect(fitFontSize('x'.repeat(200), 52, 872, 28)).toBe(28)
  })
})
