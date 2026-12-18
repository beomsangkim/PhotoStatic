import { useRef, useState } from 'react'
import { Download, Smartphone } from 'lucide-react'
import type { CardData, CardTheme } from '../types/exif'
import { downloadBlob, renderCardPng } from '../lib/exportPng'
import { pngFileName } from '../lib/cardText'
import { buildShareUrl } from '../lib/shareLink'
import { ScaledCard } from './StoryCard'
import { QrModal } from './QrModal'
import { Button, Segmented } from './ui'

export function CardRail({ data, theme, onTheme }: { data: CardData; theme: CardTheme; onTheme: (t: CardTheme) => void }) {
  const card = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [qr, setQr] = useState<string | null>(null)

  const save = async () => {
    if (!card.current) return
    setBusy(true)
    setErr(null)
    try {
      downloadBlob(await renderCardPng(card.current), pngFileName())
    } catch {
      setErr('이미지를 만들지 못했습니다. 다시 시도해 주세요')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="text-[13px] font-semibold">스토리 카드</div>
        <Segmented
          label="카드 테마"
          value={theme}
          onChange={onTheme}
          options={[
            { value: 'dark', label: 'Dark' },
            { value: 'light', label: 'Light' },
          ]}
        />
      </div>
      <ScaledCard ref={card} data={data} width={340} />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="primary" onClick={save} disabled={busy}>
          <Download /> {busy ? '만드는 중…' : 'PNG 저장'}
        </Button>
        <Button onClick={() => setQr(buildShareUrl(data))}>
          <Smartphone /> 휴대폰으로
        </Button>
      </div>
      <div className="mt-2.5 text-xs text-ink3">1080 × 1920 · 현재 필터가 반영됩니다</div>
      {err && (
        <div role="alert" className="mt-2 text-xs text-ink2">
          {err}
        </div>
      )}
      {qr && <QrModal url={qr} onClose={() => setQr(null)} />}
    </div>
  )
}
