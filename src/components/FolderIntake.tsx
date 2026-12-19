import { useCallback, useEffect, useRef, useState } from 'react'
import { FolderPlus, X } from 'lucide-react'
import { collectFromEntries, collectFromInput, isMobileDevice, splitBySubfolder, subfolderOptions, type FileSystemEntryLike, type SubfolderOptions } from '../lib/collectFiles'
import { formatInt } from '../lib/format'
import type { InputFile } from '../types/exif'
import { Button } from './ui'
import { FolderInput } from './FolderInput'

export const NO_PHOTOS = '사진 파일을 찾지 못했습니다. JPG, HEIC, RAW 파일이 든 폴더인지 확인해 주십시오'
const READ_FAILED = '폴더를 읽지 못했습니다. [폴더 선택] 버튼으로 다시 넣어 주십시오'

const hasFiles = (e: DragEvent) => !!e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files')

/**
 * Everything that brings folders in: the folder picker, drag and drop anywhere on the page,
 * and the subfolder chooser shown when one folder holding several photo folders comes in.
 */
export function useFolderIntake(onFiles: (files: InputFile[]) => void) {
  const input = useRef<HTMLInputElement>(null)
  const photos = useRef<HTMLInputElement>(null)
  // Phone browsers cannot pick folders, so there the main action picks photos instead.
  const [mobile] = useState(() => isMobileDevice(navigator.userAgent, navigator.maxTouchPoints ?? 0))
  const [dragging, setDragging] = useState(false)
  const [reading, setReading] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [choice, setChoice] = useState<{ files: InputFile[]; opts: SubfolderOptions } | null>(null)
  const cb = useRef(onFiles)
  cb.current = onFiles

  const receive = useCallback((files: InputFile[]) => {
    if (!files.length) return setNote(NO_PHOTOS)
    setNote(null)
    const opts = subfolderOptions(files)
    if (opts) setChoice({ files, opts })
    else cb.current(files)
  }, [])

  useEffect(() => {
    let depth = 0
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      depth++
      setDragging(true)
    }
    const over = (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      e.dataTransfer!.dropEffect = 'copy'
    }
    const leave = (e: DragEvent) => {
      if (!hasFiles(e)) return
      depth = Math.max(0, depth - 1)
      if (!depth) setDragging(false)
    }
    const drop = async (e: DragEvent) => {
      if (!hasFiles(e)) return
      // Without this the browser would open the dropped photo and leave the app.
      e.preventDefault()
      depth = 0
      setDragging(false)
      const dt = e.dataTransfer!
      const entries = Array.from(dt.items)
        .map((it) => it.webkitGetAsEntry?.() as FileSystemEntryLike | null)
        .filter((x): x is FileSystemEntryLike => !!x)
      const plain = Array.from(dt.files)
      setReading(true)
      try {
        receive(entries.length ? await collectFromEntries(entries) : collectFromInput(plain))
      } catch {
        setNote(READ_FAILED)
      } finally {
        setReading(false)
      }
    }
    window.addEventListener('dragenter', enter)
    window.addEventListener('dragover', over)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragenter', enter)
      window.removeEventListener('dragover', over)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('drop', drop)
    }
  }, [receive])

  const ui = (
    <>
      <FolderInput ref={input} onFiles={receive} />
      <FolderInput ref={photos} mode="photos" onFiles={receive} />
      {dragging && (
        <div className="anim-fade pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-bg/90 p-6">
          <div className="flex flex-col items-center gap-2 rounded-[10px] border-2 border-dashed border-ink bg-panel px-10 py-8 text-center shadow-lg">
            <FolderPlus className="size-8 text-ink" strokeWidth={1.5} aria-hidden />
            <div className="text-base font-semibold">놓으면 폴더가 추가됩니다</div>
            <div className="text-sm text-ink2">여러 폴더를 한꺼번에 끌어 와도 됩니다</div>
          </div>
        </div>
      )}
      {choice && (
        <SubfolderChooser
          opts={choice.opts}
          onCancel={() => setChoice(null)}
          onWhole={() => {
            cb.current(choice.files)
            setChoice(null)
          }}
          onSplit={(keep, keepLoose) => {
            cb.current(splitBySubfolder(choice.files, keep, keepLoose))
            setChoice(null)
          }}
        />
      )}
    </>
  )

  return { pick: () => input.current?.click(), pickPhotos: () => photos.current?.click(), mobile, dragging, reading, note, ui }
}

function SubfolderChooser({
  opts,
  onCancel,
  onWhole,
  onSplit,
}: {
  opts: SubfolderOptions
  onCancel: () => void
  onWhole: () => void
  onSplit: (keep: string[], keepLoose: boolean) => void
}) {
  const [sel, setSel] = useState(() => new Set(opts.subs.map((s) => s.name)))
  const [loose, setLoose] = useState(true)
  const closeBtn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    closeBtn.current?.focus()
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onCancel])

  const all = sel.size === opts.subs.length
  const toggle = (name: string) =>
    setSel((s) => {
      const n = new Set(s)
      if (n.has(name)) n.delete(name)
      else n.add(name)
      return n
    })
  const count = sel.size + (opts.loose && loose ? 1 : 0)
  const row = 'flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-sunken'
  const box = 'size-4 shrink-0 accent-[var(--color-ink)]'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div role="dialog" aria-modal="true" aria-labelledby="sub-title" className="flex max-h-[85dvh] w-[440px] max-w-full flex-col rounded-[10px] border border-line bg-panel p-5 shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="sub-title" className="text-base font-semibold">
              추가할 폴더를 고르십시오
            </h2>
            <p className="mt-1 text-[13px] text-ink2">
              <b className="font-medium text-ink">{opts.parent}</b> 안에 사진 폴더가 {opts.subs.length}개 있습니다. 고른 폴더는 각각 따로 집계됩니다.
            </p>
          </div>
          <button ref={closeBtn} type="button" aria-label="닫기" onClick={onCancel} className="rounded p-1 text-ink3 hover:text-ink">
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-4 min-h-0 overflow-y-auto rounded-md border border-line">
          <label className={`${row} border-b border-line font-medium`}>
            <input type="checkbox" className={box} checked={all} onChange={() => setSel(all ? new Set() : new Set(opts.subs.map((s) => s.name)))} />
            전체 선택
          </label>
          <ul>
            {opts.subs.map((s) => (
              <li key={s.name}>
                <label className={row}>
                  <input type="checkbox" className={box} checked={sel.has(s.name)} onChange={() => toggle(s.name)} />
                  <span className="min-w-0 flex-1 truncate">{s.name}</span>
                  <span className="num text-ink2">{formatInt(s.count)}장</span>
                </label>
              </li>
            ))}
            {opts.loose > 0 && (
              <li className="border-t border-line">
                <label className={row}>
                  <input type="checkbox" className={box} checked={loose} onChange={() => setLoose((v) => !v)} />
                  <span className="min-w-0 flex-1 truncate">{opts.parent} 바로 안의 사진</span>
                  <span className="num text-ink2">{formatInt(opts.loose)}장</span>
                </label>
              </li>
            )}
          </ul>
        </div>

        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button onClick={onWhole}>하나의 폴더로 추가</Button>
          <Button variant="primary" disabled={!count} onClick={() => onSplit([...sel], loose)}>
            {count ? `폴더 ${count}개 추가` : '폴더를 고르십시오'}
          </Button>
        </div>
      </div>
    </div>
  )
}
