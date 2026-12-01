import { useEffect, useState } from 'react'
import { Sun, Moon } from 'lucide-react'

// Light/dark switch for the public spectator pages only. The theme attribute is set
// while a spectator page is mounted and removed when leaving, so the rest of the app is untouched.
function read() {
  try { return localStorage.getItem('sylve-theme') === 'light' ? 'light' : 'dark' } catch { return 'dark' }
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(read)
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'light') root.setAttribute('data-theme', 'light')
    else root.removeAttribute('data-theme')
    return () => root.removeAttribute('data-theme')
  }, [theme])
  const flip = () => {
    const next = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    try { localStorage.setItem('sylve-theme', next) } catch { /* ignore */ }
  }
  return (
    <button
      type="button"
      onClick={flip}
      aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
      className="shrink-0 grid place-items-center w-8 h-8 rounded-lg border border-white/10 text-white/60 hover:text-white hover:border-accent/50 transition"
    >
      {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
    </button>
  )
}
