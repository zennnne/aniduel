// How the Compare page looks two users up (#113), as useLookup does for one: `?user=A&vs=B` loads at once and is the
// share link, a comparison reads fresh from AniList with AniDuel!'s login if there is one, Back and Forward land on
// earlier comparisons, and one that is no longer the latest is dropped when it lands.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { LoadProgress } from '../../anilyze/load.ts'
import { checkLogin, type OwnName } from '../../anilyze/login.ts'
import type { ToolSession } from '../../anilyze/types.ts'
import type { Side } from '../compare.ts'
import { loadCompare, type ComparePair } from '../loadCompare.ts'
import { compareSearchFor, pairOf, type CompareLoadState } from './compareView.ts'

function landingOn(search: string): CompareLoadState {
  const pair = pairOf(search)
  return pair ? { kind: 'loading', pair } : { kind: 'idle' }
}

export type CompareLookup = {
  search: string
  own: OwnName
  load: CompareLoadState
  lookUp: (pair: ComparePair) => void
  retry: () => void
}

export function useCompare(session: ToolSession): CompareLookup {
  const [search, setSearch] = useState(() => window.location.search)
  const [own, setOwn] = useState<OwnName>(() => (session.token ? { kind: 'checking' } : { kind: 'none' }))
  const [load, setLoad] = useState<CompareLoadState>(() => landingOn(window.location.search))
  // Which name the comparison in `load` is reading and how far; kept apart so it doesn't start the comparison again.
  const [progress, setProgress] = useState<{ of: CompareLoadState; side: Side; progress: LoadProgress } | null>(null)
  const token = useRef(session.token)

  const shown = useMemo(
    (): CompareLoadState =>
      load.kind === 'loading' && progress?.of === load ? { ...load, side: progress.side, progress: progress.progress } : load,
    [load, progress],
  )

  // Each comparison reads fresh from AniList; one that is no longer the latest is dropped when it lands.
  useEffect(() => {
    if (load.kind !== 'loading') return
    const { pair } = load
    let live = true
    loadCompare({ fetch: session.fetch, token: token.current }, pair, (side, next) => live && setProgress({ of: load, side, progress: next })).then(
      (loaded) => live && setLoad({ kind: 'loaded', pair, loaded }),
    )
    return () => void (live = false)
  }, [load, session])

  useEffect(() => {
    let live = true
    checkLogin(session).then((login) => {
      if (!live) return
      token.current = login.token
      setOwn(login.own)
    })
    return () => void (live = false)
  }, [session])

  // Back or Forward lands on another comparison: it loads like a shared link.
  useEffect(() => {
    const onPop = () => {
      setSearch(window.location.search)
      setLoad(landingOn(window.location.search))
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  function lookUp(pair: ComparePair) {
    const next = compareSearchFor(window.location.search, pair)
    if (next !== window.location.search) window.history.pushState(null, '', next)
    setSearch(next)
    setLoad({ kind: 'loading', pair })
  }

  function retry() {
    if (load.kind === 'loaded') setLoad({ kind: 'loading', pair: load.pair })
  }

  return { search, own, load: shown, lookUp, retry }
}
