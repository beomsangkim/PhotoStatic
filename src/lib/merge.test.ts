import { describe, expect, it } from 'vitest'
import { mergeShots } from './merge'
import { rec } from './testing'

const base = { make: 'NIKON CORPORATION', model: 'NIKON Z 6_2', dateTimeOriginal: '2025:03:14 18:22:01' }

describe('mergeShots', () => {
  it('merges a raw+jpg pair from different folders into one shot', () => {
    const shots = mergeShots([rec('DSC_0001.NEF', base, 'RAW'), rec('DSC_0001.JPG', base, 'JPG')])
    expect(shots).toHaveLength(1)
    expect(shots[0].fileCount).toBe(2)
    expect(shots[0].rootFolder).toBe('RAW')
    expect(shots[0].camera).toBe('NIKON Z 6_2')
  })
  it('fills missing fields from the second record', () => {
    const shots = mergeShots([rec('DSC_0001.NEF', base), rec('DSC_0001.JPG', { ...base, lensModel: 'NIKKOR Z 35mm f/1.8 S' })])
    expect(shots[0].lens).toBe('NIKKOR Z 35mm f/1.8 S')
  })
  it('keeps the same file name with different dates as two shots', () => {
    const shots = mergeShots([
      rec('DSC_0001.JPG', base, 'trip1'),
      rec('DSC_0001.JPG', { ...base, dateTimeOriginal: '2026:01:02 09:00:00' }, 'trip2'),
    ])
    expect(shots).toHaveLength(2)
  })
  it('never merges records without a date', () => {
    const shots = mergeShots([rec('IMG_1.JPG', { model: 'X' }, 'a'), rec('IMG_1.HEIC', { model: 'X' }, 'b')])
    expect(shots).toHaveLength(2)
  })
  it('uses subsecond time to keep burst frames apart', () => {
    const shots = mergeShots([rec('A.JPG', { ...base, subSec: '10' }), rec('A.NEF', { ...base, subSec: '10' }), rec('B.JPG', { ...base, subSec: '20' })])
    expect(shots).toHaveLength(2)
  })
  it('falls back to the real focal length and flags it', () => {
    const [s] = mergeShots([rec('A.JPG', { ...base, focal: 23 })])
    expect(s.focal35).toBe(23)
    expect(s.focalIsFallback).toBe(true)
    const [t] = mergeShots([rec('B.JPG', { ...base, focal: 23, focal35: 35 })])
    expect(t.focal35).toBe(35)
    expect(t.focalIsFallback).toBe(false)
  })
  it('derives date parts and unknown lens', () => {
    const [s] = mergeShots([rec('A.JPG', base)])
    expect([s.year, s.month, s.day, s.hour, s.weekday]).toEqual([2025, 3, 14, 18, 4])
    expect(s.lens).toBe('Unknown Lens')
  })
})

describe('mergeShots folders', () => {
  it('keeps every folder a merged shot came from', () => {
    const e = { model: 'Z 6_2', dateTimeOriginal: '2025:03:01 18:00:00' }
    const [s, ...rest] = mergeShots([rec('IMG_1.NEF', e, 'RAW'), rec('IMG_1.JPG', e, 'Export')])
    expect(rest).toHaveLength(0)
    expect(s.folders).toEqual(['RAW', 'Export'])
  })
})
