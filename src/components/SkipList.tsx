import type { SkipReason, SkippedFile } from '../types/exif'
import { formatInt } from '../lib/format'

const REASON: Record<SkipReason, string> = {
  'no-exif': '사진 정보(EXIF) 없음',
  unsupported: '지원하지 않는 형식',
  'read-error': '파일을 읽지 못함',
}

export function SkipList({ items }: { items: SkippedFile[] }) {
  const by = (r: SkipReason) => items.filter((i) => i.reason === r).length
  return (
    <div className="mt-3 rounded-md border border-line bg-sunken p-4 text-sm">
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-ink2">
        {(Object.keys(REASON) as SkipReason[]).map((r) => (
          <span key={r}>
            {REASON[r]} <span className="num text-ink">{formatInt(by(r))}</span>
          </span>
        ))}
      </div>
      <ul className="num mt-3 max-h-48 space-y-0.5 overflow-auto text-[13px] text-ink2">
        {items.slice(0, 50).map((i) => (
          <li key={i.fileKey} className="truncate">
            {i.rootFolder}/{i.relPath} <span className="text-ink3">· {REASON[i.reason]}</span>
          </li>
        ))}
      </ul>
      {items.length > 50 && <div className="mt-2 text-[13px] text-ink3">외 {formatInt(items.length - 50)}개</div>}
    </div>
  )
}
