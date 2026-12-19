import { useCallback, useEffect, useReducer, useRef } from 'react'
import type { FileRecord, InputFile, SkippedFile, WorkerIn, WorkerOut } from '../types/exif'
import { initialState, parserReducer, toParse } from './parserState'

export function useExifParser() {
  const [state, dispatch] = useReducer(parserReducer, initialState)
  const worker = useRef<Worker | null>(null)
  const stateRef = useRef(state)
  stateRef.current = state

  const stop = () => {
    worker.current?.terminate()
    worker.current = null
  }
  useEffect(() => stop, [])

  const run = useCallback((files: InputFile[]) => {
    stop()
    dispatch({ type: 'start', files })
    if (!files.length) return dispatch({ type: 'finished' })
    let w: Worker
    try {
      w = new Worker(new URL('../worker/exif.worker.ts', import.meta.url), { type: 'module' })
    } catch {
      return dispatch({ type: 'failed' })
    }
    worker.current = w
    w.onmessage = (e: MessageEvent<WorkerOut>) => {
      const m = e.data
      if (m.type === 'chunk') dispatch({ type: 'chunk', records: m.records, skipped: m.skipped, done: m.done, total: m.total })
      else {
        dispatch({ type: 'finished' })
        stop()
      }
    }
    w.onerror = () => {
      dispatch({ type: 'failed' })
      stop()
    }
    w.postMessage({ type: 'start', files } satisfies WorkerIn)
  }, [])

  return {
    ...state,
    queue: useCallback((files: InputFile[]) => dispatch({ type: 'queue', files }), []),
    unqueueFolder: useCallback((root: string) => dispatch({ type: 'unqueueFolder', root }), []),
    /** Parses queued files that are not known yet. */
    start: useCallback(() => run(toParse(stateRef.current)), [run]),
    /** Queues and parses immediately (used for "폴더 추가" on the dashboard). */
    add: useCallback(
      (files: InputFile[]) => {
        // A sample on screen is dropped first so real photos never mix with it.
        if (stateRef.current.isSample) dispatch({ type: 'reset' })
        const s = parserReducer(stateRef.current, { type: 'queue', files })
        run(toParse(s))
      },
      [run],
    ),
    cancel: useCallback(() => worker.current?.postMessage({ type: 'cancel' } satisfies WorkerIn), []),
    removeFolder: useCallback((root: string) => dispatch({ type: 'removeFolder', root }), []),
    restoreFolder: useCallback(() => dispatch({ type: 'restoreFolder' }), []),
    loadSample: useCallback((d: { records: FileRecord[]; skipped: SkippedFile[] }) => dispatch({ type: 'loadSample', ...d }), []),
    reset: useCallback(() => {
      stop()
      dispatch({ type: 'reset' })
    }, []),
  }
}

export type ExifParser = ReturnType<typeof useExifParser>
