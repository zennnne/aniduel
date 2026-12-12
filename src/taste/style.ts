// The card's Style section (#106, #111), worked out from the counted titles and their Gaps: Signature, Scoring,
// Decides fast and Guilty pleasures. Best fit is worked out with the boxes (#109). Numbers from the research (#107).
import type { Expectation, GapTitle } from './expectation.ts'
import type { TasteTitle } from './types.ts'

/** No title with the Hentai genre is ever named on the card. */
const isAdultTitle = (title: TasteTitle) => title.genres.includes('Hentai')

/** AniList's community score for a counted title (always there on one). */
const crowdOf = (t: { title: TasteTitle }) => t.title.meanScore ?? 0

/** Signature and Guilty pleasures come from the user's own top quarter of scores. */
const OWN_TOP = 0.25
/** Guilty pleasures: titles AniList's community scores under this (0-100). */
const GUILTY_MEAN_UNDER = 70
export const GUILTY_MAX = 3
/** Decides fast needs this many drops of shows longer than SHORT_SHOW episodes. */
const DROPS_MIN = 5
const SHORT_SHOW = 4

/** The Scoring words, strictest first: the user's mean score minus AniList's on the same titles (0-100). */
export type ScoringBand =
  | 'Strict, well below the crowd'
  | 'A bit stricter than the crowd'
  | 'In line with the crowd'
  | 'A bit kinder than the crowd'
  | 'Generous, well above the crowd'

/** Decides fast's heading follows the result; its value says when the user drops. */
export type DecidesHeading = 'Decides fast' | 'Gives it time' | 'Holds on long' | 'Sees it through'
export type Decides = { heading: DecidesHeading; value: string }

export type Style = {
  /** The title with the largest Gap among the user's own top quarter; null when every one is adult. */
  signature: TasteTitle | null
  scoring: ScoringBand
  decides: Decides
  /** Up to GUILTY_MAX titles, largest Gap first. Empty when none qualify. */
  guilty: TasteTitle[]
}

/**
 * The Style items from the counted titles' Gaps and the watched titles' drops. With no Expectation (scores in fewer
 * than 3 values) there are no Gaps, so Signature and Guilty pleasures are left off and Scoring reads the counted titles
 * each as one.
 */
export function styleOf(expectation: Expectation | null, counted: readonly TasteTitle[], watched: readonly TasteTitle[]): Style {
  const signature = expectation && signatureOf(expectation)
  return {
    signature: signature?.title ?? null,
    scoring: scoringOf(expectation?.titles ?? counted.map((title) => ({ title, score: title.score * 10, weight: 1 }))),
    decides: decidesOf(watched),
    guilty: expectation ? guiltyOf(expectation, signature) : [],
  }
}

/** The lowest score still in the user's own top `share` of scores. */
function ownTopCut(expectation: Expectation, share: number): number {
  const scores = expectation.titles.map((t) => t.score).sort((a, b) => a - b)
  return scores[Math.max(0, Math.ceil((1 - share) * scores.length) - 1)]
}

function signatureOf(expectation: Expectation): GapTitle | null {
  const cut = ownTopCut(expectation, OWN_TOP)
  let best: GapTitle | null = null
  for (const t of expectation.titles) {
    if (t.score >= cut && !isAdultTitle(t.title) && (!best || t.gap > best.gap)) best = t
  }
  return best
}

function scoringOf(titles: readonly Pick<GapTitle, 'title' | 'score' | 'weight'>[]): ScoringBand {
  const weight = titles.reduce((a, t) => a + t.weight, 0)
  const diff = titles.reduce((a, t) => a + (t.score - crowdOf(t)) * t.weight, 0) / weight
  if (diff <= -12) return 'Strict, well below the crowd'
  if (diff <= -5) return 'A bit stricter than the crowd'
  if (diff < 3) return 'In line with the crowd'
  if (diff < 10) return 'A bit kinder than the crowd'
  return 'Generous, well above the crowd'
}

/**
 * When the user drops: the episode by which three quarters of their drops happened, counting only shows longer than
 * SHORT_SHOW episodes (a show whose length AniList doesn't know yet counts).
 */
function decidesOf(watched: readonly TasteTitle[]): Decides {
  const drops = watched.filter((t) => t.status === 'DROPPED' && !(t.episodes && t.episodes <= SHORT_SHOW))
  if (drops.length === 0) return { heading: 'Sees it through', value: 'Finished everything' }
  if (drops.length < DROPS_MIN) return { heading: 'Sees it through', value: 'Rarely drops a show' }
  const progress = drops.map((t) => Math.max(t.progress, 1)).sort((a, b) => a - b)
  const ep = progress[Math.min(progress.length - 1, Math.ceil(0.75 * progress.length) - 1)]
  if (ep <= 3) return { heading: 'Decides fast', value: `Drops by episode ${ep}` }
  if (ep <= 6) return { heading: 'Gives it time', value: `Drops around episode ${ep}` }
  return { heading: 'Holds on long', value: ep > 7 ? `Drops after episode ${ep - 1}` : 'Drops around episode 7' }
}

/** Titles the crowd scores under GUILTY_MEAN_UNDER in the user's own top quarter, one per Franchise, never the Signature's. */
function guiltyOf(expectation: Expectation, signature: GapTitle | null): TasteTitle[] {
  const cut = ownTopCut(expectation, OWN_TOP)
  const pool = expectation.titles
    .filter((t) => crowdOf(t) < GUILTY_MEAN_UNDER && t.score >= cut && t !== signature && !isAdultTitle(t.title))
    .sort((a, b) => b.gap - a.gap)
  const seen = new Set<number>(signature ? [signature.franchise] : [])
  const out: TasteTitle[] = []
  for (const t of pool) {
    if (seen.has(t.franchise)) continue
    seen.add(t.franchise)
    out.push(t.title)
    if (out.length === GUILTY_MAX) break
  }
  return out
}
