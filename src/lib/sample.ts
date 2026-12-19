import type { FileRecord, RawExif, SkipReason, SkippedFile } from '../types/exif'

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Rnd = () => number
const pick = <T>(r: Rnd, items: readonly T[]) => items[Math.floor(r() * items.length)]
function weighted<T>(r: Rnd, items: readonly (readonly [T, number])[]): T {
  const total = items.reduce((a, [, w]) => a + w, 0)
  let x = r() * total
  for (const [v, w] of items) if ((x -= w) < 0) return v
  return items[items.length - 1][0]
}
const pad = (n: number, w = 2) => String(n).padStart(w, '0')

const NIKON = { make: 'NIKON CORPORATION', model: 'NIKON Z 6_2' }
const FUJI = { make: 'FUJIFILM', model: 'X100V' }
const LENSES = [
  { name: 'NIKKOR Z 35mm f/1.8 S', focal: [35], f: [[1.8, 6], [2.8, 2], [4, 2], [5.6, 1], [8, 1]] },
  { name: 'NIKKOR Z 50mm f/1.8 S', focal: [50], f: [[1.8, 6], [2.8, 2], [4, 1], [8, 1]] },
  { name: 'NIKKOR Z 24-70mm f/4 S', focal: [24, 24, 28, 35, 50, 70], f: [[4, 5], [5.6, 3], [8, 2], [11, 1]] },
  { name: 'NIKKOR Z 85mm f/1.8 S', focal: [85], f: [[1.8, 5], [2.8, 2], [4, 1]] },
] as const
const NIKON_LENS_W = [[0, 45], [1, 20], [2, 25], [3, 10]] as const
const FUJI_F = [[2, 6], [2.8, 2], [4, 2], [5.6, 2], [8, 1], [16, 1]] as const

const HOUR_W = [
  [0, 1], [1, 1], [2, 0], [3, 0], [4, 0], [5, 2], [6, 6], [7, 6], [8, 5], [9, 6], [10, 8], [11, 8],
  [12, 9], [13, 8], [14, 8], [15, 9], [16, 11], [17, 16], [18, 21], [19, 14], [20, 8], [21, 5], [22, 3], [23, 2],
] as const
const SHUTTER_W = [[1 / 2000, 3], [1 / 1000, 5], [1 / 500, 14], [1 / 250, 22], [1 / 200, 6], [1 / 125, 18], [1 / 60, 12], [1 / 30, 6], [1 / 15, 3], [1 / 4, 1]] as const

const FOLDERS = [
  { name: '2025_Japan', year: 2025, months: [1, 2, 3, 4, 5, 6], count: 500 },
  { name: '2025_Seoul', year: 2025, months: [7, 8, 9, 10, 11, 12], count: 600 },
  { name: '2026_Lisbon', year: 2026, months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], count: 380 },
]

/** Deterministic fake dataset (about 1,480 shots) for the "샘플 데이터" preview. */
export function generateSample(seed = 42): { records: FileRecord[]; skipped: SkippedFile[] } {
  const r = mulberry32(seed)
  const records: FileRecord[] = []
  let nikonN = 1
  let fujiN = 1

  const push = (root: string, name: string, exif: RawExif) => {
    const dot = name.lastIndexOf('.')
    records.push({ fileKey: `${root}/${name}|0|0`, rootFolder: root, relPath: name, baseName: name.slice(0, dot), ext: name.slice(dot + 1).toLowerCase(), exif })
  }

  for (const folder of FOLDERS) {
    for (let i = 0; i < folder.count; i++) {
      const first = i === 0 && folder.name === '2025_Japan'
      const last = i === folder.count - 1 && folder.name === '2026_Lisbon'
      const month = first ? 1 : last ? 12 : pick(r, folder.months)
      const day = 1 + Math.floor(r() * 28)
      const hour = weighted(r, HOUR_W)
      const date = `${folder.year}:${pad(month)}:${pad(day)} ${pad(hour)}:${pad(Math.floor(r() * 60))}:${pad(Math.floor(r() * 60))}`
      const night = hour >= 20 || hour <= 5
      const exposureTime = night ? pick(r, [1 / 60, 1 / 30, 1 / 15, 1 / 8]) : weighted(r, SHUTTER_W)
      const iso = night ? pick(r, [1600, 3200, 6400]) : weighted(r, [[100, 5], [200, 4], [400, 6], [800, 3], [1600, 1]])

      if (r() < 0.64) {
        const lens = LENSES[weighted(r, NIKON_LENS_W)]
        const focal = pick(r, lens.focal)
        const exif: RawExif = { ...NIKON, lensModel: lens.name, focal, focal35: focal, fNumber: weighted(r, lens.f), exposureTime, iso, dateTimeOriginal: date }
        const base = `DSC_${pad(nikonN++, 4)}`
        push(folder.name, `${base}.JPG`, exif)
        if (r() < 0.25) push(folder.name, `${base}.NEF`, exif)
      } else {
        const exif: RawExif = { ...FUJI, lensModel: 'FUJINON 23mm F2 (X100V)', focal: 23, focal35: 35, fNumber: weighted(r, FUJI_F), exposureTime, iso, dateTimeOriginal: date }
        push(folder.name, `DSCF${pad(fujiN++, 4)}.JPG`, exif)
      }
    }
  }

  const reasons: SkipReason[] = ['no-exif', 'no-exif', 'no-exif', 'no-exif', 'no-exif', 'unsupported', 'unsupported', 'unsupported', 'unsupported', 'read-error', 'read-error', 'read-error']
  const skipped: SkippedFile[] = reasons.map((reason, i) => {
    const root = FOLDERS[i % 3].name
    const relPath = reason === 'no-exif' ? `export/IMG_${pad(i, 4)}.jpg` : reason === 'unsupported' ? `misc/scan_${i}.tif` : `DSC_${pad(9000 + i, 4)}.NEF`
    return { fileKey: `${root}/${relPath}|0|0`, rootFolder: root, relPath, reason }
  })
  return { records, skipped }
}
