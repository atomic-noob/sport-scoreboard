import { useEffect, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  getTournament,
  getRosterForTeam,
  getTeamsForTournament,
  searchPlayers,
  createPlayer,
  addPlayerToRoster,
  removeFromRoster,
  updateJerseyNumber,
  findPlayerTeamInTournament,
  transferPlayerToTeam,
  renameTeam,
  uploadPlayerPhoto,
} from '../../lib/adminData'
import { getEntryMode, entryNameFromPlayers } from '../../lib/entryMode'

export default function TeamRoster() {
  const { tournamentId, teamId, sport: sportParam } = useParams()
  const [tournament, setTournament] = useState(null)
  const [roster, setRoster] = useState([])
  const [query, setQuery] = useState('')
  const [matches, setMatches] = useState([])
  const [jerseyDraft, setJerseyDraft] = useState('')
  const [searching, setSearching] = useState(false)
  const [pendingTransfer, setPendingTransfer] = useState(null) // { player, rosterEntryId, fromTeamName }
  const [error, setError] = useState('')
  const nameSync = useRef(null) // players mode: { name } = the entry's current name, kept equal to its players
  const busyRef = useRef(false) // blocks double taps while a player is being added

  async function refreshRoster() {
    try {
      const list = await getRosterForTeam(teamId)
      setRoster(list)
      if (nameSync.current?.name && list.length > 0) {
        // Keep the existing order (the first player serves first); new players go last.
        const have = nameSync.current.name.split(' / ')
        const now = list.map((p) => p.name)
        const next = entryNameFromPlayers([...have.filter((n) => now.includes(n)), ...now.filter((n) => !have.includes(n))])
        if (next !== nameSync.current.name) {
          nameSync.current.name = next
          renameTeam(teamId, next).catch((err) => console.error('Could not rename entry:', err))
        }
      }
    } catch (err) {
      console.error('Failed to load roster:', err)
      setError('Could not load the roster. Check your connection and try refreshing.')
    }
  }

  useEffect(() => {
    getTournament(tournamentId).then((t) => {
      setTournament(t)
      nameSync.current = null
      if (t.rules?.entryType === 'players') {
        getTeamsForTournament(tournamentId).then((teams) => {
          const tm = teams.find((x) => x.id === teamId)
          nameSync.current = tm ? { name: tm.name } : null
        })
      }
    }).catch((err) => {
      console.error('Failed to load tournament:', err)
      setError('Could not load this tournament. Check your connection.')
    })
    refreshRoster()
  }, [tournamentId, teamId])

  // Live search-as-you-type against the global players table
  useEffect(() => {
    if (query.trim().length === 0) {
      setMatches([])
      return
    }
    let cancelled = false
    setSearching(true)
    const timeout = setTimeout(async () => {
      try {
        const results = await searchPlayers(query)
        if (!cancelled) setMatches(results)
      } catch (err) {
        if (cancelled) return
        console.error('Search failed:', err)
        setError('Player search failed. Check your connection.')
      } finally {
        if (!cancelled) setSearching(false)
      }
    }, 200) // small debounce so we're not searching on every keystroke

    return () => { cancelled = true; clearTimeout(timeout) }
  }, [query, roster])

  const sport = tournament?.sport ?? sportParam
  const mode = getEntryMode(tournament)
  const maxRoster = mode.players ? mode.perSide : tournament?.rules?.maxRosterSize
  const rosterFull = tournament && roster.length >= maxRoster
  const rosterIds = new Set(roster.map((p) => p.id))

  async function handleAddExisting(player) {
    if (rosterFull || busyRef.current) return
    if (rosterIds.has(player.id)) return // already on this team, nothing to do

    setError('')
    busyRef.current = true
    try {
      // Check if this player is already on a different team in this tournament
      const existing = await findPlayerTeamInTournament(player.id, tournamentId, teamId)
      if (existing) {
        setPendingTransfer({
          player,
          rosterEntryId: existing.rosterEntryId,
          fromTeamName: existing.team.name,
        })
        return
      }

      await addPlayerToRoster(teamId, player.id, jerseyDraft || null)
      setQuery('')
      setJerseyDraft('')
      await refreshRoster()
    } catch (err) {
      console.error('Failed to add player:', err)
      setError('Could not add this player. Check your connection and try again.')
    } finally {
      busyRef.current = false
    }
  }

  async function confirmTransfer() {
    if (!pendingTransfer) return
    setError('')
    try {
      await transferPlayerToTeam(
        pendingTransfer.rosterEntryId,
        teamId,
        pendingTransfer.player.id,
        jerseyDraft || null
      )
      setPendingTransfer(null)
      setQuery('')
      setJerseyDraft('')
      await refreshRoster()
    } catch (err) {
      console.error('Failed to transfer player:', err)
      setError('Could not transfer this player. Check your connection and try again.')
    }
  }

  function cancelTransfer() {
    setPendingTransfer(null)
  }

  async function handleCreateNew() {
    if (rosterFull || !query.trim() || busyRef.current) return
    setError('')
    busyRef.current = true
    try {
      const player = await createPlayer({ name: query.trim() })
      await addPlayerToRoster(teamId, player.id, jerseyDraft || null)
      setQuery('')
      setJerseyDraft('')
      await refreshRoster()
    } catch (err) {
      console.error('Failed to create player:', err)
      setError('Could not create this player. Check your connection and try again.')
    } finally {
      busyRef.current = false
    }
  }

  async function handleRemove(rosterEntryId) {
    if (!window.confirm('Remove this player from the roster?')) return
    setError('')
    try {
      await removeFromRoster(rosterEntryId)
      await refreshRoster()
    } catch (err) {
      console.error('Failed to remove player:', err)
      setError('Could not remove this player. Check your connection and try again.')
    }
  }

  async function handlePhoto(player, file) {
    if (!file) return
    setError('')
    try {
      await uploadPlayerPhoto(player.id, file)
      await refreshRoster()
    } catch (err) {
      console.error('Failed to upload photo:', err)
      setError('Could not upload the photo. Check your connection, and that the player-photos storage bucket is set up.')
    }
  }

  async function handleJerseyEdit(rosterEntryId, value) {
    try {
      await updateJerseyNumber(rosterEntryId, value)
      await refreshRoster()
    } catch (err) {
      console.error('Failed to update jersey number:', err)
      setError('Could not save the jersey number. Check your connection.')
    }
  }

  return (
    <div className="max-w-lg md:max-w-2xl lg:max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <Link to={`/${sport}/${tournamentId}`} className="text-sm text-ink-faint hover:text-ink-dim">
        ← Back to {mode.nounPlural}
      </Link>
      <h1 className="text-2xl font-display font-bold tracking-wide text-ink mt-1 mb-1">Roster</h1>
      {tournament && (
        <p className="text-ink-dim text-sm mb-6">
          {roster.length} / {maxRoster} players
        </p>
      )}

      {error && (
        <div className="mb-4 rounded-lg border border-live bg-live-soft px-3 py-2 text-sm text-live">
          {error}
        </div>
      )}

      {/* Add player */}
      <div className="rounded-xl border border-line bg-panel p-4 mb-6">
        <label className="block text-sm font-medium text-ink-dim mb-1">Add a player</label>
        <div className="flex gap-2 mb-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or SYLVE ID (SYL-...)..."
            disabled={rosterFull}
            className="flex-1 rounded-lg border border-line-strong px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent disabled:bg-page"
          />
          <input
            type="text"
            value={jerseyDraft}
            onChange={(e) => setJerseyDraft(e.target.value)}
            placeholder="#"
            disabled={rosterFull}
            className="w-16 rounded-lg border border-line-strong px-2 py-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-accent disabled:bg-page"
          />
        </div>

        {rosterFull && (
          <p className="text-xs text-warn">Roster is full for this tournament.</p>
        )}

        {pendingTransfer && (
          <div className="mt-2 rounded-lg border border-warn bg-warn-soft p-3">
            <p className="text-sm text-warn">
              <span className="font-medium">{pendingTransfer.player.name}</span> is already on{' '}
              <span className="font-medium">{pendingTransfer.fromTeamName}</span> in this
              tournament. Adding them here will move them off that team.
            </p>
            <div className="flex gap-2 mt-2">
              <button
                onClick={confirmTransfer}
                className="text-xs font-medium bg-warn hover:bg-warn text-on-warn rounded-md px-3 py-1.5 transition"
              >
                Transfer to this team
              </button>
              <button
                onClick={cancelTransfer}
                className="text-xs font-medium text-ink-dim hover:text-ink-dim px-3 py-1.5"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {query.trim().length > 0 && !rosterFull && !pendingTransfer && (
          <div className="border-t border-line pt-2 mt-1 space-y-1">
            {searching && <p className="text-xs text-ink-faint px-1">Searching...</p>}

            {!searching && matches.length === 0 && (
              <button
                onClick={handleCreateNew}
                className="w-full text-left px-2 py-2 rounded-lg hover:bg-accent-soft text-sm text-ink-dim"
              >
                <span className="font-medium text-accent">+ Create new player</span>{' '}
                "{query.trim()}"
              </button>
            )}

            {matches.map((player) => {
              const alreadyOnThisTeam = rosterIds.has(player.id)
              return (
                <button
                  key={player.id}
                  onClick={() => handleAddExisting(player)}
                  disabled={alreadyOnThisTeam}
                  className={`w-full flex items-center justify-between text-left px-2 py-2 rounded-lg text-sm ${
                    alreadyOnThisTeam
                      ? 'text-ink-faint cursor-not-allowed bg-page'
                      : 'text-ink hover:bg-panel-alt'
                  }`}
                >
                  <span>
                    {player.name}
                    {player.playerCode && (
                      <span className="text-ink-faint font-normal"> · {player.playerCode}</span>
                    )}
                  </span>
                  <span className="text-xs text-ink-faint">
                    {alreadyOnThisTeam ? 'Already on this team' : 'Existing player · tap to add'}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Roster list */}
      {roster.length === 0 ? (
        <div className="text-center text-ink-faint py-10 border border-dashed border-line rounded-xl">
          No players yet. Search above to add your first player.
        </div>
      ) : (
        <div className="space-y-2">
          {roster.map((player) => (
            <div
              key={player.rosterEntryId}
              className="flex items-center justify-between rounded-lg border border-line bg-panel px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={player.jerseyNumber ?? ''}
                  onChange={(e) => handleJerseyEdit(player.rosterEntryId, e.target.value)}
                  placeholder="#"
                  className="w-10 rounded-md border border-line-strong px-1 py-1 text-sm text-center focus:outline-none focus:ring-2 focus:ring-accent"
                />
                <label className="relative h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-full border border-line-strong bg-panel-alt text-ink-faint flex items-center justify-center text-[10px] hover:border-accent" title="Add or change photo">
                  {player.photoUrl ? <img src={player.photoUrl} alt="" className="h-full w-full object-cover" /> : 'Photo'}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => { handlePhoto(player, e.target.files?.[0]); e.target.value = '' }} />
                </label>
                <span className="font-medium text-ink">
                  {player.name}
                  {player.playerCode && (
                    <span className="text-ink-faint font-normal text-xs"> · {player.playerCode}</span>
                  )}
                </span>
              </div>
              <button
                onClick={() => handleRemove(player.rosterEntryId)}
                className="text-xs text-ink-faint hover:text-live"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
