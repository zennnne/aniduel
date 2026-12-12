// The Compare page's view (#113): from the URL query (`?user=A&vs=B`, the share link), the AniDuel! login (if any) and
// the load, which two names to look up, what the search page says, and what the two cards and the strip between them
// show. Pure: the page renders it and does what it says.
import type { LoadProgress } from '../../anilyze/load.ts'
import type { OwnName } from '../../anilyze/login.ts'
import { failureMessage, headerLinks, progressLine, userOf, type FailureMessage, type HeaderLink } from '../../anilyze/ui/toolView.ts'
import { pluralWord } from '../../ui/meta.ts'
import type { Side } from '../compare.ts'
import type { CompareLoad, ComparePair } from '../loadCompare.ts'
import { TASTE_CARD } from '../tool.ts'
import { cardOf, type CardModel } from './tasteView.ts'

/** The comparison: none yet, one under way (which name is being read, and how far), or what it came to. */
export type CompareLoadState =
  | { kind: 'idle' }
  | { kind: 'loading'; pair: ComparePair; side?: Side; progress?: LoadProgress }
  | { kind: 'loaded'; pair: ComparePair; loaded: CompareLoad }

export type CompareViewInput = { search: string; own: OwnName; load: CompareLoadState }

/** The strip between the two cards: the Taste Match % and the title they disagree on most. */
export type StripModel = {
  nameA: string
  nameB: string
  /** "63%", or "?" when the lists have too little in common. */
  percent: string
  /** The thin line under the %: what it was read from, or why there is none. */
  note: string
  disagree: { name: string; siteUrl: string; liked: string; scores: string } | null
}

export type CompareScreen =
  /** The search: before a comparison, or with why one name or both couldn't be read (each name's own message). */
  | { kind: 'search'; errors: FailureMessage[]; retry: boolean }
  | { kind: 'loading'; userName: string; progress: string }
  | { kind: 'compare'; a: CardModel; b: CardModel; strip: StripModel }

export type CompareView = {
  /** Two names to load now: a shared `?user=&vs=` link before anything has loaded. */
  loadNow: ComparePair | null
  /** The names the two fields hold: the link's, the first falling back to the logged-in user's own. */
  formPair: ComparePair
  screen: CompareScreen
  crossLinks: HeaderLink[]
}

/** The name in `?vs=`, or null when there is none. */
export function vsOf(search: string): string | null {
  return new URLSearchParams(search).get('vs')?.trim() || null
}

/** Both names from the query, or null unless both are there. */
export function pairOf(search: string): ComparePair | null {
  const a = userOf(search)
  const b = vsOf(search)
  return a && b ? { a, b } : null
}

/** The share link for comparing `pair`: `?user=` and `?vs=` set, the rest of the query kept. */
export function compareSearchFor(search: string, { a, b }: ComparePair): string {
  const params = new URLSearchParams(search)
  params.set('user', a)
  params.set('vs', b)
  return `?${params}`
}

/** A single card's link from a comparison: `?vs=` taken off, `?user=` set. */
export function singleSearchFor(search: string, userName: string): string {
  const params = new URLSearchParams(search)
  params.delete('vs')
  params.set('user', userName)
  return `?${params}`
}

export function compareView({ search, own, load }: CompareViewInput): CompareView {
  const shared = pairOf(search)
  const formPair = { a: userOf(search) ?? (own.kind === 'known' ? own.name : ''), b: vsOf(search) ?? '' }
  return {
    loadNow: load.kind === 'idle' ? shared : null,
    formPair,
    screen: screenOf(load, own),
    crossLinks: headerLinks(TASTE_CARD.crossLinks, search),
  }
}

function screenOf(load: CompareLoadState, own: OwnName): CompareScreen {
  switch (load.kind) {
    case 'idle':
      return { kind: 'search', errors: [], retry: false }
    case 'loading': {
      const userName = load.side === 'b' ? load.pair.b : load.pair.a
      return { kind: 'loading', userName, progress: progressLine(load.progress) }
    }
    case 'loaded': {
      const { pair, loaded } = load
      const errors: FailureMessage[] = []
      if (!loaded.a.ok) errors.push(failureMessage(loaded.a.failure, pair.a, own, TASTE_CARD.needs))
      if (!loaded.b.ok) errors.push(failureMessage(loaded.b.failure, pair.b, own, TASTE_CARD.needs))
      if (!loaded.a.ok || !loaded.b.ok) return { kind: 'search', errors, retry: errors.some((error) => error.retry) }
      const a = cardOf(loaded.a.result)
      const b = cardOf(loaded.b.result)
      return { kind: 'compare', a, b, strip: stripOf(a.userName, b.userName, loaded) }
    }
  }
}

/** A score on the 10-point scale as people write it: 9, 8.5. */
const scoreText = (score: number) => String(Math.round(score * 10) / 10)

function stripOf(nameA: string, nameB: string, { match }: CompareLoad): StripModel {
  const shared = match?.sharedFranchises ?? 0
  const percent = match?.percent ?? null
  const note =
    percent === null
      ? 'Too little in common to tell yet. Score more of the same shows.'
      : shared > 0
        ? `From ${shared} ${pluralWord(shared, 'show')} you both scored, and how you each rate genres and tags.`
        : 'From how you each rate genres and tags: no shows in common yet.'
  const disagreement = match?.disagreeMost ?? null
  const disagree = disagreement && {
    name: disagreement.title.title.english ?? disagreement.title.title.romaji,
    siteUrl: disagreement.title.siteUrl,
    liked: `${disagreement.likedBy === 'a' ? nameA : nameB} liked it more`,
    scores: `${nameA} ${scoreText(disagreement.scoreA)} · ${nameB} ${scoreText(disagreement.scoreB)}`,
  }
  return { nameA, nameB, percent: percent === null ? '?' : `${percent}%`, note, disagree }
}
