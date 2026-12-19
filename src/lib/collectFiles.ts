import type { InputFile } from '../types/exif'

export const SUPPORTED_EXT = new Set(['jpg', 'jpeg', 'heic', 'heif', 'tif', 'tiff', 'nef', 'arw', 'cr2', 'cr3', 'raf', 'dng'])
export const LOOSE_ROOT = '(폴더 밖 파일)'
/** Group name for photos picked one by one (the phone photo picker). */
export const PICKED_ROOT = '선택한 사진'

/** Phones and tablets, whose browsers cannot pick a folder. iPadOS reports a Mac user agent, so touch decides there. */
export function isMobileDevice(ua: string, maxTouchPoints: number): boolean {
  return /iPhone|iPad|iPod|Android|Mobile/i.test(ua) || (/Macintosh/.test(ua) && maxTouchPoints > 1)
}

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

/** Collects supported files from a file input; files without a folder path go under looseRoot. */
export function collectFromInput(files: FileList | File[], looseRoot = LOOSE_ROOT): InputFile[] {
  return Array.from(files).flatMap((file) => {
    if (!isSupported(file.name)) return []
    const parts = (file.webkitRelativePath || file.name).split('/')
    if (parts.length === 1) return [{ file, rootFolder: looseRoot, relPath: parts[0] }]
    return [{ file, rootFolder: parts[0], relPath: parts.slice(1).join('/') }]
  })
}

export interface SubfolderOptions {
  parent: string
  /** First-level subfolders that hold photos, sorted by name. */
  subs: { name: string; count: number }[]
  /** Photos sitting directly in the parent folder. */
  loose: number
}

/** When one folder holding two or more photo subfolders was added, lists them so the user can pick. */
export function subfolderOptions(files: InputFile[]): SubfolderOptions | null {
  if (!files.length) return null
  const parent = files[0].rootFolder
  if (parent === LOOSE_ROOT || files.some((f) => f.rootFolder !== parent)) return null
  const counts = new Map<string, number>()
  let loose = 0
  for (const f of files) {
    const i = f.relPath.indexOf('/')
    if (i < 0) loose++
    else counts.set(f.relPath.slice(0, i), (counts.get(f.relPath.slice(0, i)) ?? 0) + 1)
  }
  if (counts.size < 2) return null
  const subs = [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name))
  return { parent, subs, loose }
}

/** Makes each kept subfolder its own folder; photos directly in the parent stay under it if keepLoose. */
export function splitBySubfolder(files: InputFile[], keep: string[], keepLoose: boolean): InputFile[] {
  const kept = new Set(keep)
  return files.flatMap((f) => {
    const i = f.relPath.indexOf('/')
    if (i < 0) return keepLoose ? [f] : []
    const sub = f.relPath.slice(0, i)
    return kept.has(sub) ? [{ file: f.file, rootFolder: sub, relPath: f.relPath.slice(i + 1) }] : []
  })
}
