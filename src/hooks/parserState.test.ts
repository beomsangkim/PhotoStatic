import { describe, expect, it } from 'vitest'
import type { InputFile } from '../types/exif'
import { rec } from '../lib/testing'
import { initialState, parserReducer, toParse } from './parserState'

const input = (root: string, name: string): InputFile => {
  const file = new File(['x'], name, { lastModified: 1 })
  return { file, rootFolder: root, relPath: name }
}

describe('parserReducer', () => {
  it('queues files once', () => {
    const a = input('A', 'a.jpg')
    let s = parserReducer(initialState, { type: 'queue', files: [a] })
    s = parserReducer(s, { type: 'queue', files: [a, input('A', 'b.jpg')] })
    expect(s.pending).toHaveLength(2)
  })
  it('parses only files it has not seen', () => {
    const a = input('A', 'a.jpg')
    const known = { ...rec('a.jpg', { model: 'X' }), fileKey: 'A/a.jpg|1|1' }
    const s = { ...initialState, records: [known], pending: [a, input('A', 'b.jpg')] }
    expect(toParse(s).map((f) => f.relPath)).toEqual(['b.jpg'])
  })
  it('starts, accumulates chunks and finishes', () => {
    let s = parserReducer({ ...initialState, pending: [input('A', 'a.jpg')] }, { type: 'start', files: [input('A', 'a.jpg')] })
    expect(s.status).toBe('parsing')
    expect(s.pending).toEqual([])
    s = parserReducer(s, { type: 'chunk', records: [rec('a.jpg', { model: 'X' })], skipped: [], done: 1, total: 1 })
    expect(s.progress).toEqual({ done: 1, total: 1 })
    s = parserReducer(s, { type: 'finished' })
    expect(s.status).toBe('ready')
  })
  it('returns to idle when nothing was read', () => {
    let s = parserReducer(initialState, { type: 'start', files: [input('A', 'a.jpg')] })
    s = parserReducer(s, { type: 'finished' })
    expect(s.status).toBe('idle')
  })
  it('removes a folder and can restore it', () => {
    const s0 = { ...initialState, status: 'ready' as const, records: [rec('a.jpg', {}, 'A'), rec('b.jpg', {}, 'B')], skipped: [{ fileKey: 'k', rootFolder: 'A', relPath: 'x.jpg', reason: 'no-exif' as const }] }
    const s1 = parserReducer(s0, { type: 'removeFolder', root: 'A' })
    expect(s1.records.map((r) => r.rootFolder)).toEqual(['B'])
    expect(s1.skipped).toEqual([])
    expect(s1.lastRemoved?.root).toBe('A')
    const s2 = parserReducer(s1, { type: 'restoreFolder' })
    expect(s2.records).toHaveLength(2)
    expect(s2.skipped).toHaveLength(1)
    expect(s2.lastRemoved).toBeNull()
  })
  it('goes back to idle after removing the last folder', () => {
    const s0 = { ...initialState, status: 'ready' as const, records: [rec('a.jpg', {}, 'A')] }
    expect(parserReducer(s0, { type: 'removeFolder', root: 'A' }).status).toBe('idle')
  })
  it('loads sample data and resets', () => {
    let s = parserReducer(initialState, { type: 'loadSample', records: [rec('a.jpg', {})], skipped: [] })
    expect([s.status, s.isSample]).toEqual(['ready', true])
    s = parserReducer(s, { type: 'reset' })
    expect(s).toEqual(initialState)
  })
  it('drops the sample when real folders come in', () => {
    const sample = parserReducer(initialState, { type: 'loadSample', records: [rec('a.jpg', {})], skipped: [] })
    const s = parserReducer(sample, { type: 'queue', files: [input('Trip', 'b.jpg')] })
    expect([s.records.length, s.isSample, s.pending.length]).toEqual([0, false, 1])
  })
})

describe('parser failure', () => {
  it('restores the queued files and records an error when the worker fails', () => {
    const files = [input('A', 'a.jpg')]
    let s = parserReducer(initialState, { type: 'queue', files })
    s = parserReducer(s, { type: 'start', files })
    s = parserReducer(s, { type: 'failed' })
    expect(s.status).toBe('idle')
    expect(s.pending).toEqual(files)
    expect(s.error).toBeTruthy()
    expect(parserReducer(s, { type: 'start', files: [input('A', 'a.jpg')] }).error).toBeNull()
  })
})
