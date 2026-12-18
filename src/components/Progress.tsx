import type { ExifParser } from '../hooks/useExifParser'
import { formatInt } from '../lib/format'
import { Button, Logo } from './ui'

export function Progress({ p }: { p: ExifParser }) {
  const { done, total } = p.progress
  const pct = total ? Math.round((done / total) * 100) : 0
  return (
    <div className="min-h-dvh">
      <header className="flex h-14 items-center border-b border-line px-6">
        <Logo />
      </header>
      <main className="mx-auto max-w-[560px] px-6 pt-32">
        <div className="flex items-baseline justify-between">
          <div className="text-[15px] font-medium">EXIF 읽는 중</div>
          <div className="num text-[13px] text-ink2">
            {formatInt(done)} / {formatInt(total)}
          </div>
        </div>
        <div className={`mt-3 h-1 overflow-hidden rounded-full bg-line ${done === 0 ? 'indeterminate' : ''}`} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
          <div className="h-full bg-ink transition-[width] duration-300 ease-out" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-6 flex items-center justify-between">
          <span className="text-[13px] text-ink3">{done === 0 ? '파일을 여는 중…' : `${pct}% · 브라우저 안에서만 처리합니다`}</span>
          <Button size="sm" onClick={p.cancel}>
            취소
          </Button>
        </div>
      </main>
    </div>
  )
}
