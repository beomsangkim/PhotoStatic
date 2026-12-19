import { useMemo, useRef, useState } from 'react'
import { FolderOpen, Lock, Plus, X } from 'lucide-react'
import type { ExifParser } from '../hooks/useExifParser'
import { collectFromEntries, type FileSystemEntryLike } from '../lib/collectFiles'
import { formatInt } from '../lib/format'
import { generateSample } from '../lib/sample'
import { Button, Card, Credit, Header } from './ui'
import { FolderInput } from './FolderInput'

const NO_PHOTOS = '사진 파일을 찾지 못했습니다. JPG, HEIC, RAW 파일이 든 폴더인지 확인해 주십시오'
const FORMATS = 'JPG · HEIC · TIFF · NEF · ARW · CR2 · CR3 · RAF · DNG'

export function Dropzone({ p }: { p: ExifParser }) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [reading, setReading] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  const groups = useMemo(() => {
    const m = new Map<string, number>()
    for (const f of p.pending) m.set(f.rootFolder, (m.get(f.rootFolder) ?? 0) + 1)
    return [...m]
  }, [p.pending])

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setOver(false)
    const entries = Array.from(e.dataTransfer.items)
      .map((it) => it.webkitGetAsEntry?.() as FileSystemEntryLike | null)
      .filter((x): x is FileSystemEntryLike => !!x)
    setReading(true)
    try {
      const files = await collectFromEntries(entries)
      setNote(files.length ? null : NO_PHOTOS)
      if (files.length) p.queue(files)
    } catch {
      setNote('폴더를 읽지 못했습니다. [폴더 선택] 버튼으로 다시 넣어 주십시오')
    } finally {
      setReading(false)
    }
  }

  return (
    <div className="min-h-dvh">
      <Header />
      <main className="mx-auto max-w-[760px] px-4 pt-14 pb-20 sm:px-6">
        <h1 className="text-[28px] font-semibold tracking-tight">사진 폴더의 EXIF로 촬영 습관을 정리합니다</h1>
        <p className="mt-2 text-base text-ink2">카메라, 렌즈, 화각, 조리개, 셔터, ISO, 촬영 시간대를 사진 정보(EXIF)에서 읽어 집계합니다.</p>

        <div
          onDragOver={(e) => {
            e.preventDefault()
            setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
          className={`mt-8 flex flex-col items-center gap-2 rounded-[10px] border-2 border-dashed px-6 py-12 text-center transition-colors ${over ? 'border-ink bg-sunken' : 'border-control bg-panel'}`}
        >
          <FolderOpen className="size-8 text-ink2" strokeWidth={1.5} aria-hidden />
          <div className="mt-1 text-base font-semibold">{reading ? '폴더를 읽는 중입니다…' : '폴더를 여기에 끌어다 놓으십시오'}</div>
          <div className="text-sm text-ink2">여러 폴더를 한 번에 넣을 수 있으며, 하위 폴더까지 읽습니다</div>
          <Button className="mt-3" onClick={() => input.current?.click()}>
            <Plus /> 폴더 선택
          </Button>
          <div className="mt-2 text-[13px] text-ink3">지원 형식: <span className="num">{FORMATS}</span></div>
          {reading && <div className="indeterminate mt-3 h-0.5 w-40 rounded-full bg-line" aria-hidden />}
          {p.error && (
            <div role="alert" className="mt-2 text-sm font-medium text-ink">
              {p.error}
            </div>
          )}
          {note && <div role="status" className="mt-2 text-sm text-ink2">{note}</div>}
        </div>
        <FolderInput ref={input} onFiles={(f) => (f.length ? (setNote(null), p.queue(f)) : setNote(NO_PHOTOS))} />

        <Card className="mt-4 flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[13px] text-ink3">분석할 폴더</span>
            {groups.length === 0 && <span className="text-sm text-ink2">아직 넣은 폴더가 없습니다</span>}
            {groups.map(([root, n]) => (
              <span key={root} className="inline-flex h-9 items-center gap-2 rounded-md border border-control bg-sunken pr-1 pl-3 text-sm">
                <b className="font-medium">{root}</b>
                <span className="num text-ink2">{formatInt(n)}</span>
                <button type="button" aria-label={`${root} 폴더 빼기`} onClick={() => p.unqueueFolder(root)} className="rounded p-1 text-ink3 hover:text-ink">
                  <X className="size-3.5" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <Button onClick={() => p.loadSample(generateSample())}>샘플 데이터로 미리보기</Button>
            <Button variant="primary" disabled={!groups.length || reading} onClick={p.start}>
              분석 시작
            </Button>
          </div>
        </Card>

        <ol className="mt-10 grid gap-6 sm:grid-cols-3">
          {[
            ['01', '폴더 넣기', '끌어다 놓거나 [폴더 선택]을 누릅니다'],
            ['02', '결과 보기', '폴더, 카메라, 연도별로 나눠 봅니다'],
            ['03', '카드 저장', 'PNG로 저장하거나 QR로 휴대폰에 보냅니다'],
          ].map(([n, t, d]) => (
            <li key={n} className="border-t-2 border-control pt-3">
              <div className="num text-[13px] text-ink3">{n}</div>
              <div className="mt-1 text-[15px] font-semibold">{t}</div>
              <div className="mt-0.5 text-sm text-ink2">{d}</div>
            </li>
          ))}
        </ol>

        <p className="mt-10 flex items-center gap-2 text-sm text-ink2">
          <Lock className="size-4 shrink-0 text-ink2" aria-hidden />
          사진은 서버로 전송되지 않으며 브라우저 안에서만 안전하게 분석됩니다
        </p>
        <p className="mt-3 text-sm text-ink2 sm:hidden">휴대폰에서는 폴더 선택이 제한될 수 있습니다. PC에서 분석한 뒤 QR로 카드를 받아 보십시오.</p>
        <Credit className="mt-12 border-t border-line pt-4" />
      </main>
    </div>
  )
}
