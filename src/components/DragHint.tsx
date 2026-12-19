import { Folder, MousePointer2 } from 'lucide-react'

const ROWS = ['2024_Tokyo', '2025_Seoul', '2025_Busan', '문서']
const PICKED = new Set([0, 1, 2])

/**
 * A small picture of the gesture: folders picked in Explorer/Finder with Ctrl/⌘, dragged together into the page.
 * Decorative only; the heading next to it says the same thing in words.
 */
export function DragHint({ mac }: { mac: boolean }) {
  return (
    <div className="drag-hint relative mx-auto flex w-full max-w-[460px] items-center justify-between gap-6" aria-hidden>
      <div className="w-[190px] shrink-0 rounded-lg border border-line bg-panel p-2 text-left shadow-sm">
        <div className="mb-1.5 flex items-center justify-between px-1 text-[11px] text-ink3">
          <span>{mac ? 'Finder' : '탐색기'}</span>
          <span className="rounded border border-control bg-sunken px-1 font-semibold text-ink">{mac ? '⌘' : 'Ctrl'} + 클릭</span>
        </div>
        {ROWS.map((name, i) => (
          <div key={name} className={`flex items-center gap-1.5 rounded px-1.5 py-1 text-[12px] ${PICKED.has(i) ? 'bg-accent/15 text-ink' : 'text-ink3'}`}>
            <Folder className={`size-3.5 shrink-0 ${PICKED.has(i) ? 'fill-accent/30 text-accent' : ''}`} strokeWidth={1.75} />
            {name}
          </div>
        ))}
      </div>
      <div className="drag-hint-target flex h-[124px] flex-1 items-end justify-center rounded-lg pb-3 border-2 border-dashed border-control text-[12px] text-ink3">
        여기에 놓기
      </div>
      <div className="drag-hint-ghost pointer-events-none absolute top-[38px] left-[96px]">
        <div className="relative">
          <div className="relative flex items-center gap-1 rounded border border-accent bg-panel px-1.5 py-1 text-[11px] font-semibold text-ink shadow-[2px_2px_0_var(--color-line),4px_4px_0_var(--color-line)]">
            <Folder className="size-3 fill-accent/30 text-accent" strokeWidth={1.75} /> 폴더 3개
          </div>
          <MousePointer2 className="absolute -right-3 -bottom-3 size-4 fill-ink text-panel" strokeWidth={1.5} />
        </div>
      </div>
    </div>
  )
}
