/**
 * Shown to the scorer when a match ends (badminton, pickleball, tennis, and any
 * other game-based sport). Same look as the homepage hero: the dark green
 * gradient with a giant outlined word behind everything. The MVP is shown as an
 * outlined man (a stand-in until players have photos) with their name, the
 * tournament title and the score underneath. The scorer picks the MVP from the
 * players who played; the pick saves right away and can be changed or cleared.
 */
import { useRef, useState } from 'react'
import { Download, Share2 } from 'lucide-react'
import { toPng } from 'html-to-image'

const WORDS = { basketball: 'Hoops', basketball3x3: 'Three', volleyball: 'Spikes', badminton: 'Smash', pickleball: 'Dink', tennis: 'Ace', tabletennis: 'Spin' }
const outline = { WebkitTextStroke: '1.5px color-mix(in srgb, var(--color-accent) 35%, transparent)', color: 'transparent' }

function ManOutline({ className = '' }) {
  // Head and shoulders, drawn as lines only so it matches the outlined hero word.
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="50" cy="34" r="15" />
      <path d="M20 88 C20 66 32 58 50 58 C68 58 80 66 80 88" />
      <path d="M42 58 L50 68 L58 58" opacity=".6" />
    </svg>
  )
}

function PairOutline({ className = '' }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="34" cy="36" r="12" />
      <path d="M10 86 C10 68 20 60 34 60 C48 60 58 68 58 86" />
      <circle cx="68" cy="36" r="12" />
      <path d="M50 62 C55 60 61 60 68 60 C82 60 92 68 92 86" />
    </svg>
  )
}

function TeamOutline({ className = '' }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="50" cy="30" r="11" />
      <path d="M28 84 C28 66 37 58 50 58 C63 58 72 66 72 84" />
      <circle cx="19" cy="42" r="8" opacity=".75" />
      <path d="M4 82 C4 68 10 62 19 62 C23 62 26 63 29 65" opacity=".75" />
      <circle cx="81" cy="42" r="8" opacity=".75" />
      <path d="M96 82 C96 68 90 62 81 62 C77 62 74 63 71 65" opacity=".75" />
    </svg>
  )
}

/** One man for a solo entry, two for a fixed pair, a small group for a team. */
export function KindIcon({ kind, className }) {
  if (kind === 'pair') return <PairOutline className={className} />
  if (kind === 'team') return <TeamOutline className={className} />
  return <ManOutline className={className} />
}

export default function WinnerBoard({
  sport,
  sportLabel,
  kind = 'solo',
  children,
  hidePicker = false,
  doneLabel = 'Back to schedule',
  doneDisabled = false,
  unit = 'Game',
  tournamentName,
  winnerName,
  winnerSide,
  nameA,
  nameB,
  gamesA,
  gamesB,
  history,
  playersA,
  playersB,
  mvpId,
  onPickMvp,
  savingMvp,
  error,
  onDone,
}) {
  const cardRef = useRef(null)
  const boardRef = useRef(null)
  const [imgBusy, setImgBusy] = useState(false)
  const [imgError, setImgError] = useState('')
  const mvp = [...playersA, ...playersB].find((p) => p.id === mvpId) ?? null
  const mvpTeam = mvp ? (playersA.some((p) => p.id === mvp.id) ? nameA : nameB) : null

  async function makeBlob() {
    const dataUrl = await toPng(cardRef.current, {
      pixelRatio: 2,
      cacheBust: true,
      backgroundColor: getComputedStyle(document.documentElement).getPropertyValue('--color-page').trim() || '#050a05',
      style: { background: getComputedStyle(boardRef.current).backgroundImage },
      filter: (node) => !(node.dataset && node.dataset.noCapture),
    })
    return (await fetch(dataUrl)).blob()
  }

  function fileName() {
    const base = (winnerName || 'winner').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    return `sylve-${base || 'winner'}.png`
  }

  async function saveImage() {
    setImgError('')
    setImgBusy(true)
    try {
      const blob = await makeBlob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName()
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 2000)
    } catch {
      setImgError('Could not make the image. Please take a screenshot instead.')
    } finally {
      setImgBusy(false)
    }
  }

  async function shareImage() {
    setImgError('')
    setImgBusy(true)
    try {
      const blob = await makeBlob()
      const file = new File([blob], fileName(), { type: 'image/png' })
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: tournamentName || 'Sylve', text: `${winnerName} won. Scored live with Sylve.` })
      } else {
        await saveImage()
      }
    } catch (e) {
      if (e && e.name !== 'AbortError') setImgError('Could not share the image. Try Save as image instead.')
    } finally {
      setImgBusy(false)
    }
  }

  const canShareFiles = typeof navigator !== 'undefined' && typeof navigator.canShare === 'function'

  function Group({ title, players }) {
    if (!players.length) return null
    return (
      <div className="mb-3 last:mb-0">
        <p className="text-xs text-ink-faint mb-1.5">{title}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {players.map((p) => {
            const on = p.id === mvpId
            return (
              <button
                key={p.id}
                type="button"
                disabled={savingMvp}
                onClick={() => onPickMvp(on ? null : p.id)}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium transition disabled:opacity-60 ${
                  on
                    ? 'border-accent bg-accent text-on-accent'
                    : 'border-line-strong text-ink hover:border-accent hover:text-accent'
                }`}
                aria-pressed={on}
              >
                {p.name}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div ref={boardRef} className="relative overflow-hidden min-h-[calc(100vh-4rem)] bg-void">
      <div className="relative max-w-xl mx-auto px-4 sm:px-6 pb-8 text-center">
        <div ref={cardRef} className="relative overflow-hidden px-1 pt-8 pb-6" style={{ background: 'transparent' }}>
        <div
          className="pointer-events-none select-none absolute inset-x-0 top-4 text-center font-display font-bold leading-none text-[30vw] sm:text-[16rem] opacity-80"
          style={outline}
          aria-hidden="true"
        >
          {WORDS[sport] ?? sportLabel}
        </div>
        <p className="relative text-xs font-semibold tracking-widest text-accent uppercase">{sportLabel} &middot; Match complete</p>

        {/* MVP */}
        <div className="mt-8 flex flex-col items-center">
          <div
            className={`relative h-40 w-40 sm:h-48 sm:w-48 rounded-full border-2 flex items-center justify-center ${
              mvp ? 'border-accent text-accent' : 'border-accent/40 text-accent/50'
            }`}
            style={{ boxShadow: mvp ? '0 0 40px rgba(52,211,153,0.25)' : 'none' }}
          >
            {mvp?.photoUrl ? (
              <img src={mvp.photoUrl} alt={mvp.name} className="h-full w-full rounded-full object-cover" />
            ) : (
              <ManOutline className="h-28 w-28 sm:h-32 sm:w-32" />
            )}
            <span className="absolute -bottom-3 rounded-full bg-accent px-3 py-0.5 text-xs font-bold tracking-widest text-on-accent">MVP</span>
          </div>
          <h1 className="mt-7 text-3xl sm:text-4xl font-display font-bold tracking-wide text-ink">
            {mvp ? mvp.name : <span className="text-ink-faint">{hidePicker ? 'No MVP chosen' : 'Choose the MVP'}</span>}
          </h1>
          {mvpTeam && <p className="text-sm text-ink-dim mt-1">{mvpTeam}</p>}
          {tournamentName && <p className="mt-3 text-sm font-medium uppercase tracking-wider text-accent">{tournamentName}</p>}
        </div>

        {/* Score */}
        <div className="mt-6 rounded-2xl border border-line bg-panel/70 backdrop-blur px-5 py-5">
          <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full border border-accent/50 text-accent">
            <KindIcon kind={kind} className="h-9 w-9" />
          </div>
          <p className="text-xs text-ink-faint uppercase tracking-wider mb-1">Winner</p>
          <p className="text-xl font-display font-bold text-ink">{winnerName}</p>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 mt-3">
            <p className={`text-right text-sm font-medium truncate ${winnerSide === 'A' ? 'text-ink' : 'text-ink-dim'}`}>{nameA}</p>
            <p className="text-4xl font-display font-bold text-ink tabular-nums">
              {gamesA}<span className="text-ink-faint mx-2">-</span>{gamesB}
            </p>
            <p className={`text-left text-sm font-medium truncate ${winnerSide === 'B' ? 'text-ink' : 'text-ink-dim'}`}>{nameB}</p>
          </div>
          {history.length > 0 && (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {history.map((g) => (
                <span key={g.gameNumber} className="rounded-lg border border-line px-3 py-1.5 text-sm text-ink-dim tabular-nums">
                  <span className="text-ink-faint mr-1.5">{g.label ?? `${unit} ${g.gameNumber}`}</span>
                  <span className={g.winner === 'A' ? 'font-bold text-ink' : ''}>{g.scoreA}</span>
                  <span className="mx-1 text-ink-faint">-</span>
                  <span className={g.winner === 'B' ? 'font-bold text-ink' : ''}>{g.scoreB}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        <p className="relative mt-4 text-[11px] tracking-widest text-ink-faint uppercase">Scored live with Sylve</p>
        </div>

        <div className="mt-3 flex justify-center gap-2" data-no-capture="true">
          <button type="button" onClick={saveImage} disabled={imgBusy} className="inline-flex items-center gap-2 rounded-lg border border-line-strong px-4 py-2 text-sm font-medium text-ink hover:border-accent hover:text-accent transition disabled:opacity-60">
            <Download className="w-4 h-4" aria-hidden="true" />
            {imgBusy ? 'Making image...' : 'Save as image'}
          </button>
          {canShareFiles && (
            <button type="button" onClick={shareImage} disabled={imgBusy} className="inline-flex items-center gap-2 rounded-lg border border-line-strong px-4 py-2 text-sm font-medium text-ink hover:border-accent hover:text-accent transition disabled:opacity-60">
              <Share2 className="w-4 h-4" aria-hidden="true" />
              Share
            </button>
          )}
        </div>
        {imgError && <p role="alert" className="mt-2 text-sm text-live">{imgError}</p>}

        {/* Pick */}
        {!hidePicker && (
        <div className="mt-4 rounded-2xl border border-line bg-panel/70 backdrop-blur px-5 py-4">
          <div className="flex items-baseline justify-between mb-3">
            <p className="text-sm font-semibold text-ink">{mvp ? 'Change the MVP' : 'Who was the MVP?'}</p>
            <p className="text-xs text-ink-faint">{mvp ? 'Tap again to clear' : 'Optional'}</p>
          </div>
          {Group({ title: nameA, players: playersA })}
          {Group({ title: nameB, players: playersB })}
        </div>
        )}

        {children}

        {error && (
          <div className="mt-4 rounded-lg border border-live bg-live-soft px-3 py-2 text-sm text-live">{error}</div>
        )}
        <button
          onClick={onDone}
          disabled={doneDisabled}
          className="mt-6 w-full rounded-lg bg-accent hover:bg-accent-strong text-on-accent font-medium px-6 py-3 transition disabled:opacity-50"
        >
          {doneLabel}
        </button>
      </div>
    </div>
  )
}
