import type { Stats } from '../types/exif'
import { formatInt } from '../lib/format'

/** Six "most used" values in one strip, like a viewfinder readout. */
export function ReadoutStrip({ s }: { s: Stats }) {
  const cells: { k: string; v: string | null; sub: React.ReactNode; mono?: boolean }[] = [
    { k: '카메라', v: s.topCamera?.label ?? null, sub: s.topCamera && `${s.topCamera.pct}%` },
    { k: '렌즈', v: s.topLens?.label ?? null, sub: s.topLens && `${s.topLens.pct}%` },
    { k: '화각', v: s.topFocalMm?.label ?? null, sub: s.topFocalMm && `${s.topFocalMm.pct}%`, mono: true },
    { k: '조리개', v: s.topApertureStop?.label ?? null, sub: s.topApertureStop && `${s.topApertureStop.pct}%`, mono: true },
    { k: '셔터', v: s.topShutterStop?.label ?? null, sub: s.topShutterStop && `${s.topShutterStop.pct}%`, mono: true },
    {
      k: 'ISO',
      v: s.iso ? formatInt(s.iso.median) : null,
      sub: s.iso && (
        <>
          평균 <span className="num">{formatInt(Math.round(s.iso.mean))}</span>
        </>
      ),
      mono: true,
    },
  ]
  return (
    <div>
      <dl className="grid grid-cols-2 border-y border-line sm:grid-cols-3 xl:grid-cols-6">
        {cells.map((c) => (
          <div key={c.k} className="min-w-0 border-line px-4 py-3.5 first:pl-0 xl:border-l xl:first:border-l-0">
            <dt className="text-xs text-ink3">{c.k}</dt>
            <dd className={`mt-1 truncate text-[15px] font-medium ${c.mono ? 'num' : ''}`} title={c.v ?? undefined}>
              {c.v ?? '—'}
            </dd>
            <dd className="num mt-0.5 text-xs text-ink2">{c.sub ?? '\u00a0'}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-2 text-xs text-ink3">각 항목에서 가장 많이 쓴 값 · ISO는 중앙값</div>
    </div>
  )
}
