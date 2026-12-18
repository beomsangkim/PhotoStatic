import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Plus, RotateCcw, X } from 'lucide-react'
import type { CardTheme, Filters, YearFilter } from '../types/exif'
import type { ExifParser } from '../hooks/useExifParser'
import { mergeShots } from '../lib/merge'
import { applyFilters, computeStats, filterLabel, filterOptions, pruneFilters, toCardData } from '../lib/aggregate'
import { formatHourRange, formatInt, formatPeriod } from '../lib/format'
import { WEEKDAYS_KO } from '../lib/theme'
import { delay } from '../lib/motion'
import { Button, Logo, Section } from './ui'
import { FolderInput } from './FolderInput'
import { ReadoutStrip } from './Readout'
import { SkipList } from './SkipList'
import { CardRail } from './CardRail'
import { HBarList } from './charts/HBarList'
import { StopColumns } from './charts/StopColumns'
import { HourHeatmap } from './charts/HourHeatmap'

const ALL: Filters = { folder: null, camera: null, year: null }

export function Dashboard({ p }: { p: ExifParser }) {
  const input = useRef<HTMLInputElement>(null)
  const [f, setF] = useState<Filters>(ALL)
  const [theme, setTheme] = useState<CardTheme>('dark')
  const [showSkips, setShowSkips] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const shots = useMemo(() => mergeShots(p.records), [p.records])
  const opts = useMemo(() => filterOptions(shots, f), [shots, f])
  const view = useMemo(() => applyFilters(shots, f), [shots, f])
  const s = useMemo(() => computeStats(view), [view])
  const card = useMemo(() => toCardData(s, filterLabel(f), theme), [s, f, theme])
  const skipped = f.folder === null ? p.skipped : p.skipped.filter((x) => x.rootFolder === f.folder)
  const lensKinds = useMemo(() => new Set(view.map((x) => x.lens)).size, [view])

  // Drop filter values that no longer exist (e.g. after removing a folder).
  useEffect(() => {
    const next = pruneFilters(f, opts)
    if (next !== f) setF(next)
  }, [f, opts])

  // Undo toast for the last removed folder, visible ~6s.
  useEffect(() => {
    if (!p.lastRemoved) return setToast(null)
    setToast(p.lastRemoved.root)
    const t = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(t)
  }, [p.lastRemoved])

  const yearValue = f.year === null ? '' : String(f.year)
  const parseYear = (v: string): YearFilter => (v === '' ? null : v === 'none' ? 'none' : Number(v))

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-bg px-6">
        <div className="flex items-center gap-3">
          <Logo />
          {p.isSample && <span className="rounded border border-line px-1.5 py-0.5 text-[11px] text-ink2">샘플 데이터</span>}
        </div>
        <div className="flex gap-2">
          {p.isSample ? (
            <Button size="sm" onClick={p.reset}>
              내 사진으로 분석
            </Button>
          ) : (
            <Button size="sm" onClick={() => input.current?.click()}>
              <Plus /> 폴더 추가
            </Button>
          )}
          <Button size="sm" onClick={p.reset}>
            <RotateCcw /> 새로 분석
          </Button>
        </div>
      </header>
      <FolderInput ref={input} onFiles={(files) => files.length && p.add(files)} />

      <div className="mx-auto grid max-w-[1440px] gap-x-10 px-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <main className="min-w-0 pt-8 pb-16">
          <div className="anim-rise">
            <div className="num text-[28px] font-medium tracking-tight">{formatPeriod(s.period) ?? '날짜 정보 없음'}</div>
            <div className="mt-1 text-[13px] text-ink2">
              <b className="num font-medium text-ink">{formatInt(s.shots)}</b>컷 · 파일 <span className="num">{formatInt(s.files)}</span> · 스킵{' '}
              <span className="num">{formatInt(skipped.length)}</span>
              {skipped.length > 0 && (
                <>
                  {' · '}
                  <button type="button" aria-expanded={showSkips} onClick={() => setShowSkips((v) => !v)} className="text-ink underline decoration-bar underline-offset-3 hover:decoration-ink">
                    스킵 목록
                  </button>
                </>
              )}
            </div>
            {showSkips && skipped.length > 0 && <SkipList items={skipped} />}
          </div>

          <div className="anim-rise mt-6 flex flex-wrap items-center gap-2" style={delay(40)}>
            <Chip on={f.folder === null} onClick={() => setF({ ...f, folder: null })}>
              전체 폴더
            </Chip>
            {opts.folders.map((o) => (
              <Chip key={o.value} on={f.folder === o.value} onClick={() => setF({ ...f, folder: f.folder === o.value ? null : o.value })} onRemove={() => p.removeFolder(o.value)} removeLabel={`${o.value} 폴더 빼기`}>
                {o.value} <span className="num text-ink2">{formatInt(o.count)}</span>
              </Chip>
            ))}
            <span className="mx-1 h-5 w-px bg-line" />
            <Select label="카메라" value={f.camera ?? ''} onChange={(v) => setF({ ...f, camera: v || null })}>
              <option value="">전체</option>
              {opts.cameras.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.value} ({formatInt(o.count)})
                </option>
              ))}
            </Select>
            <Select label="연도" value={yearValue} onChange={(v) => setF({ ...f, year: parseYear(v) })}>
              <option value="">전체</option>
              {opts.years.map((o) => (
                <option key={String(o.value)} value={String(o.value)}>
                  {o.value === 'none' ? '날짜 없음' : o.value} ({formatInt(o.count)})
                </option>
              ))}
            </Select>
          </div>

          {p.error && (
            <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded border border-line bg-panel px-4 py-3 text-[13px]">
              <span>{p.error}</span>
              <Button size="sm" onClick={p.start}>
                다시 시도
              </Button>
            </div>
          )}

          {s.shots === 0 ? (
            <div className="mt-16 border-t border-line pt-10 text-center">
              <div className="text-[15px]">해당 조건의 사진이 없습니다</div>
              <Button className="mt-4" size="sm" onClick={() => setF(ALL)}>
                필터 초기화
              </Button>
            </div>
          ) : (
            <>
              <div className="anim-rise mt-8" style={delay(80)}>
                <ReadoutStrip s={s} />
              </div>
              <div className="anim-rise mt-10 grid gap-x-12 gap-y-10 md:grid-cols-2" style={delay(140)}>
                <Section title="화각" sub={s.focalFallbackRatio > 0.2 ? '35mm 환산 · 일부 실제 초점거리 기준' : '35mm 환산'}>
                  <HBarList data={s.focalBins} labelWidth={72} monoLabels />
                </Section>
                <Section title="렌즈" sub={`${formatInt(lensKinds)}종`}>
                  <HBarList data={s.lensShares} labelWidth={180} />
                </Section>
                <Section title="조리개" sub="가까운 스톱">
                  <StopColumns data={s.apertureStops} />
                </Section>
                <Section title="셔터스피드" sub="가까운 스톱">
                  <StopColumns data={s.shutterStops} />
                </Section>
              </div>
              <div className="anim-rise mt-10" style={delay(200)}>
                <Section
                  title="촬영 시간대 · 요일"
                  sub={
                    s.peakHour !== null && (
                      <>
                        피크 <span className="num text-ink">{formatHourRange(s.peakHour)}</span>
                        {s.peakWeekday !== null && ` · ${WEEKDAYS_KO[s.peakWeekday]}요일`}
                      </>
                    )
                  }
                >
                  {s.peakHour === null ? <div className="text-[13px] text-ink3">촬영 시각 정보가 없습니다</div> : <HourHeatmap heat={s.heat} hours={s.hours} />}
                </Section>
              </div>
            </>
          )}
        </main>

        <aside className="pb-16 lg:pt-8">
          <div className="anim-rise lg:sticky lg:top-[88px]" style={delay(120)}>
            <CardRail data={card} theme={theme} onTheme={setTheme} />
          </div>
        </aside>
      </div>

      {toast && (
        <div role="status" className="anim-rise fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-4 rounded border border-line bg-panel px-4 py-2.5 text-[13px] text-ink2">
          {toast} 폴더를 뺐습니다
          <button
            type="button"
            className="text-ink underline underline-offset-3"
            onClick={() => {
              p.restoreFolder()
              setToast(null)
            }}
          >
            되돌리기
          </button>
        </div>
      )}
    </div>
  )
}

function Chip({ on, onClick, onRemove, removeLabel, children }: { on: boolean; onClick: () => void; onRemove?: () => void; removeLabel?: string; children: React.ReactNode }) {
  return (
    <span className={`inline-flex h-8 items-center rounded border text-[13px] ${on ? 'border-ink2 bg-line text-ink' : 'border-line text-ink2 hover:border-ink3'}`}>
      <button type="button" aria-pressed={on} onClick={onClick} className={`flex h-full items-center gap-2 ${onRemove ? 'pr-1 pl-3' : 'px-3'}`}>
        {children}
      </button>
      {onRemove && (
        <button type="button" aria-label={removeLabel} onClick={onRemove} className="mr-1 rounded p-1 text-ink3 hover:text-ink">
          <X className="size-3.5" />
        </button>
      )}
    </span>
  )
}

function Select({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <label className="relative inline-flex h-8 items-center gap-2 rounded border border-line pr-7 pl-3 text-[13px] hover:border-ink3">
      <span className="text-ink3">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="max-w-[180px] appearance-none bg-transparent text-ink outline-none [&>option]:bg-panel">
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 size-3.5 text-ink3" />
    </label>
  )
}
