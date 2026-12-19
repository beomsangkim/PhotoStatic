import { describe, expect, it } from 'vitest'
import { initialTheme } from './useTheme'

describe('initialTheme', () => {
  it('defaults to light and honours a saved dark choice', () => {
    expect(initialTheme(null)).toBe('light')
    expect(initialTheme('garbage')).toBe('light')
    expect(initialTheme('dark')).toBe('dark')
  })
})
