import { describe, expect, it } from 'vitest'
import { stripPrivateUrl } from './analytics'

describe('stripPrivateUrl', () => {
  it('drops the #c= card data and any query from page views', () => {
    expect(stripPrivateUrl({ type: 'pageview', url: 'https://photostatic.vercel.app/?x=1#c=abc123' })).toEqual({
      type: 'pageview',
      url: 'https://photostatic.vercel.app/',
    })
  })

  it('keeps the path', () => {
    expect(stripPrivateUrl({ type: 'event', url: 'https://photostatic.vercel.app/a/b#c=z' }).url).toBe('https://photostatic.vercel.app/a/b')
  })

  it('leaves a URL that has nothing private unchanged', () => {
    expect(stripPrivateUrl({ type: 'pageview', url: 'https://photostatic.vercel.app/' }).url).toBe('https://photostatic.vercel.app/')
  })
})
