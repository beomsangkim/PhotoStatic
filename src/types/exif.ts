/** EXIF fields read from one file. Dates stay as the raw EXIF string. */
export interface RawExif {
  make?: string
  model?: string
  lensModel?: string
  focal35?: number
  focal?: number
  fNumber?: number
  exposureTime?: number
  iso?: number
  dateTimeOriginal?: string
  subSec?: string
}

export type SkipReason = 'no-exif' | 'unsupported' | 'read-error'

/** A file to analyze. relPath is relative to rootFolder, '/' separated. */
export interface InputFile {
  file: File
  rootFolder: string
  relPath: string
}

export interface FileRecord {
  /** `${rootFolder}/${relPath}|${size}|${lastModified}` */
  fileKey: string
  rootFolder: string
  relPath: string
  /** File name without extension. */
  baseName: string
  /** Lowercase extension without the dot. */
  ext: string
  exif: RawExif
}

export interface SkippedFile {
  fileKey: string
  rootFolder: string
  relPath: string
  reason: SkipReason
}

/** One photograph; a RAW+JPG pair becomes one shot. */
export interface Shot {
  id: string
  /** Folder of the first file of this shot. */
  rootFolder: string
  /** Every root folder this shot's files came from (RAW and JPG may sit in different folders). */
  folders: string[]
  camera: string | null
  /** 'Unknown Lens' when missing. */
  lens: string
  focal35: number | null
  focalIsFallback: boolean
  fNumber: number | null
  exposureTime: number | null
  iso: number | null
  year: number | null
  month: number | null
  /** Day of month, 1–31. */
  day: number | null
  hour: number | null
  /** 0 = Monday … 6 = Sunday */
  weekday: number | null
  fileCount: number
}

/** null = all, 'none' = shots without a date. */
export type YearFilter = number | 'none' | null

export interface Filters {
  folder: string | null
  camera: string | null
  year: YearFilter
}

/** pct is 0–100, rounded to an integer. */
export interface Share {
  label: string
  count: number
  pct: number
}

export interface Stats {
  shots: number
  files: number
  /** 'YYYY.MM' */
  period: { start: string; end: string } | null
  topCamera: Share | null
  topLens: Share | null
  /** Most used focal-length bin. */
  topFocal: Share | null
  /** Most used whole-mm focal length (35mm equivalent), label like '35mm'. */
  topFocalMm: Share | null
  topApertureStop: Share | null
  topShutterStop: Share | null
  iso: { median: number; mean: number } | null
  focalBins: Share[]
  /** 0–1 share of focal values that fell back to the real focal length. */
  focalFallbackRatio: number
  /** Top 5 + '기타' when there are more. */
  lensShares: Share[]
  apertureStops: Share[]
  shutterStops: Share[]
  /** 7 rows (Mon–Sun) × 24 hours. */
  heat: number[][]
  hours: number[]
  /** Shots per weekday, Mon–Sun. */
  weekdays: number[]
  /** Every camera by use, most used first. */
  cameras: CameraStat[]
  /** Known lenses (Unknown Lens excluded). */
  lensKinds: number
  /** Distinct dates with at least one shot. */
  shootingDays: number
  /** Shots per day for the 53 weeks ending on the last shooting day (see lib/daily). */
  daily: { end: string; counts: number[] } | null
  peakHour: number | null
  peakWeekday: number | null
}

export interface CameraStat extends Share {
  /** Most used known lens on this camera, with its share of this camera's shots. */
  lens: string | null
  lensPct: number
  lensKinds: number
  /** Most used whole-mm focal length on this camera, like '35mm'. */
  focalMm: string | null
}

export type CardTheme = 'dark' | 'light'

export interface CardData {
  v: 2
  /** 'YYYY.MM — YYYY.MM' */
  period: string | null
  shots: number
  /** Distinct shooting days. */
  days: number
  cameraCount: number
  lensCount: number
  /** Up to three cameras, then 'OTHER' for the rest; pct of all shots. */
  cameras: { label: string; pct: number }[]
  /** Up to four focal bins, most used first. */
  focalTop: { label: string; pct: number }[]
  /** Shape per APERTURE_STOPS entry, 0–SHAPE_MAX relative to the most used stop. */
  aperture: number[]
  /** 24 values, 0–SHAPE_MAX relative to the busiest hour. */
  hours: number[]
  /** 7 values Mon–Sun, 0–SHAPE_MAX relative to the busiest weekday. */
  weekdays: number[]
  peakHour: number | null
  peakWeekday: number | null
  /** levels: packLevels() of the 53-week daily window ending on `end` ('YYYY-MM-DD'). */
  daily: { end: string; levels: string } | null
  iso: number | null
  shutter: string | null
  lens: string | null
  filterLabel: string | null
  theme: CardTheme
}

export type WorkerIn = { type: 'start'; files: InputFile[] } | { type: 'cancel' }

export type WorkerOut =
  | { type: 'chunk'; records: FileRecord[]; skipped: SkippedFile[]; done: number; total: number }
  | { type: 'done' }
  | { type: 'cancelled' }
