import { describe, expect, it } from 'vitest'
import { applyFilters, computeStats, filterLabel, filterOptions, toCardData } from './aggregate'
import { shot } from './testing'

describe('applyFilters', () => {
  const shots = [
    shot({ rootFolder: 'A', camera: 'C1', year: 2025 }),
    shot({ rootFolder: 'B', camera: 'C2', year: 2026 }),
    shot({ rootFolder: 'A', camera: 'C2', year: null }),
  ]
  it('passes everything with no filters', () => {
    expect(applyFilters(shots, { folder: null, camera: null, year: null })).toHaveLength(3)
  })
  it('combines folder, camera and year', () => {
    expect(applyFilters(shots, { folder: 'A', camera: 'C2', year: null })).toHaveLength(1)
    expect(applyFilters(shots, { folder: null, camera: null, year: 2026 })).toHaveLength(1)
  })
  it("treats 'none' as shots without a date", () => {
    const r = applyFilters(shots, { folder: null, camera: null, year: 'none' })
    expect(r).toHaveLength(1)
    expect(r[0].year).toBeNull()
  })
})

describe('filterOptions', () => {
  const shots = [
    shot({ rootFolder: 'A', camera: 'C1', year: 2025 }),
    shot({ rootFolder: 'A', camera: 'C1', year: 2026 }),
    shot({ rootFolder: 'B', camera: 'C2', year: 2026 }),
    shot({ rootFolder: 'B', camera: 'C2', year: null }),
  ]
  it('counts each list with the other two filters applied', () => {
    const o = filterOptions(shots, { folder: null, camera: 'C1', year: null })
    expect(o.years).toEqual([{ value: 2026, count: 1 }, { value: 2025, count: 1 }, { value: 'none', count: 0 }])
    expect(o.cameras).toEqual([{ value: 'C1', count: 2 }, { value: 'C2', count: 2 }])
    expect(o.folders).toEqual([{ value: 'A', count: 2 }, { value: 'B', count: 0 }])
  })
  it("lists 'none' last when undated shots exist", () => {
    const o = filterOptions(shots, { folder: null, camera: null, year: null })
    expect(o.years.map((y) => y.value)).toEqual([2026, 2025, 'none'])
  })
})

describe('computeStats', () => {
  it('computes focal bins on shots that have a focal length', () => {
    const s = computeStats([shot({ focal35: 24 }), shot({ focal35: 35 }), shot({ focal35: 35 }), shot({ focal35: null })])
    expect(s.focalBins.map((b) => b.pct)).toEqual([33, 67, 0, 0, 0])
    expect(s.topFocal?.label).toBe('28–35mm')
    expect(s.topFocalMm).toEqual({ label: '35mm', count: 2, pct: 67 })
  })
  it('computes ISO median and mean', () => {
    const s = computeStats([100, 200, 400, 3200].map((iso) => shot({ iso })))
    expect(s.iso).toEqual({ median: 300, mean: 975 })
  })
  it('breaks peak-hour and peak-weekday ties toward the earlier one', () => {
    const s = computeStats([shot({ hour: 9, weekday: 3 }), shot({ hour: 18, weekday: 1 })])
    expect(s.peakHour).toBe(9)
    expect(s.peakWeekday).toBe(1)
  })
  it('fills the weekday-hour grid with dated shots', () => {
    const s = computeStats([shot({ hour: 18, weekday: 5 }), shot({ hour: 18, weekday: 5 }), shot({ hour: null, weekday: null })])
    expect(s.heat).toHaveLength(7)
    expect(s.heat[5][18]).toBe(2)
    expect(s.heat.flat().reduce((a, b) => a + b, 0)).toBe(2)
  })
  it('folds lenses past the top five into 기타', () => {
    const s = computeStats(['a', 'a', 'b', 'c', 'd', 'e', 'f', 'g'].map((lens) => shot({ lens })))
    expect(s.lensShares).toHaveLength(6)
    expect(s.lensShares[0]).toEqual({ label: 'a', count: 2, pct: 25 })
    expect(s.lensShares[5]).toEqual({ label: '기타', count: 2, pct: 25 })
  })
  it('excludes Unknown Lens from the top lens unless it is all there is', () => {
    expect(computeStats([shot({ lens: 'Unknown Lens' }), shot({ lens: 'Unknown Lens' }), shot({ lens: 'X' })]).topLens?.label).toBe('X')
    expect(computeStats([shot({ lens: 'Unknown Lens' })]).topLens?.label).toBe('Unknown Lens')
  })
  it('builds aperture and shutter stop distributions', () => {
    const s = computeStats([shot({ fNumber: 1.8, exposureTime: 1 / 320 }), shot({ fNumber: 2, exposureTime: 1 / 250 }), shot({ fNumber: 8, exposureTime: 1 / 60 })])
    expect(s.apertureStops.map((x) => x.count)).toEqual([0, 2, 0, 0, 0, 1, 0, 0])
    expect(s.topApertureStop?.label).toBe('f/2')
    expect(s.shutterStops[2].count).toBe(2)
    expect(s.topShutterStop?.label).toBe('1/250')
  })
  it('counts files and period', () => {
    const s = computeStats([shot({ year: 2026, month: 2, fileCount: 2 }), shot({ year: 2025, month: 11 }), shot({ year: null, month: null })])
    expect(s.files).toBe(4)
    expect(s.period).toEqual({ start: '2025.11', end: '2026.02' })
  })
  it('reports the fallback ratio', () => {
    expect(computeStats([shot({ focalIsFallback: true }), shot()]).focalFallbackRatio).toBe(0.5)
  })
  it('handles no shots at all', () => {
    const s = computeStats([])
    expect(s.shots).toBe(0)
    expect(s.period).toBeNull()
    expect([s.topCamera, s.topLens, s.topFocal, s.topFocalMm, s.iso, s.peakHour]).toEqual([null, null, null, null, null, null])
    expect(s.hours).toEqual(new Array(24).fill(0))
  })
})

describe('camera breakdown', () => {
  const shots = [
    shot({ camera: 'SONY ILCE-7M4', lens: 'FE 35mm F1.8', focal35: 35 }),
    shot({ camera: 'SONY ILCE-7M4', lens: 'FE 35mm F1.8', focal35: 35 }),
    shot({ camera: 'SONY ILCE-7M4', lens: 'FE 85mm F1.8', focal35: 85 }),
    shot({ camera: 'FUJIFILM X100V', lens: 'Unknown Lens', focal35: 35 }),
    shot({ camera: null, lens: 'Unknown Lens' }),
  ]
  it('lists every camera by use with its main known lens and focal length', () => {
    const s = computeStats(shots)
    expect(s.cameras.map((c) => [c.label, c.count, c.pct, c.lens, c.lensPct, c.lensKinds, c.focalMm])).toEqual([
      ['SONY ILCE-7M4', 3, 60, 'FE 35mm F1.8', 67, 2, '35mm'],
      ['FUJIFILM X100V', 1, 20, null, 0, 0, '35mm'],
    ])
  })
  it('counts known lenses, weekdays and shooting days', () => {
    const s = computeStats([...shots, shot({ day: 15, weekday: 6 })])
    expect(s.lensKinds).toBe(3)
    expect(s.weekdays).toEqual([0, 0, 0, 0, 0, 5, 1])
    expect(s.shootingDays).toBe(2)
    expect(s.daily?.end).toBe('2025-03-15')
  })
})

describe('toCardData', () => {
  it('carries up to three cameras and folds the rest into OTHER', () => {
    const cams = ['A', 'A', 'A', 'B', 'B', 'C', 'D', 'E']
    const c = toCardData(computeStats(cams.map((camera) => shot({ camera }))), null, 'dark')
    expect(c.v).toBe(2)
    expect(c.cameraCount).toBe(5)
    expect(c.cameras).toEqual([
      { label: 'A', pct: 38 },
      { label: 'B', pct: 25 },
      { label: 'C', pct: 13 },
      { label: 'OTHER', pct: 25 },
    ])
  })
  it('scales hour and weekday shapes to 0–60 and packs the daily levels', () => {
    const c = toCardData(computeStats([shot({ hour: 18 }), shot({ hour: 18 }), shot({ hour: 9 })]), null, 'dark')
    expect(c.hours[18]).toBe(60)
    expect(c.hours[9]).toBe(30)
    expect(c.hours).toHaveLength(24)
    expect(c.weekdays).toHaveLength(7)
    expect(c.aperture).toHaveLength(8)
    expect(c.daily?.end).toBe('2025-03-14')
    expect(c.daily?.levels).toHaveLength(186)
    expect([c.days, c.iso, c.shutter, c.peakWeekday]).toEqual([1, 400, '1/250', 5])
  })
  it('takes the top four non-empty focal bins', () => {
    const s = computeStats([shot({ focal35: 35 }), shot({ focal35: 35 }), shot({ focal35: 50 }), shot({ focal35: 24 }), shot({ focal35: 200 })])
    expect(toCardData(s, null, 'dark').focalTop.map((f) => f.label)).toEqual(['28–35mm', '~24mm', '50mm', '100mm+'])
  })
  it('renders missing data as nulls and empty shapes', () => {
    const s = computeStats([shot({ year: null, month: null, day: null, hour: null, weekday: null, lens: 'Unknown Lens', focal35: null, camera: null, iso: null, exposureTime: null })])
    const c = toCardData(s, null, 'light')
    expect([c.period, c.peakHour, c.daily, c.iso, c.shutter, c.cameraCount]).toEqual([null, null, null, null, null, 0])
    expect(c.cameras).toEqual([])
    expect(c.focalTop).toEqual([])
    expect(c.hours.every((h) => h === 0)).toBe(true)
  })
})

describe('filterLabel', () => {
  it('joins active filters', () => {
    expect(filterLabel({ folder: '2025_Japan', camera: 'NIKON Z 6_2', year: 2025 })).toBe('2025_JAPAN · NIKON Z 6_2 · 2025')
    expect(filterLabel({ folder: null, camera: null, year: 'none' })).toBe('NO DATE')
    expect(filterLabel({ folder: null, camera: null, year: null })).toBeNull()
  })
})

describe('pruneFilters', () => {
  it('clears filter values that are no longer offered', async () => {
    const { pruneFilters } = await import('./aggregate')
    const opts = { folders: [{ value: 'A', count: 1 }], cameras: [{ value: 'NIKON Z 6_2', count: 1 }], years: [{ value: 2025 as number | 'none', count: 1 }] }
    expect(pruneFilters({ folder: 'B', camera: 'FUJIFILM X100V', year: 2024 }, opts)).toEqual({ folder: null, camera: null, year: null })
    const keep = { folder: 'A', camera: 'NIKON Z 6_2', year: 2025 }
    expect(pruneFilters(keep, opts)).toBe(keep)
  })
})

describe('shots from several folders', () => {
  const shots = [shot({ rootFolder: 'RAW', folders: ['RAW', 'Export'] }), shot({ rootFolder: 'RAW', folders: ['RAW'] })]
  it('match a filter on any of their folders', () => {
    expect(applyFilters(shots, { folder: 'Export', camera: null, year: null })).toHaveLength(1)
  })
  it('list every folder as an option', () => {
    expect(filterOptions(shots, { folder: null, camera: null, year: null }).folders).toEqual([
      { value: 'RAW', count: 2 },
      { value: 'Export', count: 1 },
    ])
  })
})

describe('toCardData share-link limits', () => {
  it('clips long labels so the share link still decodes', async () => {
    const { decodeCard, encodeCard } = await import('./shareLink')
    const camera = 'C'.repeat(200)
    const label = filterLabel({ folder: 'F'.repeat(150), camera, year: 2025 })
    const c = toCardData(computeStats([shot({ camera, lens: 'L'.repeat(200) })]), label, 'dark')
    expect(c.filterLabel!.length).toBeLessThanOrEqual(120)
    expect(c.filterLabel!.endsWith('…')).toBe(true)
    expect(decodeCard(encodeCard(c))).toEqual(c)
  })
})
