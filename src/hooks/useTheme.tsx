import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { SCREEN, type ScreenPalette, type ScreenTheme } from '../lib/theme'

const KEY = 'exif-log-theme'

/** Saved choice, else light (spec §12: light is the default; dark is opt-in). */
export function initialTheme(stored: string | null): ScreenTheme {
  return stored === 'dark' ? 'dark' : 'light'
}

const readStored = () => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

const Ctx = createContext<{ theme: ScreenTheme; colors: ScreenPalette; setTheme: (t: ScreenTheme) => void }>({
  theme: 'light',
  colors: SCREEN.light,
  setTheme: () => {},
})

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, set] = useState<ScreenTheme>(() => initialTheme(readStored()))
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', SCREEN[theme].panel)
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', `only ${theme}`)
  }, [theme])
  const setTheme = useCallback((t: ScreenTheme) => {
    set(t)
    try {
      localStorage.setItem(KEY, t)
    } catch {
      /* private mode: keep for this session only */
    }
  }, [])
  return <Ctx.Provider value={{ theme, colors: SCREEN[theme], setTheme }}>{children}</Ctx.Provider>
}

export const useTheme = () => useContext(Ctx)
