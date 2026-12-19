export const FOCAL_BINS = [
  { label: '~24mm', max: 25 },
  { label: '28–35mm', max: 40 },
  { label: '50mm', max: 60 },
  { label: '70–85mm', max: 99 },
  { label: '100mm+', max: Infinity },
] as const

export const APERTURE_STOPS = [
  { label: 'f/1.4', value: 1.4 },
  { label: 'f/2', value: 2 },
  { label: 'f/2.8', value: 2.8 },
  { label: 'f/4', value: 4 },
  { label: 'f/5.6', value: 5.6 },
  { label: 'f/8', value: 8 },
  { label: 'f/11', value: 11 },
  { label: 'f/16+', value: 16 },
] as const

export const SHUTTER_STOPS = [
  { label: '1/1000+', value: 1 / 1000 },
  { label: '1/500', value: 1 / 500 },
  { label: '1/250', value: 1 / 250 },
  { label: '1/125', value: 1 / 125 },
  { label: '1/60', value: 1 / 60 },
  { label: '1/30', value: 1 / 30 },
  { label: '1/15', value: 1 / 15 },
  { label: '1/8−', value: 1 / 8 },
] as const

/** Focal bins compare whole millimetres (35mm-equivalent values are integers in EXIF). */
export function focalBinIndex(mm: number): number {
  const v = Math.round(mm)
  return FOCAL_BINS.findIndex((b) => v <= b.max)
}

/** Nearest stop by log2 distance; values beyond either end clamp to it. */
function nearestStop(value: number, stops: readonly { value: number }[]): number {
  let best = 0
  let bestDist = Infinity
  stops.forEach((s, i) => {
    const d = Math.abs(Math.log2(value) - Math.log2(s.value))
    if (d < bestDist) {
      best = i
      bestDist = d
    }
  })
  return best
}

export function apertureStopIndex(f: number): number {
  return nearestStop(f, APERTURE_STOPS)
}

export function shutterStopIndex(seconds: number): number {
  return nearestStop(seconds, SHUTTER_STOPS)
}
