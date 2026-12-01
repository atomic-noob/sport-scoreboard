import { useEffect, useState } from 'react'
import SportBackdrop from '../../components/SportBackdrop'
import WatchHeader from '../../components/WatchHeader'
import { useParams, Link } from 'react-router-dom'
import { getTournament, getTeamsForTournament, getEvent } from '../../lib/adminData'
import { getMatchesForTournament, computeStandings } from '../../lib/matchesData'
import { getSportConfig } from '../../lib/sportConfig'
import SportIcon from '../../components/SportIcon'
import { getEntryMode, entryKind } from '../../lib/entryMode'
import LeaderboardStandings from '../tournament/LeaderboardStandings'
import { PlayerLeaderboards, TeamLeaderboards } from '../tournament/LeaderboardPanels'

export default function WatchTournament() {
  const { tournamentId } = useParams()
  const [tournament, setTournament] = useState(null)
  const [teams, setTeams] = useState([])
  const [matches, setMatches] = useState([])
  const [error, setError] = useState('')
  const [event, setEvent] = useState(null)
  const [tab, setTab] = useState('games')
  const [leaderSection, setLeaderSection] = useState('players')

  async function refresh() {
    try {
      const [t, teamList, matchList] = await Promise.all([
        getTournament(tournamentId),
        getTeamsForTournament(tournamentId),
        getMatchesForTournament(tournamentId),
      ])
      setTournament(t)
      setTeams(teamList)
      setMatches(matchList)
    } catch (err) {
      console.error('Failed to load tournament:', err)
      setError('Could not load this tournament. Check your connection and try refreshing.')
    }
  }

  useEffect(() => {
    refresh()
    // Spectators don't have a live socket connection open here -- poll
    // gently so the schedule/standings stay reasonably current even
    // without opening a specific live match.
    const interval = setInterval(refresh, 20000)
    return () => clearInterval(interval)
  }, [tournamentId])

  useEffect(() => {
    if (!tournament?.eventId) { setEvent(null); return }
    getEvent(tournament.eventId).then(setEvent).catch(() => setEvent(null))
  }, [tournament?.eventId])

  const teamById = new Map(teams.map((t) => [t.id, t]))
  const teamName = (id) => teamById.get(id)?.name ?? (id ? 'Unknown team' : 'TBD')

  const roundRobinMatches = matches.filter((m) => m.phase === 'round_robin')
  const playInMatches = matches.filter((m) => m.phase === 'play_in')
  const eliminationMatches = matches.filter((m) => m.phase === 'elimination')
  const standings = computeStandings(teams, matches)
  const isResolved = (m) => ['completed', 'forfeit', 'bye'].includes(m.status)
  const roundRobinComplete = roundRobinMatches.length > 0 && roundRobinMatches.every(isResolved)
  const liveCount = matches.filter((m) => m.status === 'live').length
  const sportConfig = getSportConfig(tournament?.sport)

  if (!tournament) {
    return (
      <div className="min-h-screen bg-void flex items-center justify-center px-4">
        {error ? (
          <div className="rounded-lg border border-live bg-live-soft px-3 py-2 text-sm text-live">
            {error}
          </div>
        ) : (
          <p className="text-ink-faint">Loading...</p>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-void isolate">
      <SportBackdrop />
      <WatchHeader backTo="/watch" backLabel="All tournaments" status={liveCount > 0 ? `${liveCount} live now` : null} wide />

      <div className="max-w-2xl lg:max-w-4xl mx-auto px-4 py-8">
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-accent mb-2">
          <SportIcon sport={sportConfig.key} className="w-4 h-4" />{sportConfig.label}
        </p>
        <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-wide text-ink mb-1">{tournament.name}</h1>
        <p className="text-sm text-white/50 mb-6">
          Live scores, schedule and standings
          {event && (
            <>
              {' · part of '}
              <Link to={`/watch/events/${event.id}`} className="text-accent hover:text-accent-strong">
                {event.name}
              </Link>
            </>
          )}
        </p>

        {error && (
          <div className="mb-4 rounded-lg border border-live bg-live-soft px-3 py-2 text-sm text-live">
            {error}
          </div>
        )}

        <div className="flex gap-2 mb-5 overflow-x-auto overflow-y-hidden pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {['games', 'standings', 'schedule', 'bracket', 'leaders'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 text-sm font-medium rounded-full transition whitespace-nowrap ${
                tab === t
                  ? 'bg-accent text-on-accent'
                  : 'border border-white/10 bg-white/[0.03] text-white/65 hover:text-white hover:border-accent/50'
              }`}
            >
              {t === 'games' ? 'Games' : t === 'standings' ? 'Standings' : t === 'schedule' ? 'Round-Robin' : t === 'bracket' ? 'Bracket' : 'Leaders'}
            </button>
          ))}
        </div>

        {tab === 'games' && (
          <div className="space-y-5">
            {(() => {
              const live = matches.filter((m) => m.status === 'live')
              const upcoming = matches.filter((m) => m.status === 'scheduled')
              const finished = matches.filter((m) => ['completed', 'forfeit', 'bye'].includes(m.status))
              if (matches.length === 0) return <EmptyState text="No games yet." />
              return (
                <>
                  {live.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold text-live uppercase mb-2 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-live animate-pulse" /> Live now
                      </h3>
                      <div className="space-y-2">
                        {live.map((m) => <WatchMatchRow key={m.id} match={m} teamName={teamName} tournamentId={tournamentId} />)}
                      </div>
                    </div>
                  )}
                  {upcoming.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold text-ink-faint uppercase mb-2">Upcoming</h3>
                      <div className="space-y-2">
                        {upcoming.map((m) => <WatchMatchRow key={m.id} match={m} teamName={teamName} tournamentId={tournamentId} />)}
                      </div>
                    </div>
                  )}
                  {finished.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold text-ink-faint uppercase mb-2">Final</h3>
                      <div className="space-y-2">
                        {finished.map((m) => <WatchMatchRow key={m.id} match={m} teamName={teamName} tournamentId={tournamentId} />)}
                      </div>
                    </div>
                  )}
                </>
              )
            })()}
          </div>
        )}

        {tab === 'standings' && (
          <div className="overflow-x-auto">
            {standings.length === 0 ? (
              <EmptyState text="No teams yet." />
            ) : getEntryMode(tournament).players ? (
              <LeaderboardStandings standings={standings} kind={entryKind(tournament)} labels={sportConfig.standingLabels} />
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-ink-faint border-b border-line">
                    <th className="py-2 pr-2">#</th>
                    <th className="py-2 pr-2">Team</th>
                    <th className="py-2 pr-2 text-center">W</th>
                    <th className="py-2 pr-2 text-center">L</th>
                    <th className="py-2 pr-2 text-center">{sportConfig.standingLabels.for}</th>
                    <th className="py-2 pr-2 text-center">{sportConfig.standingLabels.against}</th>
                    <th className="py-2 pr-2 text-center">Win%</th>
                  </tr>
                </thead>
                <tbody>
                  {standings.map((s, i) => (
                    <tr key={s.team.id} className="border-b border-line">
                      <td className="py-2 pr-2 text-ink-faint">{i + 1}</td>
                      <td className="py-2 pr-2 font-medium text-ink">{s.team.name}</td>
                      <td className="py-2 pr-2 text-center">{s.wins}</td>
                      <td className="py-2 pr-2 text-center">{s.losses}</td>
                      <td className="py-2 pr-2 text-center">{s.pointsFor}</td>
                      <td className="py-2 pr-2 text-center">{s.pointsAgainst}</td>
                      <td className="py-2 pr-2 text-center">{(s.winPct * 100).toFixed(0)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === 'schedule' && (
          <div className="space-y-2">
            {roundRobinMatches.length === 0 ? (
              <EmptyState text="No round-robin schedule yet." />
            ) : (
              roundRobinMatches.map((m) => (
                <WatchMatchRow key={m.id} match={m} teamName={teamName} tournamentId={tournamentId} />
              ))
            )}
          </div>
        )}

        {tab === 'bracket' && (
          <div className="space-y-4">
            {!roundRobinComplete ? (
              <EmptyState text="Bracket not started yet -- round-robin still in progress." />
            ) : (
              <>
                {playInMatches.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-ink-faint uppercase mb-2">Play-in</h3>
                    <div className="space-y-2">
                      {playInMatches.map((m) => (
                        <WatchMatchRow key={m.id} match={m} teamName={teamName} tournamentId={tournamentId} />
                      ))}
                    </div>
                  </div>
                )}
                {eliminationMatches.length === 0 ? (
                  <EmptyState text="No bracket yet." />
                ) : (
                  Object.entries(
                    eliminationMatches.reduce((acc, m) => {
                      acc[m.round] = acc[m.round] ?? []
                      acc[m.round].push(m)
                      return acc
                    }, {})
                  )
                    .sort(([a], [b]) => Number(a) - Number(b))
                    .map(([round, roundMatches]) => (
                      <div key={round}>
                        <h3 className="text-xs font-semibold text-ink-faint uppercase mb-2">Round {round}</h3>
                        <div className="space-y-2">
                          {roundMatches.map((m) => (
                            <WatchMatchRow key={m.id} match={m} teamName={teamName} tournamentId={tournamentId} />
                          ))}
                        </div>
                      </div>
                    ))
                )}
              </>
            )}
          </div>
        )}

        {tab === 'leaders' && (
          <div>
            <div className="flex gap-2 mb-4">
              {['players', 'teams'].map((s) => (
                <button
                  key={s}
                  onClick={() => setLeaderSection(s)}
                  className={`text-xs font-medium rounded-full px-3 py-1.5 capitalize transition ${
                    leaderSection === s
                      ? 'bg-accent text-on-accent'
                      : 'bg-panel border border-line text-ink-dim hover:border-accent'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            {leaderSection === 'players' ? (
              sportConfig.hasPlayerStats ? (
                <PlayerLeaderboards tournamentId={tournamentId} tournament={tournament} sportConfig={sportConfig} />
              ) : (
                <EmptyState text={`Player stats aren't tracked for ${sportConfig.label.toLowerCase()} yet.`} />
              )
            ) : (
              <TeamLeaderboards tournamentId={tournamentId} sportConfig={sportConfig} />
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function WatchMatchRow({ match, teamName, tournamentId }) {
  const isBye = match.status === 'bye'
  const isWatchable = match.status === 'live' || match.status === 'completed'

  const content = (
    <div className={`watch-card flex items-center justify-between gap-3 px-4 py-3.5 text-sm ${match.status === 'live' ? '!border-live/50' : ''}`}>
      <div className="flex items-center gap-2 min-w-0 flex-wrap">
        <span className={match.winnerTeamId === match.teamAId ? 'font-semibold text-ink' : 'text-ink-dim'}>
          {teamName(match.teamAId)}
        </span>
        <span className="text-ink-faint">vs</span>
        <span className={match.winnerTeamId === match.teamBId ? 'font-semibold text-ink' : 'text-ink-dim'}>
          {isBye ? 'BYE' : teamName(match.teamBId)}
        </span>
      </div>
      <div className="text-xs flex items-center gap-2">
        {match.status === 'completed' && (
          <span className="font-display text-base font-bold text-ink tabular-nums">{match.teamAScore} - {match.teamBScore}</span>
        )}
        {match.status === 'scheduled' && <span className="text-ink-faint">Scheduled</span>}
        {match.status === 'live' && <span className="inline-flex items-center gap-1 rounded-full border border-live/40 bg-live-soft px-2 py-0.5 text-[11px] font-semibold text-live"><span className="w-1.5 h-1.5 rounded-full bg-live animate-pulse" />LIVE</span>}
        {match.status === 'bye' && <span className="text-ink-faint">Bye</span>}
        {match.status === 'forfeit' && <span className="text-live">Forfeit ({teamName(match.forfeitTeamId)})</span>}
        {isWatchable && <span className="text-accent font-medium">View →</span>}
      </div>
    </div>
  )

  return isWatchable ? (
    <Link to={`/watch/${tournamentId}/match/${match.id}`} className="block rounded-2xl hover:[&>div]:border-accent/60 transition">
      {content}
    </Link>
  ) : (
    content
  )
}

function EmptyState({ text }) {
  return (
    <div className="text-center text-ink-faint py-10 border border-dashed border-line rounded-xl">
      {text}
    </div>
  )
}
