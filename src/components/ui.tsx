import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'
import { CREATOR_HANDLE, CREATOR_URL, SHOW_CREDIT } from '../lib/site'

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'default' | 'primary'; size?: 'sm' | 'md' }

/** Neutral buttons; the primary one is achromatic (ink fill), never the accent green. */
export function Button({ variant = 'default', size = 'md', className = '', ...p }: BtnProps) {
  const v = variant === 'primary' ? 'bg-sel text-onsel border-sel hover:opacity-90' : 'bg-panel text-ink border-control hover:bg-sunken'
  const s = size === 'sm' ? 'h-9 px-3 text-sm' : 'h-10 px-4 text-[15px]'
  return (
    <button
      type="button"
      {...p}
      className={`inline-flex items-center justify-center gap-2 rounded-md border whitespace-nowrap font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0 ${v} ${s} ${className}`}
    />
  )
}

export function Logo() {
  return <div className="text-base font-bold tracking-tight whitespace-nowrap">EXIF LOG</div>
}

/** A bordered surface: groups one block of related content (NN/g common region). */
export function Card({ className = '', children, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...p} className={`rounded-[10px] border border-line bg-panel ${className}`}>
      {children}
    </div>
  )
}

export function Section({ title, sub, children, className = '' }: { title: string; sub?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Card className={`min-w-0 px-[22px] py-5 ${className}`}>
      <h3 className="mb-4 flex flex-wrap items-baseline gap-x-2 text-base font-semibold">
        {title}
        {sub && <span className="text-[13px] font-normal text-ink3">{sub}</span>}
      </h3>
      {children}
    </Card>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: { value: T; label: ReactNode }[]
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex overflow-hidden rounded-md border border-control text-[13px]">
      {options.map((o, i) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`inline-flex h-8 items-center gap-1.5 px-3 whitespace-nowrap ${i ? 'border-l border-control' : ''} ${o.value === value ? 'bg-sel font-semibold text-onsel' : 'text-ink2 hover:bg-sunken'} [&_svg]:size-3.5`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  return (
    <Segmented
      label="화면 테마"
      value={theme}
      onChange={setTheme}
      options={[
        { value: 'light', label: <><Sun aria-hidden /><span className="max-sm:sr-only">라이트</span></> },
        { value: 'dark', label: <><Moon aria-hidden /><span className="max-sm:sr-only">다크</span></> },
      ]}
    />
  )
}

export function Header({ children }: { children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 flex h-[60px] items-center justify-between gap-3 border-b border-line bg-panel px-4 sm:px-7">
      <Logo />
      <div className="flex items-center gap-2">
        <ThemeToggle />
        {children}
      </div>
    </header>
  )
}

/** Creator credit; links to the creator's Instagram. */
export function Credit({ className = '' }: { className?: string }) {
  if (!SHOW_CREDIT) return null
  return (
    <p className={`text-[13px] text-ink3 ${className}`}>
      만든 사람{' '}
      <a href={CREATOR_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-ink2 underline underline-offset-3 hover:text-ink">
        @{CREATOR_HANDLE}
      </a>
      <span className="sr-only"> (인스타그램, 새 창)</span>
    </p>
  )
}
