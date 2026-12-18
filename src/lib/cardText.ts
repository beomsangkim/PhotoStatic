const pad = (n: number) => String(n).padStart(2, '0')

export function pngFileName(d = new Date()): string {
  return `exif-log-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}.png`
}

/** Font size so a monospaced line (≈0.6em per char) fits maxWidth; never below floor. */
export function fitFontSize(text: string, base: number, maxWidth: number, floor = 28): number {
  const fit = Math.floor(maxWidth / (Math.max(1, text.length) * 0.6))
  return Math.max(floor, Math.min(base, fit))
}
