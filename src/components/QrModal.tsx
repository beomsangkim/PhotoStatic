import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { X } from 'lucide-react'
import { Button } from './ui'

export function QrModal({ url, onClose }: { url: string; onClose: () => void }) {
  const [img, setImg] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const closeBtn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    QRCode.toDataURL(url, { margin: 1, width: 480, errorCorrectionLevel: 'M', color: { dark: '#0A0B0A', light: '#FFFFFF' } }).then(setImg, () => setImg(null))
  }, [url])
  useEffect(() => {
    closeBtn.current?.focus()
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="qr-title" className="w-[360px] rounded-[10px] border border-line bg-panel p-5 shadow-lg">
        <div className="flex items-center justify-between">
          <h2 id="qr-title" className="text-base font-semibold">
            휴대폰으로 보내기
          </h2>
          <button ref={closeBtn} type="button" aria-label="닫기" onClick={onClose} className="rounded p-1 text-ink3 hover:text-ink">
            <X className="size-4" />
          </button>
        </div>
        <div className="mt-4 flex justify-center rounded-md border border-line bg-white p-3">
          {img ? <img src={img} alt="카드 링크 QR 코드" width={240} height={240} /> : <div className="size-[240px]" />}
        </div>
        <p className="mt-3 text-sm text-ink">휴대폰 카메라로 스캔하세요</p>
        <p className="mt-1 text-[13px] text-ink2">링크에는 카드에 보이는 내용(집계 숫자, 기종·렌즈·필터 이름)만 담깁니다. 사진은 포함되지 않습니다.</p>
        <Button
          className="mt-4 w-full"
          onClick={() =>
            navigator.clipboard?.writeText(url).then(
              () => setCopied(true),
              () => setCopied(false),
            )
          }
        >
          {copied ? '복사했습니다' : '링크 복사'}
        </Button>
      </div>
    </div>
  )
}
