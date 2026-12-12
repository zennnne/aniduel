// How an AniLyze page looks a user up (every tool, and Taste Card): `?user=` loads at once and is the share link, a
// lookup reads fresh from AniList with AniDuel!'s login if there is one, Back and Forward land on earlier lookups, and
// a lookup that is no longer the latest is dropped when it lands. What the page shows of it is its own view's.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Loaded, LoadProgress, OnProgress } from '../load.ts'
import { checkLogin, type OwnName } from '../login.ts'
import type { ToolSession } from '../types.ts'
import { searchFor, userOf, type LoadState } from './toolView.ts'

/** The lookup a page with this query starts on: a shared `?user=` already loading, else nothing yet. */
function landingOn<L>(search: string): LoadState<L> {
  const shared = userOf(search)
  return shared ? { kind: 'loading', userName: shared } : { kind: 'idle' }
}

export type Lookup<L> = {
  /** `location.search`, the share link. */
  search: string
  own: OwnName
  /** The lookup, with how far it has got while it loads. */
  load: LoadState<L>
  /** What the user typed; null until they type. */
  typed: string | null
  setTyped: (typed: string | null) => void
  /** Looks `userName` up, putting it in the URL so the result can be shared as a link. */
  lookUp: (userName: string) => void
  /** Loads the last name again, after a failure that may pass (AniList busy or unreachable). */
  retry: () => void
}

/** `read` loads a user's list for the page (`loadTopStudios`, `loadTasteCard`, …), telling `onProgress` how far it is. */
export function useLookup<L extends Loaded<unknown>>(
  session: ToolSession,
  read: (session: ToolSession, userName: string, onProgress?: OnProgress) => Promise<L>,
): Lookup<L> {
  const [search, setSearch] = useState(() => window.location.search)
  const [own, setOwn] = useState<OwnName>(() => (session.token ? { kind: 'checking' } : { kind: 'none' }))
  // A shared `?user=` link starts loading straight away.
  const [load, setLoad] = useState<LoadState<L>>(() => landingOn(window.location.search))
  const [typed, setTyped] = useState<string | null>(null)
  // How far the lookup in `load` has got; kept apart so it doesn't start the lookup again, and dropped with it.
  const [progress, setProgress] = useState<{ of: LoadState<L>; progress: LoadProgress } | null>(null)
  // The token lookups send: the stored one, dropped once AniList refuses it.
  const token = useRef(session.token)

  const shown = useMemo(
    (): LoadState<L> => (load.kind === 'loading' && progress?.of === load ? { ...load, progress: progress.progress } : load),
    [load, progress],
  )

  // Each lookup reads fresh from AniList; one that is no longer the latest is dropped when it lands.
  useEffect(() => {
    if (load.kind !== 'loading') return
    const { userName } = load
    let live = true
    const onProgress = (next: LoadProgress) => live && setProgress({ of: load, progress: next })
    read({ fetch: session.fetch, token: token.current }, userName, onProgress)
      .catch((error: unknown) => ({ ok: false, failure: { kind: 'api', message: String(error) } }) as L)
      .then((loaded) => live && setLoad({ kind: 'loaded', userName, loaded }))
    return () => void (live = false)
  }, [load, read, session])

  useEffect(() => {
    let live = true
    checkLogin(session).then((login) => {
      if (!live) return
      token.current = login.token
      setOwn(login.own)
    })
    return () => void (live = false)
  }, [session])

  // Back or Forward lands on another lookup: it loads like a shared link.
  useEffect(() => {
    const onPop = () => {
      setSearch(window.location.search)
      setTyped(null)
      setLoad(landingOn(window.location.search))
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  function lookUp(userName: string) {
    const next = searchFor(window.location.search, userName)
    if (next !== window.location.search) window.history.pushState(null, '', next)
    setSearch(next)
    setTyped(null)
    setLoad({ kind: 'loading', userName })
  }

  function retry() {
    if (load.kind === 'loaded') setLoad({ kind: 'loading', userName: load.userName })
  }

  return { search, own, load: shown, typed, setTyped, lookUp, retry }
}
