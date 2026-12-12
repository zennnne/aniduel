// Expectation and Gap (#106, numbers from #107's docs/research/taste-card.md §2-3): what the user's score would be for a
// title from AniList's community score alone, on the user's own scale, and how far their real score sits from it. Every
// insight that compares a group of titles (a tag, a person, a format) reads the Gaps through `groupStat`, with one chance
// test for all of them. Shared by the Taste Card's boxes.
import type { TasteTitle } from './types.ts'

/** Distinct scores a list needs for a line to mean anything: one tested list scored every title 10, another used two values. */
export const MIN_DISTINCT_SCORES = 3

/** One counted title as the insights read it; `score`, `expectation` and `gap` on AniList's 0-100 scale. */
export type GapTitle = {
  title: TasteTitle
  score: number
  expectation: number
  gap: number
  /** Which Franchise it belongs to: titles joined by SEQUEL/PREQUEL among the counted titles share one. */
  franchise: number
  /** 1/n for each of an n-title Franchise's titles, so a long series weighs as one. */
  weight: number
}

export type Expectation = {
  titles: GapTitle[]
  /** The line: expectation = intercept + slope × AniList's mean score. */
  intercept: number
  slope: number
  /** How many Franchises the counted titles form. */
  franchises: number
  /** The spread of the user's Franchise mean Gaps: the unit of the chance test. */
  spread: number
}

/** A group of titles (a genre, a tag, a person, a format): its Franchise-weighted mean Gap, how clear it is, and on how many Franchises. */
export type GroupStat = { gap: number; z: number; franchises: number }

/** The user's score out of 100: AniList gives it on the 10-point decimal scale. */
const scoreOf = (title: TasteTitle) => title.score * 10

/** Each title's Franchise, as the index of one of its titles: SEQUEL/PREQUEL chains among these titles only. */
function franchisesOf(titles: readonly TasteTitle[]): number[] {
  const at = new Map(titles.map((title, i) => [title.mediaId, i]))
  const parent = titles.map((_, i) => i)
  const root = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]]
    return i
  }
  titles.forEach((title, i) => {
    for (const relation of title.relations) {
      const j = at.get(relation.mediaId)
      if (j !== undefined) parent[root(i)] = root(j)
    }
  })
  return titles.map((_, i) => root(i))
}

/** Weighted least squares of y on x: [intercept, slope]; a flat line through the mean when x doesn't vary. */
export function weightedLine(x: readonly number[], y: readonly number[], w: readonly number[]): [number, number] {
  const sw = w.reduce((a, b) => a + b, 0)
  const mx = x.reduce((a, v, i) => a + v * w[i], 0) / sw
  const my = y.reduce((a, v, i) => a + v * w[i], 0) / sw
  let vx = 0
  let cxy = 0
  x.forEach((v, i) => {
    vx += w[i] * (v - mx) ** 2
    cxy += w[i] * (v - mx) * (y[i] - my)
  })
  const slope = vx ? cxy / vx : 0
  return [my - slope * mx, slope]
}

/**
 * The user's Expectation over their counted titles (watched, scored, with an AniList mean score): a Franchise-weighted
 * straight line of their score on AniList's, so a strict and a generous scorer with the same taste get the same Gaps.
 * Null when the scores take fewer than MIN_DISTINCT_SCORES values, where no line means anything.
 */
export function expectationOf(counted: readonly TasteTitle[]): Expectation | null {
  if (new Set(counted.map(scoreOf)).size < MIN_DISTINCT_SCORES) return null
  const franchise = franchisesOf(counted)
  const size = new Map<number, number>()
  for (const f of franchise) size.set(f, (size.get(f) ?? 0) + 1)
  const weight = franchise.map((f) => 1 / (size.get(f) ?? 1))
  const [intercept, slope] = weightedLine(
    counted.map((title) => title.meanScore ?? 0),
    counted.map(scoreOf),
    weight,
  )
  const titles = counted.map((title, i): GapTitle => {
    const expectation = intercept + slope * (title.meanScore ?? 0)
    return { title, score: scoreOf(title), expectation, gap: scoreOf(title) - expectation, franchise: franchise[i], weight: weight[i] }
  })
  const means = new Map<number, number>()
  for (const t of titles) means.set(t.franchise, (means.get(t.franchise) ?? 0) + t.gap * t.weight)
  const values = [...means.values()]
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  const spread = Math.sqrt(values.reduce((a, v) => a + (v - mean) ** 2, 0) / Math.max(values.length - 1, 1)) || 1
  return { titles, intercept, slope, franchises: values.length, spread }
}

/**
 * A group's mean Gap, Franchise-weighted, and its z: the mean over its standard error with the Franchise as the unit
 * (#107 §3). A Franchise only partly in the group weighs only its titles that are.
 */
export function groupStat(expectation: Expectation, members: readonly GapTitle[]): GroupStat {
  const share = new Map<number, number>()
  let sum = 0
  for (const t of members) {
    share.set(t.franchise, (share.get(t.franchise) ?? 0) + t.weight)
    sum += t.weight * t.gap
  }
  const total = [...share.values()].reduce((a, b) => a + b, 0)
  if (!total) return { gap: 0, z: 0, franchises: 0 }
  const gap = sum / total
  const se = (expectation.spread * Math.sqrt([...share.values()].reduce((a, v) => a + v * v, 0))) / total
  return { gap, z: se ? gap / se : 0, franchises: share.size }
}

/** Every group the titles fall into by `keysOf` (a title may be in several, once each), with its numbers. */
export function groupsBy(expectation: Expectation, keysOf: (title: GapTitle) => Iterable<string>): Map<string, GroupStat> {
  const members = new Map<string, GapTitle[]>()
  for (const t of expectation.titles) {
    for (const key of new Set(keysOf(t))) {
      const titles = members.get(key)
      if (titles) titles.push(t)
      else members.set(key, [t])
    }
  }
  return new Map([...members].map(([key, titles]) => [key, groupStat(expectation, titles)]))
}
