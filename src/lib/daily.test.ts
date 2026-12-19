import { describe, expect, it } from 'vitest'
import { shot } from './testing'
import { DAILY_CELLS, dailyWindow, packLevels, toLevels, unpackLevels, windowStart } from './daily'

describe('dailyWindow', () => {
  it('ends on the last shooting day and lays days out as Monday-first week columns', () => {
    // 2025-03-14 is a Friday (weekday 4); 2025-03-10 is the Monday of that week.
    const w = dailyWindow([shot({ year: 2025, month: 3, day: 14 }), shot({ year: 2025, month: 3, day: 14 }), shot({ year: 2025, month: 3, day: 10 })])!
    expect(w.end).toBe('2025-03-14')
    expect(w.counts).toHaveLength(DAILY_CELLS)
    const lastCol = (DAILY_CELLS / 7 - 1) * 7
    expect(w.counts[lastCol + 4]).toBe(2)
    expect(w.counts[lastCol]).toBe(1)
    expect(w.counts.reduce((a, b) => a + b, 0)).toBe(3)
  })
  it('drops days older than 53 weeks and shots without a date', () => {
    const w = dailyWindow([shot({ year: 2025, month: 3, day: 14 }), shot({ year: 2023, month: 1, day: 1 }), shot({ year: null, month: null, day: null })])!
    expect(w.counts.reduce((a, b) => a + b, 0)).toBe(1)
  })
  it('is null without dated shots', () => {
    expect(dailyWindow([shot({ year: null, month: null, day: null })])).toBeNull()
  })
  it('starts on the Monday 52 weeks before the last week', () => {
    expect(windowStart('2025-03-14')).toBe('2024-03-11')
  })
})

describe('levels', () => {
  it('maps counts to 0–4 with the busiest day at 4 and any shot at least 1', () => {
    expect(toLevels([0, 1, 4, 9, 16, 100])).toEqual([0, 1, 1, 2, 2, 4])
    expect(toLevels([0, 0])).toEqual([0, 0])
  })
  it('packs two levels per url-safe character and back', () => {
    const lv = Array.from({ length: DAILY_CELLS }, (_, i) => (i * 7) % 5)
    const s = packLevels(lv)
    expect(s).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(s).toHaveLength(Math.ceil(DAILY_CELLS / 2))
    expect(unpackLevels(s)).toEqual(lv)
  })
  it('rejects a malformed packed string', () => {
    expect(unpackLevels('!!')).toBeNull()
    expect(unpackLevels('A')).toBeNull()
  })
})
