import type { InputFile } from '../types/exif'

export function fileKeyOf(f: InputFile): string {
  return `${f.rootFolder}/${f.relPath}|${f.file.size}|${f.file.lastModified}`
}
