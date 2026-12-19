import { describe, expect, it } from 'vitest'
import { computeStats } from './aggregate'
import { mergeShots } from './merge'
import { generateSample } from './sample'

describe('generateSample', () => {
  it('produces about 1,500 shots across 3 folders and 2 cameras', () => {
    const { records } = generateSample()
    const shots = mergeShots(records)
    expect(shots.length).toBeGreaterThanOrEqual(1400)
    expect(shots.length).toBeLessThanOrEqual(1600)
    expect(new Set(shots.map((s) => s.rootFolder)).size).toBe(3)
    expect(new Set(shots.map((s) => s.camera)).size).toBe(2)
    expect(new Set(shots.map((s) => s.lens)).size).toBe(5)
  })
  it('includes raw+jpg pairs that merge', () => {
    const { records } = generateSample()
    expect(records.length - mergeShots(records).length).toBeGreaterThan(150)
  })
  it('is deterministic for a seed', () => {
    expect(generateSample(42)).toEqual(generateSample(42))
  })
  it('has twelve skipped files across all reasons', () => {
    const { skipped } = generateSample()
    expect(skipped).toHaveLength(12)
    expect(new Set(skipped.map((s) => s.reason)).size).toBe(3)
  })
  it('peaks in the evening and spans two years', () => {
    const s = computeStats(mergeShots(generateSample().records))
    expect(s.peakHour).toBeGreaterThanOrEqual(17)
    expect(s.peakHour).toBeLessThanOrEqual(19)
    expect(s.period).toEqual({ start: '2025.01', end: '2026.12' })
  })
})
