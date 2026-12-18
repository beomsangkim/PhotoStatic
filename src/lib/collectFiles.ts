import type { InputFile } from '../types/exif'

export const SUPPORTED_EXT = new Set(['jpg', 'jpeg', 'heic', 'heif', 'tif', 'tiff', 'nef', 'arw', 'cr2', 'cr3', 'raf', 'dng'])
export const LOOSE_ROOT = '(폴더 밖 파일)'

export function isSupported(name: string): boolean {
  const dot = name.lastIndexOf('.')
  return dot > 0 && SUPPORTED_EXT.has(name.slice(dot + 1).toLowerCase())
}

/** The subset of FileSystemEntry this module uses. */
export interface FileSystemEntryLike {
  isFile: boolean
  isDirectory: boolean
  name: string
  file?: (cb: (f: File) => void, err?: (e: unknown) => void) => void
  createReader?: () => { readEntries: (cb: (entries: FileSystemEntryLike[]) => void, err?: (e: unknown) => void) => void }
}

const fileOf = (e: FileSystemEntryLike) => new Promise<File>((res, rej) => e.file!(res, rej))

/** readEntries returns at most ~100 entries per call; keep calling until it returns none. */
async function readAll(dir: FileSystemEntryLike): Promise<FileSystemEntryLike[]> {
  const reader = dir.createReader!()
  const all: FileSystemEntryLike[] = []
  for (;;) {
    const batch = await new Promise<FileSystemEntryLike[]>((res, rej) => reader.readEntries(res, rej))
    if (!batch.length) return all
    all.push(...batch)
  }
}

async function walk(entry: FileSystemEntryLike, root: string, prefix: string, out: InputFile[]) {
  if (entry.isFile) {
    if (isSupported(entry.name)) out.push({ file: await fileOf(entry), rootFolder: root, relPath: prefix + entry.name })
  } else if (entry.isDirectory) {
    for (const child of await readAll(entry)) await walk(child, root, `${prefix}${entry.name}/`, out)
  }
}

/** Collects supported files from dropped entries; each dropped folder becomes a root folder. */
export async function collectFromEntries(entries: FileSystemEntryLike[]): Promise<InputFile[]> {
  const out: InputFile[] = []
  for (const e of entries) {
    if (e.isDirectory) for (const child of await readAll(e)) await walk(child, e.name, '', out)
    else await walk(e, LOOSE_ROOT, '', out)
  }
  return out
}

/** Collects supported files from an <input webkitdirectory> selection. */
export function collectFromInput(files: FileList | File[]): InputFile[] {
  return Array.from(files).flatMap((file) => {
    if (!isSupported(file.name)) return []
    const parts = (file.webkitRelativePath || file.name).split('/')
    if (parts.length === 1) return [{ file, rootFolder: LOOSE_ROOT, relPath: parts[0] }]
    return [{ file, rootFolder: parts[0], relPath: parts.slice(1).join('/') }]
  })
}
