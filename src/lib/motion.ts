import type { CSSProperties } from 'react'

export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Inline style carrying the stagger delay read by the .anim-* classes. */
export const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties
