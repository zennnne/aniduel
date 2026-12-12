// The Taste Card page's single entry point: reads a user's list and who they are from AniList, and works out what the
// card shows: the header (name, avatar and Title), the Top 3 (#108), the user's Expectation, the boxes worked out from
// its Gaps (#109 on: Taste beyond expectation) and the Style section (Signature, Scoring, Decides fast and Guilty
// pleasures from #111, Best fit from #109).
import { readListOwner } from '../anilyze/listGateway.ts'
import { loadFresh, type Loaded, type OnProgress } from '../anilyze/load.ts'
import { rewatchesOf } from '../anilyze/types.ts'
import { expectationOf, type Expectation } from './expectation.ts'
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
  /** The user's score predicted from AniList's, and each counted title's Gap. */
  expectation: Expectation
  /** Taste beyond expectation; null leaves the box off the card. */
  taste: TasteBox | null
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
 * Reads the user's list fresh (nothing is cached) and who they are. Fewer than MIN_COUNTED counted titles, or fewer than
 * MIN_DISTINCT_SCORES different scores among them (the Expectation's own floor), is the too-few-scored failure. A
 * token AniList refuses is dropped and the list read again without it, as on every AniLyze page. `onProgress` hears
 * how far the read has got.
 */
export function loadTasteCard(session: TasteSession, userName: string, onProgress?: OnProgress): Promise<TasteCardLoad> {
  return loadFresh(session, async (session): Promise<TasteCardLoad> => {
    const list = await readTasteList(session, userName, onProgress && ((titles) => onProgress({ step: 'list', titles })))
    onProgress?.({ step: 'favourites', titles: list.length })
    const owner = await readListOwner(session, userName)
    const scored = list.filter((title) => isWatched(title) && title.score > 0)
    const counted = scored.filter((title) => title.meanScore !== null)
    const expectation = counted.length < MIN_COUNTED ? null : expectationOf(counted)
    // Too few counted titles, or too few different scores for a line to mean anything (#106): no card.
    if (!expectation) return { ok: false, failure: { kind: 'too-few-scored', scored: counted.length } }
    const taste = tasteBeyond(expectation)
    const fit = bestFit(expectation)
    const style = styleOf(expectation, list.filter(isWatched))
    const title = titleOf({
      hype: null,
      scoring: style.scoring,
      decides: style.decides.heading,
      crew: [],
      above: taste?.above ?? [],
      fit: fit && { key: fit.groups[0].value, z: fit.groups[0].z },
      lean: leanTags(expectation).map((chip) => ({ name: chip.name, mean: chip.gap, z: chip.z })),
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
        bestFit: fit,
        title,
        style,
      },
    }
  })
}
