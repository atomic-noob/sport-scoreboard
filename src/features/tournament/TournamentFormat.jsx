import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getSportConfig } from '../../lib/sportConfig'
import { getTournament, getTeamsForTournament } from '../../lib/adminData'
import { setFormatConfig, generateRoundRobinSchedule, getMatchesForTournament } from '../../lib/matchesData'

const DEFAULT_CONFIG = {
  roundRobinGamesPerMatchup: 1,
  eliminationTeamsAdvancing: 4,
  seedingMethod: 'random', // 'random' | 'manual'
  seedOrder: [], // array of team ids, best-to-worst seed
}

function shuffle(array) {
  const copy = [...array]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export default function TournamentFormat() {
  const { tournamentId } = useParams()
  const [tournament, setTournament] = useState(null)
  const [teams, setTeams] = useState([])
  const [config, setConfig] = useState(DEFAULT_CONFIG)
  const [seedOrder, setSeedOrder] = useState([]) // array of team objects, best-to-worst
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    async function load() {
      try {
        const [t, teamList] = await Promise.all([
          getTournament(tournamentId),
          getTeamsForTournament(tournamentId),
        ])
        setTournament(t)
        setTeams(teamList)

        const existingConfig = t.formatConfig ?? DEFAULT_CONFIG
        setConfig({ ...DEFAULT_CONFIG, ...existingConfig })

        // Build the seed order list of team objects, in whatever order
        // was saved, falling back to teams' natural order for any not
        // yet in the saved seed order (e.g. teams added after seeding).
        const savedOrder = existingConfig.seedOrder ?? []
        const byId = new Map(teamList.map((tm) => [tm.id, tm]))
        const ordered = savedOrder.map((id) => byId.get(id)).filter(Boolean)
        const missing = teamList.filter((tm) => !savedOrder.includes(tm.id))
        setSeedOrder([...ordered, ...missing])
      } catch (err) {
        console.error('Failed to load format setup:', err)
        setError('Could not load this tournament. Check your connection and try refreshing.')
      }
    }
    load()
  }, [tournamentId])

  function moveSeed(index, direction) {
    setSeedOrder((current) => {
      const next = [...current]
      const target = index + direction
      if (target < 0 || target >= next.length) return current
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  async function handleSaveAndGenerate() {
    setError('')
    setSuccess('')
    const games = Number(config.roundRobinGamesPerMatchup)
    const advancing = Number(config.eliminationTeamsAdvancing)
    if (!Number.isInteger(games) || games < 1) {
      setError('Games per matchup must be a whole number of at least 1.')
      return
    }
    if (!Number.isInteger(advancing) || advancing < 2 || advancing > teams.length) {
      setError(`Teams advancing must be a whole number from 2 to ${teams.length}.`)
      return
    }
    setSaving(true)
    try {
      const existing = await getMatchesForTournament(tournamentId)
      const hasResults = existing.some(
        (m) => m.phase === 'round_robin' && (m.status === 'completed' || m.status === 'forfeit')
      )
      if (
        hasResults &&
        !window.confirm(
          'Generating a new schedule deletes the current round-robin matches, including scores already entered. Continue?'
        )
      ) {
        setSaving(false)
        return
      }
      const finalOrder =
        config.seedingMethod === 'random' ? shuffle(seedOrder) : seedOrder

      const newConfig = { ...config, seedOrder: finalOrder.map((t) => t.id) }
      await setFormatConfig(tournamentId, newConfig)
      setConfig(newConfig)
      setSeedOrder(finalOrder)

      await generateRoundRobinSchedule(
        tournamentId,
        finalOrder.map((t) => t.id),
        config.roundRobinGamesPerMatchup
      )

      setSuccess(
        `Round-robin schedule generated: ${teams.length} teams, ${config.roundRobinGamesPerMatchup} game(s) per matchup.`
      )
    } catch (err) {
      console.error('Failed to save format / generate schedule:', err)
      setError('Could not save the format or generate the schedule. Check your connection.')
    } finally {
      setSaving(false)
    }
  }

  if (!tournament) {
    return (
      <div className="max-w-lg md:max-w-2xl lg:max-w-3xl mx-auto px-4 sm:px-6 py-10 text-ink-dim">
        {error ? (
          <div className="rounded-lg border border-live bg-live-soft px-3 py-2 text-sm text-live">
            {error}
          </div>
        ) : (
          'Loading...'
        )}
      </div>
    )
  }

  const notEnoughTeams = teams.length < 2
  const sport = getSportConfig(tournament.sport).key

  return (
    <div className="max-w-lg md:max-w-2xl lg:max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <Link to={`/${sport}/${tournamentId}`} className="text-sm text-ink-faint hover:text-ink-dim">
        ← Back to teams
      </Link>
      <h1 className="text-2xl font-display font-bold tracking-wide text-ink mt-1 mb-1">Tournament Format</h1>
      <p className="text-ink-dim text-sm mb-6">
        Set up the round-robin phase and how teams advance to elimination.
      </p>

      {notEnoughTeams && (
        <div className="mb-6 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-sm text-amber-300">
          Add at least 2 teams before setting up the format.
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-lg border border-live bg-live-soft px-3 py-2 text-sm text-live">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 rounded-lg border border-accent bg-accent/10 px-3 py-2 text-sm text-accent">
          {success}
        </div>
      )}

      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-ink-dim mb-1">
              Games per round-robin matchup
            </label>
            <input
              type="number"
              min="1"
              value={config.roundRobinGamesPerMatchup}
              onChange={(e) =>
                setConfig((c) => ({ ...c, roundRobinGamesPerMatchup: Number(e.target.value) }))
              }
              className="w-full rounded-lg border border-line-strong bg-panel-alt px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink-dim mb-1">
              Teams advancing to elimination
            </label>
            <input
              type="number"
              min="2"
              max={teams.length || undefined}
              value={config.eliminationTeamsAdvancing}
              onChange={(e) =>
                setConfig((c) => ({ ...c, eliminationTeamsAdvancing: Number(e.target.value) }))
              }
              className="w-full rounded-lg border border-line-strong bg-panel-alt px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-ink-dim mb-2">Seeding method</label>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setConfig((c) => ({ ...c, seedingMethod: 'random' }))}
              className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                config.seedingMethod === 'random'
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-line-strong text-ink-dim hover:bg-panel-alt'
              }`}
            >
              Random draw
            </button>
            <button
              type="button"
              onClick={() => setConfig((c) => ({ ...c, seedingMethod: 'manual' }))}
              className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                config.seedingMethod === 'manual'
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-line-strong text-ink-dim hover:bg-panel-alt'
              }`}
            >
              Manual seeding
            </button>
          </div>
        </div>

        {config.seedingMethod === 'manual' && seedOrder.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-ink-dim mb-2">
              Seed order (best to worst)
            </label>
            <div className="space-y-1">
              {seedOrder.map((team, index) => (
                <div
                  key={team.id}
                  className="flex items-center justify-between rounded-lg border border-line bg-panel px-3 py-2"
                >
                  <span className="text-sm text-ink">
                    <span className="text-ink-faint font-mono mr-2">#{index + 1}</span>
                    {team.name}
                  </span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => moveSeed(index, -1)}
                      disabled={index === 0}
                      className="text-ink-faint hover:text-accent disabled:opacity-20 disabled:hover:text-ink-faint px-1.5"
                    >
                      ↑
                    </button>
                    <button
                      onClick={() => moveSeed(index, 1)}
                      disabled={index === seedOrder.length - 1}
                      className="text-ink-faint hover:text-accent disabled:opacity-20 disabled:hover:text-ink-faint px-1.5"
                    >
                      ↓
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {config.seedingMethod === 'random' && (
          <p className="text-xs text-ink-faint">
            Seeds will be shuffled randomly when you generate the schedule below.
          </p>
        )}

        <button
          onClick={handleSaveAndGenerate}
          disabled={saving || notEnoughTeams}
          className="w-full rounded-lg bg-accent hover:bg-accent-strong text-on-accent font-medium py-2.5 transition disabled:opacity-50"
        >
          {saving ? 'Generating...' : 'Save Format & Generate Round-Robin Schedule'}
        </button>

        <Link
          to={`/${sport}/${tournamentId}/schedule`}
          className="block text-center text-sm text-ink-dim hover:text-accent"
        >
          View schedule & standings →
        </Link>
      </div>
    </div>
  )
}
