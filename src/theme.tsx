import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { theme as antdTheme, type ThemeConfig } from 'antd'

/** Фирменный розово-фиолетовый (ТЗ). Ant Design сам выводит из него оттенки для обеих тем. */
export const BRAND = '#a21caf'

type Mode = 'light' | 'dark'
const KEY = 'tasodif_admin_theme'

const ThemeContext = createContext<{ mode: Mode; toggle: () => void }>({ mode: 'light', toggle: () => {} })

const initialMode = (): Mode => {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    /* нет доступа к хранилищу */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>(initialMode)

  useEffect(() => {
    document.documentElement.dataset.theme = mode
    try {
      localStorage.setItem(KEY, mode)
    } catch {
      /* ignore */
    }
  }, [mode])

  return (
    <ThemeContext.Provider value={{ mode, toggle: () => setMode((m) => (m === 'light' ? 'dark' : 'light')) }}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useThemeMode = () => useContext(ThemeContext)

export const themeConfig = (mode: Mode): ThemeConfig => ({
  algorithm: mode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
  token: {
    colorPrimary: mode === 'dark' ? '#d946ef' : BRAND,
    borderRadius: 8,
    fontFamily: "Inter, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  },
})
