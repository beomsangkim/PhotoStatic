import type { ExifParser } from '../hooks/useExifParser'
import { formatInt } from '../lib/format'
import { Button, Card, Header } from './ui'

export function Progress({ p }: { p: ExifParser }) {
  const { done, total } = p.progress
  const pct = total ? Math.round((done / total) * 100) : 0
  return (
    <div className="min-h-dvh">
      <Header />
      <main className="mx-auto max-w-[560px] px-6 pt-28">
        <Card className="p-6">
        <div className="flex items-baseline justify-between">
          <div className="text-base font-semibold">사진 정보를 읽는 중입니다</div>
          <div className="num text-sm text-ink2">
            {formatInt(done)} / {formatInt(total)}
          </div>
        </div>
        <div className={`mt-3 h-1.5 overflow-hidden rounded-full bg-track ${done === 0 ? 'indeterminate' : ''}`} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
          <div className="h-full bg-ink transition-[width] duration-300 ease-out" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-6 flex items-center justify-between">
          <span className="text-sm text-ink2">{done === 0 ? '파일을 여는 중…' : `${pct}% 완료. 취소하면 지금까지 읽은 결과를 보여 줍니다`}</span>
          <Button size="sm" onClick={p.cancel}>
            취소
          </Button>
        </div>
        </Card>
      </main>
    </div>
  )
}
