import { Link } from 'react-router-dom'
import ThemeToggle from './ThemeToggle'

/**
 * Top bar for the public spectator pages: Sylve mark, a back link, and an optional
 * status on the right (a red LIVE pill, or any text passed as `status`).
 */
export default function WatchHeader({ backTo, backLabel, live = false, status = null, wide = false }) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-black/60 backdrop-blur">
      <div className={`${wide ? 'max-w-2xl lg:max-w-4xl' : 'max-w-2xl'} mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3`}>
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/" aria-label="Sylve home" className="shrink-0 grid place-items-center w-8 h-8 rounded-lg bg-accent text-on-accent font-display font-bold">
            S
          </Link>
          <Link to={backTo} className="text-sm text-white/55 hover:text-white truncate">
            &larr; {backLabel}
          </Link>
        </div>
        <div className="flex items-center gap-3 shrink-0">
        {live && (
          <span className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-live/40 bg-live-soft px-2.5 py-1 text-[11px] font-semibold tracking-wide text-live">
            <span className="w-1.5 h-1.5 rounded-full bg-live animate-pulse" />
            LIVE
          </span>
        )}
        {!live && status && <span className="shrink-0 text-xs font-medium text-white/60">{status}</span>}
        <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
