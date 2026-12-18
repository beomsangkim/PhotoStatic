import type { ButtonHTMLAttributes, ReactNode } from 'react'

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'default' | 'primary'; size?: 'sm' | 'md' }

/** Neutral buttons; the primary one is achromatic (ink on bg), never the accent green. */
export function Button({ variant = 'default', size = 'md', className = '', ...p }: BtnProps) {
  const v =
    variant === 'primary'
      ? 'bg-ink text-bg border-ink hover:bg-white'
      : 'bg-panel text-ink border-line hover:border-ink3'
  const s = size === 'sm' ? 'h-8 px-3 text-[13px]' : 'h-10 px-4 text-sm'
  return (
    <button
      type="button"
      {...p}
      className={`inline-flex items-center justify-center gap-2 rounded border font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0 ${v} ${s} ${className}`}
    />
  )
}

export function Logo() {
  return <div className="num text-[13px] font-medium tracking-[.24em]">EXIF LOG</div>
}

export function Section({ title, sub, children }: { title: string; sub?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0 border-t border-line pt-4">
      <h3 className="mb-4 flex items-baseline gap-2 text-[13px] font-semibold">
        {title}
        {sub && <span className="text-xs font-normal text-ink3">{sub}</span>}
      </h3>
      {children}
    </section>
  )
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded border border-line p-0.5 text-xs">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`rounded-[3px] px-2.5 py-1 ${o.value === value ? 'bg-line text-ink' : 'text-ink3 hover:text-ink2'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
