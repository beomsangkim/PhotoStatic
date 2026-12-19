import type { FileRecord, InputFile, SkippedFile } from '../types/exif'
import { fileKeyOf } from '../lib/fileKey'

export interface ParserState {
  status: 'idle' | 'parsing' | 'ready'
  records: FileRecord[]
  skipped: SkippedFile[]
  pending: InputFile[]
  progress: { done: number; total: number }
  isSample: boolean
  lastRemoved: { root: string; records: FileRecord[]; skipped: SkippedFile[] } | null
  /** Files of the current run, restored to pending if the worker fails. */
  inFlight: InputFile[]
  error: string | null
}

export type ParserAction =
  | { type: 'queue'; files: InputFile[] }
  | { type: 'unqueueFolder'; root: string }
  | { type: 'start'; files: InputFile[] }
  | { type: 'chunk'; records: FileRecord[]; skipped: SkippedFile[]; done: number; total: number }
  | { type: 'finished' }
  | { type: 'failed' }
  | { type: 'removeFolder'; root: string }
  | { type: 'restoreFolder' }
  | { type: 'loadSample'; records: FileRecord[]; skipped: SkippedFile[] }
  | { type: 'reset' }

export const initialState: ParserState = {
  status: 'idle',
  records: [],
  skipped: [],
  pending: [],
  progress: { done: 0, total: 0 },
  isSample: false,
  lastRemoved: null,
  inFlight: [],
  error: null,
}

const settled = (s: ParserState): ParserState['status'] => (s.records.length || s.skipped.length ? 'ready' : 'idle')

/** Pending files whose key is not already parsed or skipped. */
export function toParse(s: ParserState): InputFile[] {
  const known = new Set([...s.records.map((r) => r.fileKey), ...s.skipped.map((r) => r.fileKey)])
  return s.pending.filter((f) => !known.has(fileKeyOf(f)))
}

export function parserReducer(s: ParserState, a: ParserAction): ParserState {
  switch (a.type) {
    case 'queue': {
      // Real folders replace the sample instead of mixing with it.
      if (s.isSample) s = initialState
      const have = new Set(s.pending.map(fileKeyOf))
      const add = a.files.filter((f) => !have.has(fileKeyOf(f)) && have.add(fileKeyOf(f)))
      return { ...s, pending: [...s.pending, ...add], error: null }
    }
    case 'unqueueFolder':
      return { ...s, pending: s.pending.filter((f) => f.rootFolder !== a.root) }
    case 'start':
      return { ...s, status: 'parsing', inFlight: a.files, pending: [], error: null, progress: { done: 0, total: a.files.length }, isSample: false, lastRemoved: null }
    case 'chunk':
      return { ...s, records: [...s.records, ...a.records], skipped: [...s.skipped, ...a.skipped], progress: { done: a.done, total: a.total } }
    case 'finished':
      return { ...s, status: settled(s), inFlight: [] }
    case 'failed':
      return { ...s, status: settled(s), pending: s.inFlight, inFlight: [], error: '분석 도구를 불러오지 못했습니다. 페이지를 새로고침한 뒤 다시 시도해 주십시오' }
    case 'removeFolder': {
      const next = {
        ...s,
        records: s.records.filter((r) => r.rootFolder !== a.root),
        skipped: s.skipped.filter((r) => r.rootFolder !== a.root),
        lastRemoved: { root: a.root, records: s.records.filter((r) => r.rootFolder === a.root), skipped: s.skipped.filter((r) => r.rootFolder === a.root) },
      }
      return { ...next, status: settled(next) }
    }
    case 'restoreFolder': {
      if (!s.lastRemoved) return s
      const next = { ...s, records: [...s.records, ...s.lastRemoved.records], skipped: [...s.skipped, ...s.lastRemoved.skipped], lastRemoved: null }
      return { ...next, status: settled(next) }
    }
    case 'loadSample':
      return { ...initialState, status: 'ready', records: a.records, skipped: a.skipped, isSample: true }
    case 'reset':
      return initialState
  }
}
