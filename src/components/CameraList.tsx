import type { CameraStat } from '../types/exif'
import { formatInt } from '../lib/format'
import { delay } from '../lib/motion'

/** Every camera by use; each row shows its main lens and focal length, and clicking filters to that camera. */
export function CameraList({ cameras, active, onPick }: { cameras: CameraStat[]; active: string | null; onPick: (camera: string | null) => void }) {
  const max = Math.max(1, ...cameras.map((c) => c.count))
  return (
    <ul>
      {cameras.map((c, i) => {
        const on = active === c.label
        const detail = [
          c.lens && `주 렌즈 ${c.lens}${c.lensKinds > 1 ? ` (${c.lensPct}%)` : ''}`,
          c.lensKinds > 1 && `렌즈 ${c.lensKinds}종`,
          c.focalMm && `주 화각 ${c.focalMm}`,
        ].filter(Boolean)
        return (
          <li key={c.label} className="border-t border-line first:border-t-0">
            <button
              type="button"
              aria-pressed={on}
              title={on ? '카메라 필터 해제' : `${c.label}만 보기`}
              onClick={() => onPick(on ? null : c.label)}
              className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 rounded-md px-2 py-2.5 text-left hover:bg-sunken sm:grid-cols-[minmax(0,200px)_minmax(0,1fr)_auto] ${on ? 'bg-sunken' : ''}`}
            >
              <span className={`text-sm leading-snug [overflow-wrap:anywhere] ${i === 0 || on ? 'font-semibold' : 'font-medium'}`}>{c.label}</span>
              <span className="order-last col-span-2 h-2.5 rounded-[3px] bg-track sm:order-none sm:col-span-1">
                <span className={`anim-grow-x block h-full rounded-[3px] ${i === 0 ? 'bg-accent' : 'bg-bar'}`} style={{ ...delay(120 + i * 50), width: `${(c.count / max) * 100}%` }} />
              </span>
              <span className="num text-right text-[13px] whitespace-nowrap">
                {formatInt(c.count)} <span className="text-ink2">{c.pct}%</span>
              </span>
              {detail.length > 0 && <span className="order-last col-span-2 text-[13px] text-ink2 [overflow-wrap:anywhere] sm:col-start-2 sm:col-span-2">{detail.join(' · ')}</span>}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
