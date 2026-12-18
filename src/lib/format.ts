const pad2 = (n: number) => String(n).padStart(2, '0')

export function formatInt(n: number): string {
  return Math.round(n).toLocaleString('en-US')
}

export function formatHourRange(h: number): string {
  return `${pad2(h)}:00–${pad2(h + 1)}:00`
}

export function formatYm(year: number, month: number): string {
  return `${year}.${pad2(month)}`
}

export function formatPeriod(p: { start: string; end: string } | null): string | null {
  if (!p) return null
  return p.start === p.end ? p.start : `${p.start} — ${p.end}`
}
