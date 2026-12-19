import { useEffect, useRef, useState } from 'react'
import { Download, Share } from 'lucide-react'
import type { CardData, CardTheme } from '../types/exif'
import { downloadBlob, renderCardPng } from '../lib/exportPng'
import { pngFileName } from '../lib/cardText'
import { ScaledCard } from './StoryCard'
import { Button, Credit, Logo, Segmented, ThemeToggle } from './ui'

const home = () => location.origin + location.pathname

export function MobileCardView({ data }: { data: CardData | null }) {
  const card = useRef<HTMLDivElement>(null)
  const [theme, setTheme] = useState<CardTheme>(data?.theme ?? 'dark')
  const [width, setWidth] = useState(() => Math.min(420, window.innerWidth - 32))
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [canShare, setCanShare] = useState(false)

  useEffect(() => {
    const r = () => setWidth(Math.min(420, window.innerWidth - 32))
    window.addEventListener('resize', r)
    try {
      setCanShare(!!navigator.canShare?.({ files: [new File([''], 'x.png', { type: 'image/png' })] }))
    } catch {
      setCanShare(false)
    }
    return () => window.removeEventListener('resize', r)
  }, [])

  if (!data)
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
        <Logo />
        <p className="text-base font-semibold">카드 링크를 읽을 수 없습니다</p>
        <p className="text-sm text-ink2">QR을 다시 스캔하거나 링크를 다시 받아 주십시오.</p>
        <a href={home()} className="text-[13px] text-ink2 underline underline-offset-3">
          내 사진 분석하기
        </a>
        <Credit />
      </div>
    )

  const d = { ...data, theme }
  const make = async (fn: (b: Blob) => Promise<void> | void) => {
    if (!card.current) return
    setBusy(true)
    setMsg(null)
    try {
      await fn(await renderCardPng(card.current))
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') setMsg('이미지를 만들지 못했습니다. 다시 시도해 주십시오')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-[452px] flex-col px-4 pt-4 pb-8">
      <div className="flex items-center justify-between">
        <Logo />
        <ThemeToggle />
      </div>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-sm font-semibold">카드 색</span>
        <Segmented
          label="카드 색"
          value={theme}
          onChange={setTheme}
          options={[
            { value: 'dark', label: 'Dark' },
            { value: 'light', label: 'Light' },
          ]}
        />
      </div>
      <div className="mt-4 flex justify-center">
        <ScaledCard ref={card} data={d} width={width} />
      </div>
      <div className="sticky bottom-0 -mx-4 mt-4 grid gap-2 border-t border-line bg-bg px-4 pt-3 pb-4">
        {canShare && (
          <Button
            variant="primary"
            disabled={busy}
            onClick={() => make((b) => navigator.share({ files: [new File([b], pngFileName(), { type: 'image/png' })] }))}
          >
            <Share /> 공유하기
          </Button>
        )}
        <Button variant={canShare ? 'default' : 'primary'} disabled={busy} onClick={() => make((b) => downloadBlob(b, pngFileName()))}>
          <Download /> {busy ? '만드는 중…' : '이미지 저장'}
        </Button>
      </div>
      {msg && (
        <p role="alert" className="mt-2 text-sm text-ink">
          {msg}
        </p>
      )}
      <a href={home()} className="mt-6 text-center text-sm text-ink2 underline underline-offset-3">
        내 사진도 분석하기
      </a>
      <Credit className="mt-4 text-center" />
    </div>
  )
}
