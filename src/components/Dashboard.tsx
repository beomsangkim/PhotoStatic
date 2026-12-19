import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, FolderOpen, Images, Plus, RotateCcw, X } from 'lucide-react'
import type { CardTheme, Filters, YearFilter } from '../types/exif'
import type { ExifParser } from '../hooks/useExifParser'
import { mergeShots } from '../lib/merge'
import { UNKNOWN_LENS } from '../lib/normalize'
import { applyFilters, computeStats, filterLabel, filterOptions, pruneFilters, toCardData } from '../lib/aggregate'
import { formatHourRange, formatInt, formatPeriod } from '../lib/format'
import { WEEKDAYS_KO } from '../lib/theme'
import { delay } from '../lib/motion'
import { Button, Card, Credit, Header, Section } from './ui'
import { useFolderIntake } from './FolderIntake'
import { CameraList } from './CameraList'
import { DailyCalendar } from './charts/DailyCalendar'
import { ReadoutStrip } from './Readout'
import { SkipList } from './SkipList'
import { CardRail } from './CardRail'
import { HBarList } from './charts/HBarList'
import { StopColumns } from './charts/StopColumns'
import { HourHeatmap } from './charts/HourHeatmap'

const ALL: Filters = { folder: null, camera: null, year: null }

export function Dashboard({ p }: { p: ExifParser }) {
  const intake = useFolderIntake(p.add)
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
      <Header>
        {p.isSample && <span className="hidden rounded-md border border-line bg-sunken px-2 py-1 text-xs text-ink2 sm:inline">샘플 데이터</span>}
        {p.isSample ? (
          <Button size="sm" onClick={p.reset} aria-label="내 사진 분석하기">
            <FolderOpen /> <span className="max-sm:sr-only">내 사진 분석하기</span>
          </Button>
        ) : (
          <Button size="sm" onClick={intake.mobile ? intake.pickPhotos : intake.pick}>
            {intake.mobile ? <Images /> : <Plus />} <span className="max-sm:sr-only">{intake.mobile ? '사진 추가' : '폴더 추가'}</span>
          </Button>
        )}
        <Button size="sm" onClick={p.reset}>
          <RotateCcw /> <span className="max-sm:sr-only">처음부터 다시</span>
        </Button>
      </Header>
      {intake.ui}

      <div className="mx-auto grid max-w-[1440px] gap-6 grid-cols-[minmax(0,1fr)] px-4 pt-6 pb-12 sm:px-7 lg:grid-cols-[minmax(0,1fr)_360px]">
        <main className="min-w-0 space-y-4">
          <Card className="anim-rise px-[22px] py-5">
            <h1 className="num text-[28px] font-medium tracking-tight">{formatPeriod(s.period) ?? '촬영 날짜 없음'}</h1>
            <dl className="mt-2.5 flex flex-wrap gap-x-7 gap-y-2">
              <div>
                <dt className="text-[13px] text-ink3">사진</dt>
                <dd className="text-[17px] font-semibold">
                  <span className="num">{formatInt(s.shots)}</span>컷
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-ink3">파일</dt>
                <dd className="num text-[17px] font-semibold">{formatInt(s.files)}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-ink3">건너뛴 파일</dt>
                <dd className="text-[17px] font-semibold">
                  <span className="num">{formatInt(skipped.length)}</span>
                  {skipped.length > 0 && (
                    <button type="button" aria-expanded={showSkips} onClick={() => setShowSkips((v) => !v)} className="ml-2 text-sm font-medium underline underline-offset-3 hover:text-ink2">
                      {showSkips ? '목록 닫기' : '목록 보기'}
                    </button>
                  )}
                </dd>
              </div>
            </dl>
            {showSkips && skipped.length > 0 && <SkipList items={skipped} />}

            <div className="mt-[18px] flex flex-wrap items-center gap-x-3 gap-y-2.5 border-t border-line pt-4">
              <span className="text-[13px] text-ink3">폴더</span>
              <div className="flex max-w-full flex-wrap overflow-hidden rounded-md border border-control">
                <FolderItem on={f.folder === null} onClick={() => setF({ ...f, folder: null })}>
                  전체
                </FolderItem>
                {opts.folders.map((o) => (
                  <FolderItem key={o.value} on={f.folder === o.value} onClick={() => setF({ ...f, folder: f.folder === o.value ? null : o.value })} onRemove={() => p.removeFolder(o.value)} removeLabel={`${o.value} 폴더를 결과에서 빼기`}>
                    {o.value} <span className="num font-normal">{formatInt(o.count)}</span>
                  </FolderItem>
                ))}
              </div>
              <div className="flex flex-wrap gap-2.5 sm:ml-2">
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
            </div>
          </Card>

          {(intake.reading || intake.note) && (
            <div role="status" className="rounded-[10px] border border-control bg-panel px-[22px] py-3.5 text-sm text-ink2">
              {intake.reading ? '폴더를 읽는 중입니다…' : intake.note}
            </div>
          )}

          {p.error && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-control bg-panel px-[22px] py-3.5 text-sm">
              <span>{p.error}</span>
              <Button size="sm" onClick={p.start}>
                다시 시도
              </Button>
            </div>
          )}

          {s.shots === 0 ? (
            <Card className="px-6 py-12 text-center">
              <div className="text-base font-medium">이 조건에 맞는 사진이 없습니다</div>
              <Button className="mt-4" size="sm" onClick={() => setF(ALL)}>
                필터 초기화
              </Button>
            </Card>
          ) : (
            <>
              <div className="anim-rise" style={delay(80)}>
                <ReadoutStrip s={s} />
              </div>
              {s.cameras.length > 0 && (
                <div className="anim-rise" style={delay(110)}>
                  <Section title="카메라" sub={`${formatInt(s.cameras.length)}대 · 누르면 그 카메라만 봅니다`}>
                    <CameraList cameras={s.cameras} active={f.camera} onPick={(camera) => setF({ ...f, camera })} />
                  </Section>
                </div>
              )}
              <div className="anim-rise grid gap-4 md:grid-cols-2" style={delay(140)}>
                <Section title="화각" sub={s.focalFallbackRatio > 0.2 ? '35mm 환산 (일부는 실제 초점거리)' : '35mm 환산'}>
                  <HBarList data={s.focalBins} labelWidth={80} monoLabels />
                </Section>
                <Section title="렌즈" sub={`${formatInt(s.lensKinds)}종`}>
                  <HBarList data={s.lensShares} labelWidth={190} />
                  {s.lensShares.some((l) => l.label === UNKNOWN_LENS) && (
                    <p className="mt-3 text-[13px] text-ink2">
                      {UNKNOWN_LENS}: 사진에 렌즈 이름이 기록되지 않았습니다. 수동 렌즈나 어댑터로 단 렌즈, 렌즈 정보를 남기지 않는 일부 카메라에서 이렇게 나옵니다.
                    </p>
                  )}
                </Section>
                <Section title="조리개" sub="가까운 스톱으로 묶음">
                  <StopColumns data={s.apertureStops} />
                </Section>
                <Section title="셔터스피드" sub="가까운 스톱으로 묶음">
                  <StopColumns data={s.shutterStops} />
                </Section>
              </div>
              {s.daily && (
                <div className="anim-rise" style={delay(170)}>
                  <Section title="일별 촬영량" sub={<>최근 53주 중 찍은 날 <span className="num font-medium text-ink">{formatInt(s.daily.counts.filter((n) => n > 0).length)}</span>일</>}>
                    <DailyCalendar daily={s.daily} />
                  </Section>
                </div>
              )}
              <div className="anim-rise" style={delay(200)}>
                <Section
                  title="촬영 시간대와 요일"
                  sub={
                    s.peakHour !== null && (
                      <>
                        가장 많이 찍은 시간 <span className="num font-medium text-ink">{formatHourRange(s.peakHour)}</span>
                        {s.peakWeekday !== null && `, ${WEEKDAYS_KO[s.peakWeekday]}요일`}
                      </>
                    )
                  }
                >
                  {s.peakHour === null ? <div className="text-sm text-ink2">촬영 시각이 기록된 사진이 없습니다</div> : <HourHeatmap heat={s.heat} hours={s.hours} />}
                </Section>
              </div>
            </>
          )}
        </main>

        <aside>
          <div className="anim-rise lg:sticky lg:top-[84px]" style={delay(120)}>
            <CardRail data={card} theme={theme} onTheme={setTheme} />
            <Credit className="mt-3 px-1" />
          </div>
        </aside>
      </div>

      {toast && (
        <div role="status" className="anim-rise fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-4 rounded-md bg-sel px-4 py-3 text-sm text-onsel shadow-lg">
          {toast} 폴더를 결과에서 뺐습니다
          <button
            type="button"
            className="font-semibold underline underline-offset-3"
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

function FolderItem({ on, onClick, onRemove, removeLabel, children }: { on: boolean; onClick: () => void; onRemove?: () => void; removeLabel?: string; children: React.ReactNode }) {
  return (
    <span className={`-ml-px inline-flex h-9 items-center border-l border-control text-sm first:ml-0 first:border-l-0 ${on ? 'bg-sel font-semibold text-onsel' : 'text-ink2 hover:bg-sunken'}`}>
      <button type="button" aria-pressed={on} onClick={onClick} className={`flex h-full items-center gap-2 ${onRemove ? 'pr-1 pl-3' : 'px-3.5'}`}>
        {children}
      </button>
      {onRemove && (
        <button type="button" aria-label={removeLabel} onClick={onRemove} className="mr-1.5 rounded p-1 opacity-75 hover:opacity-100">
          <X className="size-3.5" />
        </button>
      )}
    </span>
  )
}

function Select({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <label className="relative inline-flex h-9 items-center gap-2.5 rounded-md border border-control bg-panel pr-8 pl-3 text-sm hover:bg-sunken">
      <span className="text-ink3">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="max-w-[200px] appearance-none bg-transparent font-medium text-ink outline-none [&>option]:bg-panel">
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 size-4 text-ink2" />
    </label>
  )
}
