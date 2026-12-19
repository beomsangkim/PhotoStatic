import type { CameraStat, CardData, CardTheme, Filters, Share, Shot, Stats } from '../types/exif'
import { APERTURE_STOPS, FOCAL_BINS, SHUTTER_STOPS, apertureStopIndex, focalBinIndex, shutterStopIndex } from './bins'
import { formatPeriod, formatYm } from './format'
import { UNKNOWN_LENS } from './normalize'
import { MAX_STR } from './shareLink'
import { SHAPE_MAX, dailyWindow, packLevels, toLevels } from './daily'

export interface OptionItem<T = string> {
  value: T
  count: number
}

export function applyFilters(shots: Shot[], f: Filters): Shot[] {
  return shots.filter(
    (s) =>
      (f.folder === null || s.folders.includes(f.folder)) &&
      (f.camera === null || s.camera === f.camera) &&
      (f.year === null || (f.year === 'none' ? s.year === null : s.year === f.year)),
  )
}

function countBy<T>(items: T[]): Map<T, number> {
  const m = new Map<T, number>()
  for (const it of items) m.set(it, (m.get(it) ?? 0) + 1)
  return m
}

/** Options per list; each list's counts apply only the other two filters. */
export function filterOptions(shots: Shot[], f: Filters) {
  const byFolder = countBy(applyFilters(shots, { ...f, folder: null }).flatMap((s) => s.folders))
  const byCamera = countBy(applyFilters(shots, { ...f, camera: null }).flatMap((s) => (s.camera ? [s.camera] : [])))
  const byYear = countBy(applyFilters(shots, { ...f, year: null }).map((s) => s.year ?? ('none' as const)))

  const folderOrder = [...new Set(shots.flatMap((s) => s.folders))]
  const folders: OptionItem[] = folderOrder.map((value) => ({ value, count: byFolder.get(value) ?? 0 }))

  const allCameras = [...new Set(shots.flatMap((s) => (s.camera ? [s.camera] : [])))]
  const cameras: OptionItem[] = allCameras
    .map((value) => ({ value, count: byCamera.get(value) ?? 0 }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))

  const allYears = [...new Set(shots.map((s) => s.year))]
  const years: OptionItem<number | 'none'>[] = allYears
    .filter((y): y is number => y !== null)
    .sort((a, b) => b - a)
    .map((value) => ({ value, count: byYear.get(value) ?? 0 }))
  if (allYears.includes(null)) years.push({ value: 'none', count: byYear.get('none') ?? 0 })

  return { folders, cameras, years }
}

const pct = (count: number, total: number) => (total ? Math.round((count / total) * 100) : 0)

function shares(labels: readonly string[], counts: number[]): Share[] {
  const total = counts.reduce((a, b) => a + b, 0)
  return labels.map((label, i) => ({ label, count: counts[i], pct: pct(counts[i], total) }))
}

/** Highest count; ties go to the earlier entry. */
function top(list: Share[]): Share | null {
  let best: Share | null = null
  for (const s of list) if (s.count > 0 && (!best || s.count > best.count)) best = s
  return best
}

function topOf(values: string[]): Share | null {
  const m = countBy(values)
  return top([...m].map(([label, count]) => ({ label, count, pct: pct(count, values.length) })))
}

function binCounts<T>(values: T[], size: number, index: (v: T) => number): number[] {
  const c = new Array(size).fill(0)
  for (const v of values) c[index(v)]++
  return c
}

const notNull = <T>(v: T | null): v is T => v !== null

export function computeStats(shots: Shot[]): Stats {
  const focals = shots.map((s) => s.focal35).filter(notNull)
  const focalBins = shares(FOCAL_BINS.map((b) => b.label), binCounts(focals, FOCAL_BINS.length, focalBinIndex))
  const apertureStops = shares(
    APERTURE_STOPS.map((s) => s.label),
    binCounts(shots.map((s) => s.fNumber).filter(notNull).filter((v) => v > 0), APERTURE_STOPS.length, apertureStopIndex),
  )
  const shutterStops = shares(
    SHUTTER_STOPS.map((s) => s.label),
    binCounts(shots.map((s) => s.exposureTime).filter(notNull).filter((v) => v > 0), SHUTTER_STOPS.length, shutterStopIndex),
  )

  const lensCounts = [...countBy(shots.map((s) => s.lens))].sort((a, b) => b[1] - a[1])
  const lensShares: Share[] = lensCounts.slice(0, 5).map(([label, count]) => ({ label, count, pct: pct(count, shots.length) }))
  const rest = lensCounts.slice(5).reduce((a, [, c]) => a + c, 0)
  if (rest > 0) lensShares.push({ label: '기타', count: rest, pct: pct(rest, shots.length) })
  const known = shots.filter((s) => s.lens !== UNKNOWN_LENS).map((s) => s.lens)
  const topLensBase = known.length ? topOf(known) : topOf(shots.map((s) => s.lens))
  const topLens = topLensBase && { ...topLensBase, pct: pct(topLensBase.count, shots.length) }

  const byCamera = new Map<string, Shot[]>()
  for (const s of shots) {
    if (s.camera === null) continue
    const list = byCamera.get(s.camera)
    if (list) list.push(s)
    else byCamera.set(s.camera, [s])
  }
  const cameras: CameraStat[] = [...byCamera]
    .map(([label, list]) => {
      const lenses = list.filter((s) => s.lens !== UNKNOWN_LENS).map((s) => s.lens)
      const lens = topOf(lenses)
      return {
        label,
        count: list.length,
        pct: pct(list.length, shots.length),
        lens: lens?.label ?? null,
        lensPct: lens ? pct(lens.count, list.length) : 0,
        lensKinds: new Set(lenses).size,
        focalMm: topOf(list.map((s) => s.focal35).filter(notNull).map((f) => `${Math.round(f)}mm`))?.label ?? null,
      }
    })
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
  const topCamera: Share | null = cameras[0] ? { label: cameras[0].label, count: cameras[0].count, pct: cameras[0].pct } : null
  const days = new Set(shots.flatMap((s) => (s.year !== null && s.month !== null && s.day !== null ? [s.year * 10000 + s.month * 100 + s.day] : [])))

  const isos = shots.map((s) => s.iso).filter(notNull).sort((a, b) => a - b)
  const mid = Math.floor(isos.length / 2)
  const iso = isos.length
    ? {
        median: Math.round(isos.length % 2 ? isos[mid] : (isos[mid - 1] + isos[mid]) / 2),
        mean: Math.round(isos.reduce((a, b) => a + b, 0) / isos.length),
      }
    : null

  const heat = Array.from({ length: 7 }, () => new Array(24).fill(0))
  const hours = new Array(24).fill(0)
  const weekdays = new Array(7).fill(0)
  for (const s of shots) {
    if (s.hour !== null) hours[s.hour]++
    if (s.weekday !== null) weekdays[s.weekday]++
    if (s.hour !== null && s.weekday !== null) heat[s.weekday][s.hour]++
  }
  const argmax = (a: number[]) => (a.some((v) => v > 0) ? a.indexOf(Math.max(...a)) : null)

  // Loop instead of Math.min(...arr): spreading 65k+ arguments throws in some engines.
  let lo = Infinity
  let hi = -Infinity
  for (const s of shots) {
    if (s.year === null || s.month === null) continue
    const ym = s.year * 100 + s.month
    if (ym < lo) lo = ym
    if (ym > hi) hi = ym
  }
  const period = Number.isFinite(lo)
    ? { start: formatYm(Math.floor(lo / 100), lo % 100), end: formatYm(Math.floor(hi / 100), hi % 100) }
    : null

  return {
    shots: shots.length,
    files: shots.reduce((a, s) => a + s.fileCount, 0),
    period,
    topCamera,
    topLens,
    topFocal: top(focalBins),
    topFocalMm: topOf(focals.map((f) => `${Math.round(f)}mm`)),
    topApertureStop: top(apertureStops),
    topShutterStop: top(shutterStops),
    iso,
    focalBins,
    focalFallbackRatio: focals.length ? shots.filter((s) => s.focal35 !== null && s.focalIsFallback).length / focals.length : 0,
    lensShares,
    apertureStops,
    shutterStops,
    heat,
    hours,
    weekdays,
    cameras,
    lensKinds: new Set(known).size,
    shootingDays: days.size,
    daily: dailyWindow(shots),
    peakHour: argmax(hours),
    peakWeekday: argmax(weekdays),
  }
}

/** Scales counts so the largest is SHAPE_MAX; the card only draws the shape. */
const relative = (a: number[]) => {
  let max = 0
  for (const v of a) if (v > max) max = v
  return a.map((v) => (max ? Math.round((v / max) * SHAPE_MAX) : 0))
}

/** Card strings travel in the share link, which rejects anything longer than MAX_STR. */
function clip(s: string): string
function clip(s: string | null): string | null
function clip(s: string | null): string | null {
  const max = MAX_STR
  if (s === null || s.length <= max) return s
  let out = ''
  for (const ch of s) {
    if (out.length + ch.length > max - 1) break
    out += ch
  }
  return out + '…'
}

export function toCardData(stats: Stats, label: string | null, theme: CardTheme): CardData {
  const focalTop = stats.focalBins
    .filter((b) => b.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 4)
    .map(({ label, pct }) => ({ label, pct }))
  const cameras = stats.cameras.slice(0, 3).map(({ label, pct }) => ({ label: clip(label), pct }))
  const rest = stats.cameras.slice(3).reduce((a, c) => a + c.count, 0)
  if (rest) cameras.push({ label: 'OTHER', pct: pct(rest, stats.shots) })
  return {
    v: 2,
    period: clip(formatPeriod(stats.period)),
    shots: stats.shots,
    days: stats.shootingDays,
    cameraCount: stats.cameras.length,
    lensCount: stats.lensKinds,
    cameras,
    focalTop,
    aperture: relative(stats.apertureStops.map((s) => s.count)),
    hours: relative(stats.hours),
    weekdays: relative(stats.weekdays),
    peakHour: stats.peakHour,
    peakWeekday: stats.peakWeekday,
    daily: stats.daily && { end: stats.daily.end, levels: packLevels(toLevels(stats.daily.counts)) },
    iso: stats.iso?.median ?? null,
    shutter: stats.topShutterStop?.label ?? null,
    lens: clip(stats.topLens?.label ?? null),
    filterLabel: clip(label),
    theme,
  }
}

export function filterLabel(f: Filters): string | null {
  const parts = [f.folder?.toUpperCase(), f.camera, f.year === 'none' ? 'NO DATE' : f.year?.toString()].filter(Boolean)
  return parts.length ? parts.join(' · ') : null
}

/** Clears filter values that the current options no longer offer (e.g. after removing a folder). */
export function pruneFilters(f: Filters, opts: { folders: OptionItem[]; cameras: OptionItem[]; years: OptionItem<number | 'none'>[] }): Filters {
  const folder = f.folder !== null && !opts.folders.some((o) => o.value === f.folder) ? null : f.folder
  const camera = f.camera !== null && !opts.cameras.some((o) => o.value === f.camera) ? null : f.camera
  const year = f.year !== null && !opts.years.some((o) => o.value === f.year) ? null : f.year
  return folder === f.folder && camera === f.camera && year === f.year ? f : { folder, camera, year }
}
