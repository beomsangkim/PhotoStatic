import type { FileRecord, RawExif, Shot } from '../types/exif'

/** Test helper: a FileRecord with sensible defaults. */
export function rec(name: string, exif: RawExif, rootFolder = 'A'): FileRecord {
  const dot = name.lastIndexOf('.')
  return {
    fileKey: `${rootFolder}/${name}|1|1`,
    rootFolder,
    relPath: name,
    baseName: name.slice(0, dot),
    ext: name.slice(dot + 1).toLowerCase(),
    exif,
  }
}

/** Test helper: a Shot with sensible defaults. */
export function shot(p: Partial<Shot> = {}): Shot {
  return {
    id: Math.random().toString(36),
    rootFolder: 'A',
    camera: 'NIKON Z 6_2',
    lens: 'NIKKOR Z 35mm f/1.8 S',
    focal35: 35,
    focalIsFallback: false,
    fNumber: 2,
    exposureTime: 1 / 250,
    iso: 400,
    year: 2025,
    month: 3,
    day: 14,
    hour: 18,
    weekday: 5,
    fileCount: 1,
    ...p,
    folders: p.folders ?? [p.rootFolder ?? 'A'],
  }
}
