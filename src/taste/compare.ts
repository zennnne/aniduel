// Compare (#113): how alike two users' tastes are, and the one title they disagree on most. Both read Gaps, not raw
// scores, so a friend who scores everything two points higher isn't counted as disagreeing (#106). Numbers from
// scripts/taste-card/match.py (#107): on the 35 tested lists the median pair got 48%, followed pairs 63%.
import { groupsBy, type Expectation, type GapTitle } from './expectation.ts'
import { tasteKeys } from './tasteBeyond.ts'
import type { TasteTitle } from './types.ts'

/** Shared Franchises the likeness on shared titles needs. */
export const MATCH_MIN_SHARED = 5
/** Genres and tags, each on at least PROFILE_MIN_FRANCHISES Franchises of both lists, the profile part needs. */
export const MATCH_MIN_PROFILE_KEYS = 10
export const PROFILE_MIN_FRANCHISES = 4
/** The shared-titles part's weight is shared / (shared + this): it leads once two lists share many Franchises. */
const SHARED_K = 30

/** The combined correlation becomes a % along straight lines through these points (#107). */
const PERCENT_CURVE: ReadonlyArray<readonly [number, number]> = [
  [-0.3, 5],
  [-0.1, 30],
  [0, 45],
  [0.15, 62],
  [0.3, 78],
  [0.6, 93],
  [1, 100],
]

/** Who of the two: the first name (`user`) or the second (`vs`). */
export type Side = 'a' | 'b'

/** The shared title with the largest difference in Gaps; `likedBy` rated it higher against their own Expectation. */
export type Disagreement = { title: TasteTitle; likedBy: Side; scoreA: number; scoreB: number }

export type TasteMatch = {
  /** 0 to 100, or null when the two lists have too little in common for either part. */
  percent: number | null
  /** Franchises both users counted. */
  sharedFranchises: number
  disagreeMost: Disagreement | null
}

/** The combined correlation as a %, along PERCENT_CURVE. */
export function matchPercent(r: number): number {
  const [first] = PERCENT_CURVE
  if (r <= first[0]) return first[1]
  for (let i = 1; i < PERCENT_CURVE.length; i++) {
    const [x0, y0] = PERCENT_CURVE[i - 1]
    const [x1, y1] = PERCENT_CURVE[i]
    if (r <= x1) return Math.round(y0 + ((y1 - y0) * (r - x0)) / (x1 - x0))
  }
  return 100
}

type Pair = [GapTitle, GapTitle]

function sharedTitles(a: readonly GapTitle[], b: readonly GapTitle[]): Pair[] {
  const byId = new Map(a.map((g) => [g.title.mediaId, g]))
  return b.flatMap((g): Pair[] => {
    const mine = byId.get(g.title.mediaId)
    return mine ? [[mine, g]] : []
  })
}

/** (1) On titles both counted, how alike their Gaps are; null under MATCH_MIN_SHARED shared Franchises. */
function sharedPart(shared: readonly Pair[], sharedFranchises: number): number | null {
  if (sharedFranchises < MATCH_MIN_SHARED) return null
  return weightedCorrelation(
    shared.map(([x]) => x.gap),
    shared.map(([, y]) => y.gap),
    shared.map(([x, y]) => Math.min(x.weight, y.weight)),
  )
}

/** (2) Their genre and tag profiles of mean Gaps, compared; works with few shared titles. */
function profilePart(a: Expectation, b: Expectation): number | null {
  const pa = groupsBy(a, tasteKeys)
  const pb = groupsBy(b, tasteKeys)
  const common = [...pa].filter(([key, x]) => x.franchises >= PROFILE_MIN_FRANCHISES && (pb.get(key)?.franchises ?? 0) >= PROFILE_MIN_FRANCHISES)
  if (common.length < MATCH_MIN_PROFILE_KEYS) return null
  return weightedCorrelation(
    common.map(([, x]) => x.gap),
    common.map(([key]) => pb.get(key)!.gap),
    common.map(() => 1),
  )
}

function disagreeMostOf(shared: readonly Pair[]): Disagreement | null {
  let best: Pair | null = null
  for (const pair of shared) {
    if (!best || Math.abs(pair[0].gap - pair[1].gap) > Math.abs(best[0].gap - best[1].gap)) best = pair
  }
  if (!best) return null
  const [x, y] = best
  return { title: x.title, likedBy: x.gap > y.gap ? 'a' : 'b', scoreA: x.title.score, scoreB: y.title.score }
}

/** Weighted correlation; null with fewer than 3 points or when either side doesn't vary. */
export function weightedCorrelation(x: readonly number[], y: readonly number[], w: readonly number[]): number | null {
  const sw = w.reduce((a, b) => a + b, 0)
  if (sw === 0 || x.length < 3) return null
  const mx = x.reduce((a, v, i) => a + v * w[i], 0) / sw
  const my = y.reduce((a, v, i) => a + v * w[i], 0) / sw
  let vx = 0
  let vy = 0
  let cxy = 0
  x.forEach((v, i) => {
    vx += w[i] * (v - mx) ** 2
    vy += w[i] * (y[i] - my) ** 2
    cxy += w[i] * (v - mx) * (y[i] - my)
  })
  if (vx < 1e-12 || vy < 1e-12) return null
  return cxy / Math.sqrt(vx * vy)
}

/**
 * Taste Match and Disagree most for two users' Expectations. A list whose scores barely vary has none (no line means
 * anything), and then there is nothing to compare.
 */
export function tasteMatch(a: Expectation | null, b: Expectation | null): TasteMatch {
  if (!a || !b) return { percent: null, sharedFranchises: 0, disagreeMost: null }
  const shared = sharedTitles(a.titles, b.titles)
  const sharedFranchises = new Set(shared.map(([x]) => x.franchise)).size
  const r1 = sharedPart(shared, sharedFranchises)
  const r2 = profilePart(a, b)
  const weight = sharedFranchises / (sharedFranchises + SHARED_K)
  const r = r1 === null ? r2 : r2 === null ? r1 : weight * r1 + (1 - weight) * r2
  return { percent: r === null ? null : matchPercent(r), sharedFranchises, disagreeMost: disagreeMostOf(shared) }
}
