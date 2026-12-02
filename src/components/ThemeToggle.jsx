import { useEffect, useRef, useState } from 'react'
import { Palette, Sun, Moon, Check } from 'lucide-react'
import { COLORWAYS, PRESETS, applyAppearance, readAppearance, saveAppearance } from '../lib/theme'

// Appearance menu: light or dark, plus an accent colour (presets or any custom colour).
export default function ThemeToggle({ className = '', align = 'right' }) {
  const [open, setOpen] = useState(false)
  const [ap, setAp] = useState(readAppearance)
  const box = useRef(null)
  const [pos, setPos] = useState({ top: 0, left: 0 })

  useEffect(() => { applyAppearance(ap) }, [ap])
  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  const update = (patch) => {
    const next = { ...ap, ...patch }
    setAp(next)
    saveAppearance(next)
  }
  const isPreset = ap.scheme || PRESETS.some((c) => c.hex === ap.accent)

  return (
    <div ref={box} className="relative shrink-0">
      <button
        type="button"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          const w = 256
          const left = Math.max(8, Math.min(window.innerWidth - w - 8, align === 'left' ? r.left : r.right - w))
          const top = r.bottom + 8 + 300 > window.innerHeight ? Math.max(8, r.top - 8 - 300) : r.bottom + 8
          setPos({ top, left })
          setOpen((o) => !o)
        }}
        aria-label="Appearance: mode and colors"
        aria-expanded={open}
        className={`grid place-items-center w-8 h-8 rounded-lg border border-white/10 text-white/60 hover:text-white hover:border-accent/50 transition ${className}`}
      >
        <Palette className="w-4 h-4" />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Appearance"
          style={{ top: pos.top, left: pos.left }}
          className="fixed z-[60] w-64 rounded-2xl border border-line-strong bg-panel p-4 shadow-2xl"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint mb-2">Mode</p>
          <div className="grid grid-cols-2 gap-2 mb-4">
            {[['light', 'Light', Sun], ['dark', 'Dark', Moon]].map(([m, label, Icon]) => (
              <button
                key={m}
                type="button"
                onClick={() => update({ mode: m, scheme: null })}
                aria-pressed={!ap.scheme && ap.mode === m}
                className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition ${!ap.scheme && ap.mode === m ? 'border-accent bg-accent-soft text-accent' : 'border-line-strong text-ink-dim hover:text-ink'}`}
              >
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint mb-2">Color</p>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => update({ accent: c.hex, scheme: null })}
                aria-label={c.name}
                title={c.name}
                className="relative w-8 h-8 rounded-full border border-white/20 grid place-items-center transition hover:scale-110"
                style={{ background: c.hex }}
              >
                {!ap.scheme && ap.accent === c.hex && <Check className="w-4 h-4 text-[#ffffff] drop-shadow" />}
              </button>
            ))}
            <label
              title="Pick any color"
              className={`relative w-8 h-8 rounded-full border grid place-items-center cursor-pointer overflow-hidden transition hover:scale-110 ${!isPreset ? 'border-accent' : 'border-white/20'}`}
              style={{ background: isPreset ? 'conic-gradient(#f43f5e, #eab308, #10b981, #3b82f6, #8b5cf6, #f43f5e)' : ap.accent }}
            >
              <input
                type="color"
                value={ap.accent}
                onChange={(e) => update({ accent: e.target.value.toLowerCase(), scheme: null })}
                aria-label="Custom color"
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              {!isPreset && <Check className="w-4 h-4 text-[#ffffff] drop-shadow pointer-events-none" />}
            </label>
          </div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint mt-4 mb-2">Colorways</p>
          <div className="space-y-2">
            {COLORWAYS.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => update({ scheme: c.key })}
                aria-pressed={ap.scheme === c.key}
                className={`w-full flex items-center gap-3 rounded-lg border px-3 py-2 text-left text-sm font-medium transition ${ap.scheme === c.key ? 'border-accent bg-accent-soft text-ink' : 'border-line-strong text-ink-dim hover:text-ink'}`}
              >
                <span className="flex -space-x-1.5">
                  {c.swatch.map((h) => <i key={h} className="w-4 h-4 rounded-full border border-white/30" style={{ background: h }} />)}
                </span>
                {c.name}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-ink-faint">Saved on this device.</p>
        </div>
      )}
    </div>
  )
}
