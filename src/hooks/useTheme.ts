import { useEffect, useState } from 'react'

export type Theme = 'system' | 'light' | 'dark'

const read = (): Theme => {
  try {
    return (localStorage.getItem('shiftlog-theme') as Theme) || 'system'
  } catch {
    return 'system'
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(read)
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && media.matches)
      document.documentElement.classList.toggle('dark', dark)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#020617' : '#f1f5f9')
    }
    apply()
    try {
      localStorage.setItem('shiftlog-theme', theme)
    } catch {
      /* ignore */
    }
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])
  return [theme, setTheme] as const
}
