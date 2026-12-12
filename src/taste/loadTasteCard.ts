// The Taste Card page's single entry point: reads a user's list and who they are from AniList, and works out what the
// card shows: the header (name, avatar and Title), the Top 3 (#108), the user's Expectation, the boxes worked out from
// its Gaps (Taste beyond expectation from #109, Favourite crew and Versus the hype from #110) and the Style section (Signature, Scoring, Decides fast and Guilty
// pleasures from #111, Best fit from #109).
import { readListOwner } from '../anilyze/listGateway.ts'
import { loadFresh, type Loaded, type OnProgress } from '../anilyze/load.ts'
import { rewatchesOf } from '../anilyze/types.ts'
import { favouriteCrew, type CrewPick } from './crew.ts'
import { expectationOf, type Expectation } from './expectation.ts'
import { versusTheHype, type Hype } from './hype.ts'
import { MIN_COUNTED } from './numbers.ts'
import { styleOf, type Style } from './style.ts'
import { bestFit, leanTags, tasteBeyond, type BestFit, type TasteBox } from './tasteBeyond.ts'
import { readTasteList } from './tasteGateway.ts'
import { titleOf, type CardTitle } from './title.ts'
import type { TasteSession, TasteTitle } from './types.ts'

export type TasteCard = {
  /** The user's name as AniList writes it. */
  userName: string
  avatar: string | null
  /** Up to three titles: the user's favourites in their order, then their highest scores. */
  top3: TasteTitle[]
  /** Watched titles with the user's score and AniList's community score: what the card's insights read. */
  counted: TasteTitle[]
  /** Watched titles the user scored, whether or not AniList has a community score for them. */
  scoredCount: number
  /** The user's score predicted from AniList's, and each counted title's Gap; null when the scores barely vary. */
  expectation: Expectation | null
  /** Taste beyond expectation; null leaves the box off the card. */
  taste: TasteBox | null
  /** Favourite crew, strongest first; empty leaves the box off the card. */
  crew: CrewPick[]
  /** Versus the hype; null leaves the box off the card. */
  hype: Hype | null
  /** The Best fit Style line; null leaves it off. */
  bestFit: BestFit | null
  /** The Title and the thin sentence under it. */
  title: CardTitle
  /** Signature, Scoring, Decides fast and Guilty pleasures. */
  style: Style
}

export type TasteCardLoad = Loaded<TasteCard>

/** Watched as the other tools define it: anything on the list but Planning. */
const isWatched = (title: TasteTitle) => title.status !== 'PLANNING'

/**
 * The Top 3 (#106): the user's AniList favourites in their order, then their highest scores, ties broken by more
 * rewatches. Only watched titles: a favourite still on Planning, or not on the list at all, is skipped.
 */
export function topThree(list: readonly TasteTitle[], favourites: readonly number[]): TasteTitle[] {
  const watched = new Map(list.filter(isWatched).map((title) => [title.mediaId, title]))
  const top: TasteTitle[] = []
  for (const id of favourites) {
    const title = watched.get(id)
    if (title && !top.includes(title)) top.push(title)
    if (top.length === 3) return top
  }
  const byScore = [...watched.values()]
    .filter((title) => title.score > 0 && !top.includes(title))
    .sort((a, b) => b.score - a.score || rewatchesOf(b) - rewatchesOf(a))
  return [...top, ...byScore].slice(0, 3)
}

/**
 * Reads the user's list fresh (nothing is cached) and who they are. Fewer than MIN_COUNTED counted titles is the
 * too-few-scored failure. A token AniList refuses is dropped and the list read again without it, as on every AniLyze
 * page. `onProgress` hears how far the read has got.
 */
export function loadTasteCard(session: TasteSession, userName: string, onProgress?: OnProgress): Promise<TasteCardLoad> {
  return loadFresh(session, async (session): Promise<TasteCardLoad> => {
    const list = await readTasteList(session, userName, onProgress && ((titles) => onProgress({ step: 'list', titles })))
    onProgress?.({ step: 'favourites', titles: list.length })
    const owner = await readListOwner(session, userName)
    const scored = list.filter((title) => isWatched(title) && title.score > 0)
    const counted = scored.filter((title) => title.meanScore !== null)
    if (counted.length < MIN_COUNTED) return { ok: false, failure: { kind: 'too-few-scored', scored: counted.length } }
    const expectation = expectationOf(counted)
    const taste = expectation && tasteBeyond(expectation)
    const fit = expectation && bestFit(expectation)
    const crew = expectation ? favouriteCrew(expectation) : []
    const hype = expectation && versusTheHype(expectation)
    const style = styleOf(expectation, counted, list.filter(isWatched))
    const title = titleOf({
      hype: hype?.label ?? null,
      scoring: style.scoring,
      decides: style.decides.heading,
      crew: crew.map((person) => ({ kind: person.role, z: person.z })),
      above: taste?.above ?? [],
      fit: fit && { key: fit.groups[0].value, z: fit.groups[0].z },
      lean: (expectation ? leanTags(expectation) : []).map((chip) => ({ name: chip.name, mean: chip.gap, z: chip.z })),
    })
    return {
      ok: true,
      result: {
        userName: owner.name,
        avatar: owner.avatar,
        top3: topThree(list, owner.favourites),
        counted,
        scoredCount: scored.length,
        expectation,
        taste,
        crew,
        hype,
        bestFit: fit,
        title,
        style,
      },
    }
  })
}
