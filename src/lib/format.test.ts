import { describe, expect, it } from 'vitest'
import { formatHourRange, formatInt, formatPeriod, formatYm } from './format'

describe('format', () => {
  it('formats integers with thousands separators', () => {
    expect(formatInt(1240)).toBe('1,240')
    expect(formatInt(7)).toBe('7')
  })
  it('formats an hour as a one-hour range', () => {
    expect(formatHourRange(18)).toBe('18:00–19:00')
    expect(formatHourRange(0)).toBe('00:00–01:00')
    expect(formatHourRange(23)).toBe('23:00–24:00')
  })
  it('formats a period', () => {
    expect(formatPeriod({ start: '2025.01', end: '2026.12' })).toBe('2025.01 — 2026.12')
    expect(formatPeriod({ start: '2025.03', end: '2025.03' })).toBe('2025.03')
    expect(formatPeriod(null)).toBeNull()
  })
  it('formats year and month', () => {
    expect(formatYm(2025, 1)).toBe('2025.01')
  })
})
