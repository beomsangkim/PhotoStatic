import type { Stats } from '../types/exif'
import { formatInt } from '../lib/format'
import { Card } from './ui'

/** Six "most used" values side by side, each with its share. */
export function ReadoutStrip({ s }: { s: Stats }) {
  const cells: { k: string; v: string | null; sub: React.ReactNode; mono?: boolean }[] = [
    { k: '카메라', v: s.topCamera?.label ?? null, sub: s.topCamera && `${s.topCamera.pct}%${s.cameras.length > 1 ? ` · ${s.cameras.length}대 중 1위` : ''}` },
    { k: '렌즈', v: s.topLens?.label ?? null, sub: s.topLens && `${s.topLens.pct}%${s.lensKinds > 1 ? ` · ${s.lensKinds}종 중 1위` : ''}` },
    { k: '화각', v: s.topFocalMm?.label ?? null, sub: s.topFocalMm && `${s.topFocalMm.pct}%`, mono: true },
    { k: '조리개', v: s.topApertureStop?.label ?? null, sub: s.topApertureStop && `${s.topApertureStop.pct}%`, mono: true },
    { k: '셔터', v: s.topShutterStop?.label ?? null, sub: s.topShutterStop && `${s.topShutterStop.pct}%`, mono: true },
    {
      k: 'ISO 중앙값',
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
      <Card>
        <dl className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 [&>div]:border-line [&>div]:border-l max-xl:[&>div]:border-b sm:max-xl:[&>div:nth-child(n+4)]:border-b-0 max-sm:[&>div:nth-child(n+5)]:border-b-0 max-sm:[&>div:nth-child(odd)]:border-l-0 sm:max-xl:[&>div:nth-child(3n+1)]:border-l-0 xl:[&>div:first-child]:border-l-0">
          {cells.map((c) => (
            <div key={c.k} className="min-w-0 px-[18px] py-4">
              <dt className="text-[13px] text-ink3">{c.k}</dt>
              <dd className={`mt-1 text-[19px] leading-snug font-semibold [overflow-wrap:anywhere] ${c.mono ? 'num font-medium' : ''}`} title={c.v ?? undefined}>
                {c.v ?? '—'}
              </dd>
              <dd className="num mt-0.5 text-[13px] text-ink2">{c.sub ?? '\u00a0'}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <div className="mt-2 px-0.5 text-[13px] text-ink3">각 항목에서 가장 많이 쓴 값과 그 비율</div>
    </div>
  )
}
