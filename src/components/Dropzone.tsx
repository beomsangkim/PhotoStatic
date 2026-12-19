import { useMemo } from 'react'
import { FolderOpen, Images, Lock, Plus, X } from 'lucide-react'
import type { ExifParser } from '../hooks/useExifParser'
import { formatInt } from '../lib/format'
import { generateSample } from '../lib/sample'
import { Button, Card, Credit, Header } from './ui'
import { useFolderIntake } from './FolderIntake'
const Kbd = ({ children }: { children: string }) => (
  <kbd className="rounded border border-control bg-panel px-1.5 py-0.5 font-sans text-[12px] font-semibold text-ink">{children}</kbd>
)

const FORMATS = 'JPG · HEIC · TIFF · NEF · ARW · CR2 · CR3 · RAF · DNG'

export function Dropzone({ p }: { p: ExifParser }) {
  const { pick, pickPhotos, mobile, dragging, reading, note, ui } = useFolderIntake(p.queue)
  const mac = useMemo(() => /Mac/i.test(navigator.userAgent), [])

  const groups = useMemo(() => {
    const m = new Map<string, number>()
    for (const f of p.pending) m.set(f.rootFolder, (m.get(f.rootFolder) ?? 0) + 1)
    return [...m]
  }, [p.pending])

  return (
    <div className="min-h-dvh">
      <Header />
      <main className="mx-auto max-w-[760px] px-4 pt-14 pb-20 sm:px-6">
        <h1 className="text-[28px] font-semibold tracking-tight">사진 폴더의 EXIF로 촬영 습관을 정리합니다</h1>
        <p className="mt-2 text-base text-ink2">카메라, 렌즈, 화각, 조리개, 셔터, ISO, 촬영 시간대를 사진 정보(EXIF)에서 읽어 집계합니다.</p>

        <div
          className={`mt-8 flex flex-col items-center gap-2 rounded-[10px] border-2 border-dashed px-6 py-12 text-center transition-colors ${dragging ? 'border-ink bg-sunken' : 'border-control bg-panel'}`}
        >
          {mobile ? (
            <>
              <Images className="size-8 text-ink2" strokeWidth={1.5} aria-hidden />
              <div className="mt-1 text-base font-semibold">{reading ? '사진을 읽는 중입니다…' : '분석할 사진을 고르십시오'}</div>
              <div className="text-sm text-ink2">휴대폰 브라우저는 폴더를 고를 수 없어 사진을 여러 장 골라 넣습니다. 여러 번 나눠 골라도 됩니다</div>
              <Button variant="primary" className="mt-3" onClick={pickPhotos}>
                <Images /> 사진 선택
              </Button>
            </>
          ) : (
            <>
              <FolderOpen className="size-8 text-ink2" strokeWidth={1.5} aria-hidden />
              <div className="mt-1 text-lg font-semibold">{reading ? '폴더를 읽는 중입니다…' : '사진 폴더를 이 화면에 끌어다 놓으십시오'}</div>
              <div className="text-sm text-ink2">하위 폴더 속 사진까지 모두 읽습니다</div>
              <div className="mt-5 grid w-full max-w-[600px] gap-3 text-left sm:grid-cols-2">
                <div className="rounded-lg border border-line bg-sunken p-4">
                  <div className="text-[13px] font-semibold text-ink3">여러 폴더를 한 번에</div>
                  <div className="mt-1 text-[15px] font-semibold">끌어다 놓기</div>
                  <ol className="mt-2 grid gap-1 text-sm text-ink2">
                    <li>
                      1. {mac ? 'Finder' : '탐색기'}에서 <Kbd>{mac ? '⌘ Command' : 'Ctrl'}</Kbd> 키를 누른 채 폴더를 여러 개 클릭합니다
                    </li>
                    <li>2. 고른 폴더를 이 화면 아무 곳에나 끌어다 놓습니다</li>
                  </ol>
                </div>
                <div className="rounded-lg border border-line bg-sunken p-4">
                  <div className="text-[13px] font-semibold text-ink3">한 번에 폴더 하나</div>
                  <div className="mt-1 text-[15px] font-semibold">폴더 선택 버튼</div>
                  <p className="mt-2 text-sm text-ink2">
                    브라우저 선택 창은 폴더를 하나만 고를 수 있습니다. 여러 폴더가 든 상위 폴더를 고르면 그 안에서 넣을 폴더를 체크해 고를 수 있습니다.
                  </p>
                  <Button className="mt-3" onClick={pick}>
                    <Plus /> 폴더 선택
                  </Button>
                </div>
              </div>
            </>
          )}
          <div className="mt-2 text-[13px] text-ink3">지원 형식: <span className="num">{FORMATS}</span></div>
          {reading && <div className="indeterminate mt-3 h-0.5 w-40 rounded-full bg-line" aria-hidden />}
          {p.error && (
            <div role="alert" className="mt-2 text-sm font-medium text-ink">
              {p.error}
            </div>
          )}
          {note && <div role="status" className="mt-2 text-sm text-ink2">{note}</div>}
        </div>
        {ui}

        <Card className="mt-4 flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[13px] text-ink3">{mobile ? '분석할 사진' : '분석할 폴더'}</span>
            {groups.length === 0 && <span className="text-sm text-ink2">{mobile ? '아직 고른 사진이 없습니다' : '아직 넣은 폴더가 없습니다'}</span>}
            {groups.map(([root, n]) => (
              <span key={root} className="inline-flex h-9 items-center gap-2 rounded-md border border-control bg-sunken pr-1 pl-3 text-sm">
                <b className="font-medium">{root}</b>
                <span className="num text-ink2">{formatInt(n)}</span>
                <button type="button" aria-label={`${root} 폴더 빼기`} onClick={() => p.unqueueFolder(root)} className="rounded p-1 text-ink3 hover:text-ink">
                  <X className="size-3.5" />
                </button>
              </span>
            ))}
            {groups.length > 0 && !mobile && <span className="w-full text-[13px] text-ink3">폴더를 더 끌어다 놓거나 [폴더 선택]을 다시 누르면 계속 추가됩니다</span>}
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
            mobile ? ['01', '사진 고르기', '[사진 선택]으로 앨범에서 고릅니다'] : ['01', '폴더 넣기', '여러 폴더는 한꺼번에 끌어다 놓습니다'],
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
          사진과 EXIF는 브라우저 밖으로 나가지 않습니다. 방문 수만 쿠키 없이 집계합니다.
        </p>
        {mobile && <p className="mt-3 text-sm text-ink2">사진이 많으면 PC에서 폴더째 분석한 뒤 QR로 카드를 받는 편이 빠릅니다.</p>}
        <Credit className="mt-12 border-t border-line pt-4" />
      </main>
    </div>
  )
}
