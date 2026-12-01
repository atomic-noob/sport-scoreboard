import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getTournaments, getEvents } from '../../lib/adminData'
import { Tv, Layers, Search, ChevronRight, BadgeCheck } from 'lucide-react'
import SportBackdrop from '../../components/SportBackdrop'
import WatchHeader from '../../components/WatchHeader'
import { SPORT_LIST, getSportConfig } from '../../lib/sportConfig'
import SportIcon from '../../components/SportIcon'

export default function WatchHome() {
  const [tournaments, setTournaments] = useState([])
  const [events, setEvents] = useState([])
  const [query, setQuery] = useState('')
  const [sportFilter, setSportFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getTournaments()
      .then(setTournaments)
      .catch((err) => {
        console.error('Failed to load tournaments:', err)
        setError('Could not load tournaments. Check your connection and try refreshing.')
      })
      .finally(() => setLoading(false))
  }, [])

  // Events are optional: if the table doesn't exist yet, just show none.
  useEffect(() => {
    getEvents().then(setEvents).catch(() => setEvents([]))
  }, [])

  const eventName = new Map(events.map((e) => [e.id, e.name]))
  const filteredEvents = events.filter((e) => e.name.toLowerCase().includes(query.trim().toLowerCase()))

  const filtered = tournaments.filter(
    (t) =>
      (sportFilter === 'all' || t.sport === sportFilter) &&
      t.name.toLowerCase().includes(query.trim().toLowerCase())
  )

  return (
    <div className="min-h-screen bg-void isolate">
      <SportBackdrop />
      <WatchHeader backTo="/" backLabel="Back to Sylve" wide />

      <div className="max-w-2xl lg:max-w-4xl mx-auto px-4 sm:px-6 pt-10 pb-12">
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-accent mb-3">
          <Tv className="w-4 h-4" aria-hidden="true" /> Watch live
        </p>
        <h1 className="text-4xl sm:text-5xl font-display font-bold tracking-wide text-ink mb-2">Find a tournament</h1>
        <p className="text-white/55 text-base mb-7 max-w-xl">
          Live scores, schedules and standings. No account needed.
        </p>

        <div className="relative mb-4">
          <Search className="w-4 h-4 text-white/40 absolute left-4 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tournament name..."
            aria-label="Search tournaments"
            className="w-full rounded-2xl border border-white/10 bg-white/[0.04] text-ink placeholder:text-white/35 pl-11 pr-4 py-3.5 focus:outline-none focus:border-accent/60 focus:ring-2 focus:ring-accent/30"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 mb-6 [scrollbar-width:none]">
          {[{ key: 'all', label: 'All sports' }, ...SPORT_LIST].map((s) => (
            <button
              key={s.key}
              onClick={() => setSportFilter(s.key)}
              className={`shrink-0 text-sm font-medium rounded-full px-4 py-2 transition ${
                sportFilter === s.key
                  ? 'bg-accent text-on-accent'
                  : 'border border-white/10 bg-white/[0.03] text-white/70 hover:border-accent/50 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {s.key !== 'all' && <SportIcon sport={s.key} className="w-4 h-4" />}
                {s.label}
              </span>
            </button>
          ))}
        </div>

        {filteredEvents.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-white/45 mb-3">Events</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {filteredEvents.map((ev) => (
                <Link
                  key={ev.id}
                  to={`/watch/events/${ev.id}`}
                  className="watch-card block border-accent/40 bg-accent-soft/60 px-5 py-4 hover:border-accent transition"
                >
                  <div className="flex items-center gap-2 font-semibold text-ink"><Layers className="w-4 h-4 text-accent" aria-hidden="true" /> {ev.name}</div>
                  <div className="text-xs text-white/50 mt-1">
                    Multi-sport event{ev.startDate && <> &middot; starts {ev.startDate}</>}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-live bg-live-soft px-3 py-2 text-sm text-live">
            {error}
          </div>
        )}

        <h2 className="text-xs font-semibold uppercase tracking-widest text-white/45 mb-3">Tournaments</h2>
        {loading ? (
          <p className="text-white/45 text-center py-10">Loading...</p>
        ) : filtered.length === 0 ? (
          <div className="text-center text-white/45 py-16 border border-dashed border-white/15 rounded-2xl">
            {tournaments.length === 0 ? 'No tournaments yet.' : 'No tournaments match your search.'}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {filtered.map((t) => {
              const cfg = getSportConfig(t.sport)
              const verified = t.verificationStatus && t.verificationStatus !== 'unverified' && t.verificationStatus !== 'pending'
              return (
                <Link
                  key={t.id}
                  to={`/watch/${t.id}`}
                  className="watch-card group flex items-center gap-4 px-4 py-4 hover:border-accent/50 hover:bg-white/[0.06] transition"
                >
                  <span className="shrink-0 grid place-items-center w-12 h-12 rounded-xl border border-accent/30 bg-accent-soft text-accent">
                    <SportIcon sport={t.sport} className="w-6 h-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink truncate">{t.name}</span>
                    <span className="block text-xs text-white/50 mt-0.5 truncate">
                      {cfg.label}
                      {t.level && <> &middot; {t.level}</>}
                      {t.startDate && <> &middot; starts {t.startDate}</>}
                      {t.eventId && eventName.get(t.eventId) && <> &middot; {eventName.get(t.eventId)}</>}
                    </span>
                    {verified && (
                      <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-accent/40 px-2 py-0.5 text-[11px] font-medium text-accent">
                        <BadgeCheck className="w-3 h-3" aria-hidden="true" /> {t.verificationStatus === 'official' ? 'Official' : 'Verified'}
                      </span>
                    )}
                  </span>
                  <ChevronRight className="w-4 h-4 shrink-0 text-white/30 group-hover:text-accent transition" aria-hidden="true" />
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
