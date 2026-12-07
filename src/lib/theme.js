// Appearance: light/dark mode plus an accent colour the user picks (preset or custom).
// Saved on the device. Colours are CSS variables, so every page follows the choice.
const KEY = 'sylve-appearance'
const OLD_KEY = 'sylve-theme'
export const DEFAULT_ACCENT = '#10b981'

// Ready-made colorways: a full set of colours, not just an accent.
export const COLORWAYS = [
  {
    key: 'bottle-bone',
    mode: 'dark',
    name: 'Bottle green and bone',
    swatch: ['#006a4e', '#e3dac9', '#e34234'],
    vars: {
      '--color-page': '#004d39', '--color-panel': '#005a43', '--color-panel-alt': '#0a6a50', '--color-panel-raised': '#0a6049',
      '--color-line': '#1f7e63', '--color-line-strong': '#3a977c',
      '--color-ink': '#f3eee0', '--color-ink-dim': '#cbd9cd', '--color-ink-faint': '#b6d2c5',
      '--color-accent': '#e3dac9', '--color-accent-strong': '#d3c8b0', '--color-accent-soft': '#0e6b52', '--color-on-accent': '#10241b',
      '--color-live': '#ff8f80', '--color-live-soft': '#6b2a22', '--color-on-live': '#2e0a0c',
      '--color-emerald-200': '#f3ecde', '--color-emerald-300': '#ece3d2', '--color-emerald-400': '#efe7d8', '--color-emerald-500': '#e3dac9',
      '--color-emerald-600': '#d3c8b0', '--color-emerald-700': '#0b6a4f', '--color-emerald-800': '#005a43', '--color-emerald-900': '#003d2e',
      '--color-scrim': '#00241a', '--void-base': '#005a42', '--void-tint': '#003a2b',
    },
  },
  {
    key: 'sand-cobalt',
    mode: 'light',
    name: 'Sand, terracotta, cobalt',
    swatch: ['#c2b280', '#e2725b', '#0047ab'],
    vars: {
      '--color-page': '#f3ecd9', '--color-panel': '#faf5e6', '--color-panel-alt': '#ede4cc', '--color-panel-raised': '#e8dec2',
      '--color-line': '#d9cca3', '--color-line-strong': '#c2b280',
      '--color-ink': '#1f1a10', '--color-ink-dim': '#51482f', '--color-ink-faint': '#62573a',
      '--color-white': '#1f1a10', '--color-black': '#f7f1e1',
      '--color-accent': '#0047ab', '--color-accent-strong': '#003a8c', '--color-accent-soft': '#dbe6f7', '--color-on-accent': '#ffffff',
      '--color-live': '#a3381f', '--color-live-soft': '#f6ddd3', '--color-on-live': '#ffffff',
      '--color-emerald-200': '#0b2f6b', '--color-emerald-300': '#0a3d8f', '--color-emerald-400': '#0047ab', '--color-emerald-500': '#0047ab',
      '--color-emerald-600': '#003a8c', '--color-emerald-700': '#00306f', '--color-emerald-800': '#002856', '--color-emerald-900': '#001f45',
      '--color-scrim': '#2a2310', '--void-base': '#f7f1e1', '--void-tint': '#e8dcbc',
    },
  },
  {
    key: 'indigo-celadon',
    mode: 'dark',
    name: 'Indigo, celadon, gold',
    swatch: ['#4b0082', '#ace1af', '#d4af37'],
    vars: {
      '--color-page': '#150a2b', '--color-panel': '#1d0f3a', '--color-panel-alt': '#231245', '--color-panel-raised': '#2d1a56',
      '--color-line': '#3d2a6b', '--color-line-strong': '#54408a',
      '--color-ink': '#f3eefb', '--color-ink-dim': '#c9bfe0', '--color-ink-faint': '#b3a8d4',
      '--color-accent': '#ace1af', '--color-accent-strong': '#8fcf94', '--color-accent-soft': '#2e1b5c', '--color-on-accent': '#14102a',
      '--color-live': '#d4af37', '--color-live-soft': '#4a3a12', '--color-on-live': '#1a1a14',
      '--color-emerald-200': '#e6f6e7', '--color-emerald-300': '#c9ecca', '--color-emerald-400': '#b7e6ba', '--color-emerald-500': '#ace1af',
      '--color-emerald-600': '#8fcf94', '--color-emerald-700': '#4b2a96', '--color-emerald-800': '#34206a', '--color-emerald-900': '#231245',
      '--color-scrim': '#0a0418', '--void-base': '#2b1260', '--void-tint': '#12072a',
    },
  },
]

export const PRESETS = [
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Yellow', hex: '#eab308' },
  { name: 'Violet', hex: '#8b5cf6' },
  { name: 'Blue', hex: '#3b82f6' },
  { name: 'Rose', hex: '#f43f5e' },
  { name: 'Orange', hex: '#f97316' },
  { name: 'Teal', hex: '#14b8a6' },
]

const isHex = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v)

export function readAppearance() {
  try {
    const j = JSON.parse(localStorage.getItem(KEY))
    if (j) return { mode: j.mode === 'light' ? 'light' : 'dark', accent: isHex(j.accent) ? j.accent.toLowerCase() : DEFAULT_ACCENT, scheme: COLORWAYS.some((c) => c.key === j.scheme) ? j.scheme : null }
  } catch { /* ignore */ }
  try {
    if (localStorage.getItem(OLD_KEY) === 'light') return { mode: 'light', accent: DEFAULT_ACCENT, scheme: null }
  } catch { /* ignore */ }
  return { mode: 'dark', accent: DEFAULT_ACCENT, scheme: null }
}

function hexToHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  let h = 0, s = 0
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1))
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return [h, s * 100, l * 100]
}

function hsl(h, s, l) {
  return `hsl(${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}%)`
}

function luminance(h, s, l) {
  // approximate relative luminance of an hsl colour
  const c = (1 - Math.abs(2 * (l / 100) - 1)) * (s / 100)
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l / 100 - c / 2
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  const f = (v) => { v += m; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}

const STOPS = { 200: 86, 300: 76, 400: 62, 500: 48, 600: 38, 700: 30, 800: 24, 900: 19 }
const VARS = [
  '--color-white', '--color-black',
  '--color-emerald-200', '--color-emerald-300', '--color-emerald-400', '--color-emerald-500', '--color-emerald-600',
  '--color-emerald-700', '--color-emerald-800', '--color-emerald-900',
  '--color-accent', '--color-accent-strong', '--color-accent-soft', '--color-on-accent', '--void-tint',
  '--color-page', '--color-panel', '--color-panel-alt', '--color-line', '--color-line-strong',
  '--color-panel-raised', '--color-ink', '--color-ink-dim', '--color-ink-faint', '--color-live', '--color-live-soft', '--color-on-live', '--void-base', '--color-scrim',
]

export function applyAppearance({ mode, accent, scheme }) {
  const root = document.documentElement
  const cw = COLORWAYS.find((c) => c.key === scheme)
  const light = cw ? cw.mode === 'light' : mode === 'light'
  if (light) root.setAttribute('data-theme', 'light')
  else root.removeAttribute('data-theme')

  VARS.forEach((v) => root.style.removeProperty(v))
  if (cw) { Object.entries(cw.vars).forEach(([k, v]) => root.style.setProperty(k, v)); return }
  if (!isHex(accent) || accent.toLowerCase() === DEFAULT_ACCENT) return // stylesheet defaults = original emerald look

  const [h, s0] = hexToHsl(accent)
  const s = Math.min(85, Math.max(55, s0))
  const p = {}
  Object.entries(STOPS).forEach(([k, l]) => { p[k] = hsl(h, s, l) })
  const set = (k, v) => root.style.setProperty(k, v)
  // On a light page, green text steps darker so it stays readable.
  set('--color-emerald-200', light ? p[800] : p[200])
  set('--color-emerald-300', light ? p[700] : p[300])
  set('--color-emerald-400', light ? p[600] : p[400])
  ;[500, 600, 700, 800, 900].forEach((k) => set(`--color-emerald-${k}`, light && k <= 600 ? p[k + 100] : p[k]))
  const accentL = light ? STOPS[600] : STOPS[400]
  set('--color-accent', light ? p[600] : p[400])
  set('--color-accent-strong', light ? p[700] : p[500])
  set('--color-accent-soft', light ? hsl(h, s, 92) : hsl(h, Math.min(s, 60), 11))
  set('--color-on-accent', luminance(h, s, accentL) > 0.3 ? hsl(h, 60, 6) : '#ffffff')
  set('--void-tint', light ? hsl(h, 55, 90) : hsl(h, 65, 9))
  set('--color-scrim', hsl(h, 55, light ? 8 : 3))
  // Surfaces and lines pick up a hint of the chosen colour too.
  if (light) {
    set('--color-page', hsl(h, 25, 96)); set('--color-panel-alt', hsl(h, 25, 94))
    set('--color-line', hsl(h, 20, 87)); set('--color-line-strong', hsl(h, 12, 76))
  } else {
    set('--color-page', hsl(h, 33, 3)); set('--color-panel', hsl(h, 25, 6)); set('--color-panel-alt', hsl(h, 22, 9))
    set('--color-line', hsl(h, 20, 15)); set('--color-line-strong', hsl(h, 18, 21))
  }
}

export function saveAppearance(a) {
  try { localStorage.setItem(KEY, JSON.stringify(a)) } catch { /* ignore */ }
}

export function applyStoredTheme() {
  applyAppearance(readAppearance())
}
