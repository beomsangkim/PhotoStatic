/// <reference lib="webworker" />
import type { FileRecord, InputFile, SkippedFile, WorkerIn, WorkerOut } from '../types/exif'
import { readExif } from './readExif'

const CHUNK = 50
let cancelled = false

const post = (m: WorkerOut) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(m)

export function fileKeyOf(f: InputFile): string {
  return `${f.rootFolder}/${f.relPath}|${f.file.size}|${f.file.lastModified}`
}

async function run(files: InputFile[]) {
  cancelled = false
  for (let i = 0; i < files.length; i += CHUNK) {
    if (cancelled) return post({ type: 'cancelled' })
    const chunk = files.slice(i, i + CHUNK)
    const records: FileRecord[] = []
    const skipped: SkippedFile[] = []
    const results = await Promise.all(
      chunk.map(async (f) => {
        const name = f.relPath.split('/').pop() ?? f.relPath
        const dot = name.lastIndexOf('.')
        const ext = name.slice(dot + 1).toLowerCase()
        return { f, name, dot, ext, r: await readExif(f.file, ext) }
      }),
    )
    for (const { f, name, dot, ext, r } of results) {
      const fileKey = fileKeyOf(f)
      if (typeof r === 'string') skipped.push({ fileKey, rootFolder: f.rootFolder, relPath: f.relPath, reason: r })
      else records.push({ fileKey, rootFolder: f.rootFolder, relPath: f.relPath, baseName: name.slice(0, dot), ext, exif: r })
    }
    post({ type: 'chunk', records, skipped, done: Math.min(i + CHUNK, files.length), total: files.length })
  }
  post({ type: cancelled ? 'cancelled' : 'done' })
}

self.onmessage = (e: MessageEvent<WorkerIn>) => {
  if (e.data.type === 'cancel') cancelled = true
  else void run(e.data.files)
}
