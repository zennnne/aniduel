import { describe, expect, it } from 'vitest'
import { matchPercent, tasteMatch as matchOf } from './compare.ts'
import { expectationOf } from './expectation.ts'
import type { TasteTitle } from './types.ts'

const tasteMatch = (a: TasteTitle[], b: TasteTitle[]) => matchOf(expectationOf(a), expectationOf(b))

const TAGS = ['Iyashikei', 'Mecha', 'Time Travel', 'Sports', 'Idol', 'Detective', 'Space', 'Cooking', 'Vampire', 'Band', 'Military', 'School']
/** How much one taste likes each tag, in score points (100-point scale). */
const LIKES = [12, -10, 8, -6, 4, -12, 10, -4, 6, -8, 2, -2]

type Options = { relations?: TasteTitle['relations']; tags?: string[] }

function title(mediaId: number, score: number, meanScore: number, options: Options = {}): TasteTitle {
  return {
    mediaId,
    status: 'COMPLETED',
    score,
    progress: 12,
    repeat: 0,
    episodes: 12,
    duration: 24,
    relations: options.relations ?? [],
    title: { romaji: `Title ${mediaId}`, english: null, native: null },
    coverUrl: null,
    coverColor: null,
    bannerUrl: null,
    siteUrl: `https://anilist.co/anime/${mediaId}`,
    meanScore,
    popularity: 1000,
    genres: ['Drama'],
    tags: (options.tags ?? []).map((name) => ({ name, rank: 80, category: null, isAdult: false, isMediaSpoiler: false, isGeneralSpoiler: false })),
    format: 'TV',
    source: 'MANGA',
    staff: [],
  }
}

/** The tags of title `i`: three of the twelve, turning so every tag is on about ten titles. */
const tagsOf = (i: number) => [TAGS[i % 12], TAGS[(i * 5 + 1) % 12], TAGS[(i * 7 + 3) % 12]]
/** AniList's mean for title `i`: 60 to 87, not tied to the tags. */
const meanOf = (i: number) => 60 + ((i * 11) % 28)
/** How much `likes` likes title `i`. */
const likeOf = (i: number, likes: readonly number[]) => [...new Set(tagsOf(i))].reduce((sum, tag) => sum + likes[TAGS.indexOf(tag)], 0)

/**
 * A list of `count` titles from id `from`: the 10-point score is `scale(AniList mean + how much the taste likes it)`,
 * so `scale` sets how strict or generous the scorer is and `likes` their taste.
 */
function list(from: number, count: number, likes: readonly number[], scale: (points: number) => number): TasteTitle[] {
  return Array.from({ length: count }, (_, k) => {
    const i = from + k
    const points = meanOf(i) + likeOf(i, likes)
    return title(i, Math.round(scale(points)) / 10, meanOf(i), { tags: tagsOf(i) })
  })
}

const strict = (points: number) => points - 15
const generous = (points: number) => 50 + points / 2
const opposite = LIKES.map((like) => -like)

describe('Taste Match', () => {
  it('is high for the same taste on different scales: a strict scorer and a generous one agree', () => {
    const match = tasteMatch(list(1, 40, LIKES, strict), list(1, 40, LIKES, generous))
    expect(match.percent).toBeGreaterThanOrEqual(95)
    expect(match.sharedFranchises).toBe(40)
  })

  it('is low for opposite tastes', () => {
    const match = tasteMatch(list(1, 40, LIKES, strict), list(1, 40, opposite, strict))
    expect(match.percent).toBeLessThanOrEqual(10)
  })

  it('still gives a % with few shared titles, from the genre and tag profiles', () => {
    const a = list(1, 40, LIKES, strict)
    const b = [...list(101, 40, LIKES, generous), ...list(1, 2, LIKES, generous)]
    const match = tasteMatch(a, b)
    expect(match.sharedFranchises).toBe(2)
    expect(match.percent).toBeGreaterThanOrEqual(90)
  })

  it('gives a low % for opposite tastes with few shared titles too', () => {
    const match = tasteMatch(list(1, 40, LIKES, strict), list(101, 40, opposite, generous))
    expect(match.percent).toBeLessThanOrEqual(10)
  })

  it('gives no % when the lists have too little in common for either part', () => {
    const a = Array.from({ length: 20 }, (_, i) => title(i + 1, 5 + (i % 5), 70))
    const b = Array.from({ length: 20 }, (_, i) => title(i + 101, 5 + (i % 5), 70))
    expect(tasteMatch(a, b)).toMatchObject({ percent: null, sharedFranchises: 0, disagreeMost: null })
  })

  it('counts a Franchise once among the shared titles', () => {
    const sequels = (id: number, ids: number[]) => ids.filter((other) => other !== id).map((mediaId) => ({ type: 'SEQUEL' as const, mediaId }))
    const series = [1, 2, 3, 4]
    const a = series.map((id) => title(id, 5 + id, 60 + 5 * id, { relations: sequels(id, series) }))
    expect(tasteMatch(a, a).sharedFranchises).toBe(1)
  })
})

describe('Disagree most', () => {
  it('names the shared title with the largest difference in Gaps, and who liked it', () => {
    // A scores everything 7 but loves title 3; B scores AniList's mean but hates title 3. Only title 3 really splits them.
    const means = [60, 65, 70, 75, 80, 85]
    const a = means.map((mean, i) => title(i + 1, i === 2 ? 10 : 7 + i / 10, mean))
    const b = means.map((mean, i) => title(i + 1, i === 2 ? 3 : mean / 10, mean))
    const { disagreeMost } = tasteMatch(a, b)
    expect(disagreeMost).toMatchObject({ title: { mediaId: 3 }, likedBy: 'a', scoreA: 10, scoreB: 3 })
    expect(tasteMatch(b, a).disagreeMost).toMatchObject({ title: { mediaId: 3 }, likedBy: 'b', scoreA: 3, scoreB: 10 })
  })
})

describe('a list with no Expectation', () => {
  it('gives no % and no Disagree most', () => {
    const flat = Array.from({ length: 20 }, (_, i) => title(i + 1, 10, 60 + i))
    expect(tasteMatch(flat, list(1, 40, LIKES, strict))).toEqual({ percent: null, sharedFranchises: 0, disagreeMost: null })
  })
})

describe('matchPercent', () => {
  it('runs along straight lines through the points #107 set', () => {
    expect([-1, -0.3, -0.1, 0, 0.15, 0.3, 0.6, 1, 1.2].map(matchPercent)).toEqual([5, 5, 30, 45, 62, 78, 93, 100, 100])
    expect(matchPercent(0.45)).toBe(86)
  })
})
