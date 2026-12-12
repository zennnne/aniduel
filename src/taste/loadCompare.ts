// Compare's load (#113): both users' Taste Cards, read one after the other to stay under AniList's limit, and their
// Taste Match once both have loaded. Each name keeps its own failure, so the page can say which one couldn't be read.
import type { LoadProgress } from '../anilyze/load.ts'
import { tasteMatch, type Side, type TasteMatch } from './compare.ts'
import { loadTasteCard, type TasteCardLoad } from './loadTasteCard.ts'
import type { TasteSession } from './types.ts'

/** The two names: `a` from `?user=`, `b` from `?vs=`. */
export type ComparePair = { a: string; b: string }

/** Each user's card load, and their Taste Match when both loaded. */
export type CompareLoad = { a: TasteCardLoad; b: TasteCardLoad; match: TasteMatch | null }

/** Hears which name is being read and how far it has got. */
export type OnCompareProgress = (side: Side, progress: LoadProgress) => void

async function loadSide(session: TasteSession, userName: string, onProgress?: (progress: LoadProgress) => void): Promise<TasteCardLoad> {
  try {
    return await loadTasteCard(session, userName, onProgress)
  } catch (error) {
    return { ok: false, failure: { kind: 'api', message: String(error) } }
  }
}

export async function loadCompare(session: TasteSession, pair: ComparePair, onProgress?: OnCompareProgress): Promise<CompareLoad> {
  const a = await loadSide(session, pair.a, onProgress && ((progress) => onProgress('a', progress)))
  const b = await loadSide(session, pair.b, onProgress && ((progress) => onProgress('b', progress)))
  const match = a.ok && b.ok ? tasteMatch(a.result.expectation, b.result.expectation) : null
  return { a, b, match }
}
