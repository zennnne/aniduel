// Versus the hype (#106, #107 §6): how much a title's popularity moves the user's score, against how much it moves their
// Expectation (AniList's own mean moves with popularity too), and the popular hit they liked least.
import { weightedLine, type Expectation } from './expectation.ts'
import { HIT_MIN_POPULARITY, HYPE_MIN_CROWD_SLOPE, HYPE_MIN_FRANCHISES } from './numbers.ts'
import type { HypeLabel } from './title.ts'
import type { TasteTitle } from './types.ts'

/** The box's label and its thin line, from the ratio's band (#106's Word bank, edges from #107). */
export type HypeBand = { label: HypeLabel; line: string }

/** Bands from the lowest ratio up: each holds below its `under`. */
const BANDS: ReadonlyArray<HypeBand & { under: number }> = [
  { under: -0.3, label: 'Against the grain', line: 'You score the less-known shows higher' },
  { under: 0.5, label: 'Hype-proof', line: 'A show’s popularity doesn’t move your score' },
  { under: 0.85, label: 'Middle of the road', line: 'Popularity moves you a little' },
  { under: 1.15, label: 'Follows the crowd', line: 'Your scores rise with a show’s popularity, as AniList’s do' },
  { under: Infinity, label: 'Rides the hype', line: 'You score the big hits higher' },
]

export type Hype = HypeBand & {
  /**
   * The user's score slope on log10 popularity over their Expectation's: 1 = popularity moves them as it moves
   * AniList, 0 = not at all, below 0 = they score popular shows lower.
   */
  ratio: number
  /** Where the meter's marker sits: 0 = Follows the crowd, 1 = Own taste. */
  meter: number
  /** The title with the lowest Gap among those with HIT_MIN_POPULARITY or more, never a Hentai title; none if no hit. */
  leastLikedHit: TasteTitle | null
}

export function hypeBandOf(ratio: number): HypeBand {
  const { label, line } = BANDS.find((band) => ratio < band.under)!
  return { label, line }
}

/** The meter: (1.5 - ratio) / 2, kept between 0 and 1. */
export const meterOf = (ratio: number): number => Math.min(1, Math.max(0, (1.5 - ratio) / 2))

/**
 * The box, or null when it's left off: fewer than HYPE_MIN_FRANCHISES Franchises with a popularity, or an Expectation
 * that barely moves with popularity (the ratio would be noise).
 */
export function versusTheHype(expectation: Expectation): Hype | null {
  const titles = expectation.titles.filter((t) => (t.title.popularity ?? 0) > 0)
  if (new Set(titles.map((t) => t.franchise)).size < HYPE_MIN_FRANCHISES) return null
  const x = titles.map((t) => Math.log10(t.title.popularity!))
  const w = titles.map((t) => t.weight)
  const [, user] = weightedLine(x, titles.map((t) => t.score), w)
  const crowd = expectation.slope * weightedLine(x, titles.map((t) => t.title.meanScore ?? 0), w)[1]
  if (!(crowd > HYPE_MIN_CROWD_SLOPE)) return null
  const ratio = user / crowd
  const hits = titles.filter((t) => t.title.popularity! >= HIT_MIN_POPULARITY && !t.title.genres.includes('Hentai'))
  const hit = hits.reduce<(typeof hits)[number] | null>((low, t) => (!low || t.gap < low.gap ? t : low), null)
  return { ...hypeBandOf(ratio), ratio, meter: meterOf(ratio), leastLikedHit: hit?.title ?? null }
}
