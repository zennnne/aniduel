// Expectation, Gap, Taste beyond expectation and Best fit (#109), through the Taste Card's load function with a fake
// AniList, on hand-made lists where the answer is known.
import { describe, expect, it } from 'vitest'
import { loadTasteCard, type TasteCard } from './loadTasteCard.ts'

type Tag = string | { name: string; rank?: number; spoiler?: boolean; isAdult?: boolean; category?: string }

type Made = {
  /** The user's score out of 100. */
  score: number
  meanScore: number | null
  genres?: string[]
  tags?: Tag[]
  format?: string
  source?: string
  status?: string
  /** Ids of the titles this one is a sequel of. */
  sequelOf?: number[]
}

function entry(mediaId: number, made: Made) {
  return {
    mediaId,
    status: made.status ?? 'COMPLETED',
    score: made.score / 10,
    progress: 12,
    repeat: 0,
    media: {
      id: mediaId,
      title: { romaji: `Title ${mediaId}`, english: null, native: null },
      coverImage: { large: null, color: null },
      bannerImage: null,
      siteUrl: `https://anilist.co/anime/${mediaId}`,
      episodes: 12,
      duration: 24,
      relations: { edges: (made.sequelOf ?? []).map((id) => ({ relationType: 'PREQUEL', node: { id } })) },
      meanScore: made.meanScore,
      popularity: 1000,
      genres: made.genres ?? [],
      tags: (made.tags ?? []).map((tag) => {
        const t = typeof tag === 'string' ? { name: tag } : tag
        return {
          name: t.name,
          rank: t.rank ?? 80,
          category: t.category ?? 'Theme-Other',
          isAdult: t.isAdult ?? false,
          isMediaSpoiler: t.spoiler ?? false,
          isGeneralSpoiler: false,
        }
      }),
      format: made.format ?? 'TV',
      source: made.source ?? 'MANGA',
      staff: { edges: [] },
    },
  }
}

async function cardOf(entries: unknown[]): Promise<TasteCard> {
  const responses = [
    { data: { MediaListCollection: { hasNextChunk: false, lists: [{ entries }] } } },
    { data: { User: { name: 'Zen', avatar: { large: null }, favourites: { anime: { pageInfo: { hasNextPage: false }, nodes: [] } } } } },
  ]
  const fetch = (async () => new Response(JSON.stringify(responses.shift()), { status: 200 })) as typeof globalThis.fetch
  const loaded = await loadTasteCard({ fetch, token: null }, 'zen')
  if (!loaded.ok) throw new Error(`expected a card, got ${loaded.failure.kind}`)
  return loaded.result
}

/** AniList's mean score for title i, spread over 60-85 and unrelated to the groups below. */
const meanOf = (i: number) => 60 + ((i * 7) % 26)
/** A little steady noise around the line, -5 to +5, so no group's Gap is exact. */
const noiseOf = (i: number) => ((i * 37) % 11) - 5

type Plan = { count: number; offset: number; extra?: Partial<Made> }

/**
 * A list on the line score = shift + 0.6 × AniList's score, plus noise: 40 neutral titles (or `neutralCount`), then each planned group's
 * titles with its offset (its taste) and what it adds (tags, format...). Ids from 1, one Franchise each.
 */
function list(shift: number, groups: Plan[] = [], neutral: Partial<Made> = {}, neutralCount = 40) {
  const made: Made[] = []
  const add = (offset: number, extra: Partial<Made>) => {
    const i = made.length + 1
    const meanScore = meanOf(i)
    made.push({ score: Math.round(shift + 0.6 * meanScore + offset + noiseOf(i)), meanScore, ...extra })
  }
  for (let n = 0; n < neutralCount; n++) add(0, neutral)
  for (const group of groups) for (let n = 0; n < group.count; n++) add(group.offset, group.extra ?? {})
  return made.map((m, i) => entry(i + 1, m))
}

const above = (card: TasteCard) => card.taste?.above.map((chip) => chip.name) ?? []
const below = (card: TasteCard) => card.taste?.below.map((chip) => chip.name) ?? []

describe('Expectation and Gap', () => {
  const taste: Plan[] = [
    { count: 12, offset: 15, extra: { tags: ['Iyashikei'] } },
    { count: 12, offset: -15, extra: { tags: ['Gore'] } },
  ]

  it('gives a strict and a generous list with the same taste the same Gaps and the same chips', async () => {
    const strict = await cardOf(list(0, taste))
    const generous = await cardOf(list(25, taste))
    const gaps = (card: TasteCard) => card.expectation?.titles.map((t) => Math.round(t.gap * 1000) / 1000)
    expect(gaps(strict)).toEqual(gaps(generous))
    expect(strict.expectation?.intercept).toBeCloseTo((generous.expectation?.intercept ?? 0) - 25)
    expect(above(strict)).toEqual(['Iyashikei'])
    expect(below(strict)).toEqual(['Gore'])
    expect([above(generous), below(generous)]).toEqual([['Iyashikei'], ['Gore']])
  })

  it('leaves out unscored, unwatched and AniList-unscored titles', async () => {
    const extra = [
      entry(900, { score: 0, meanScore: 80, tags: ['Iyashikei'] }),
      entry(901, { score: 100, meanScore: 60, tags: ['Iyashikei'], status: 'PLANNING' }),
      entry(902, { score: 100, meanScore: null, tags: ['Iyashikei'] }),
    ]
    const card = await cardOf([...list(0, taste), ...extra])
    expect(card.expectation?.titles.some((t) => t.title.mediaId >= 900)).toBe(false)
    expect(card.expectation?.titles).toHaveLength(64)
  })

  it('weighs a long Franchise as one', async () => {
    // Ten seasons of one show the user loves, all tagged Mecha: one Franchise, under the floor of 8.
    const seasons = Array.from({ length: 10 }, (_, n) =>
      entry(500 + n, { score: 95, meanScore: 70, tags: ['Mecha'], sequelOf: n ? [500 + n - 1] : [] }),
    )
    const card = await cardOf([...list(0), ...seasons])
    const season = card.expectation?.titles.find((t) => t.title.mediaId === 505)
    expect(season?.weight).toBeCloseTo(0.1)
    expect(card.expectation?.franchises).toBe(41)
    expect(above(card)).not.toContain('Mecha')
  })

  it('has no Expectation, and so no Gap-based boxes, when the scores take fewer than three values', async () => {
    const flat = Array.from({ length: 30 }, (_, i) => entry(i + 1, { score: i % 2 ? 100 : 90, meanScore: meanOf(i), tags: ['Iyashikei'] }))
    const card = await cardOf(flat)
    expect(card).toMatchObject({ expectation: null, taste: null, bestFit: null })
  })
})

describe('Taste beyond expectation', () => {
  it('shows genres and tags above and below Expectation', async () => {
    const card = await cardOf(list(0, [
      { count: 10, offset: 15, extra: { genres: ['Comedy'] } },
      { count: 10, offset: -15, extra: { tags: ['Gore'] } },
    ]))
    expect(card.taste?.above).toEqual([expect.objectContaining({ kind: 'genre', name: 'Comedy', franchises: 10 })])
    expect(card.taste?.below).toEqual([expect.objectContaining({ kind: 'tag', name: 'Gore', franchises: 10 })])
  })

  it('ranks the chips that pass by mean Gap, at most three a side', async () => {
    const card = await cardOf(list(0, [
      { count: 20, offset: 10, extra: { tags: ['Animals'] } },
      { count: 10, offset: 22, extra: { tags: ['Denpa'] } },
      { count: 10, offset: 16, extra: { tags: ['Yuri'] } },
      { count: 10, offset: 13, extra: { tags: ['Food'] } },
    ], {}, 150))
    expect(above(card)).toEqual(['Denpa', 'Yuri', 'Food'])
  })

  it('puts a narrow tag far above before a broad one that is clearer but less far above', async () => {
    const card = await cardOf(list(0, [
      { count: 80, offset: 10, extra: { tags: ['Slice of Life'] } },
      { count: 10, offset: 18, extra: { tags: ['Denpa'] } },
    ], {}, 200))
    const [narrow, broad] = card.taste?.above ?? []
    expect([narrow?.name, broad?.name]).toEqual(['Denpa', 'Slice of Life'])
    expect(broad.z).toBeGreaterThan(narrow.z)
  })

  it('skips a tag under rank 60, a spoiler tag and a blocked tag', async () => {
    const card = await cardOf(list(0, [
      {
        count: 12,
        offset: 18,
        extra: {
          tags: [
            { name: 'Low Rank', rank: 59 },
            { name: 'Twist Ending', spoiler: true },
            'Female Protagonist',
            'Advertisement',
            { name: 'Adult Thing', isAdult: true },
            { name: 'Ecchi Thing', category: 'Sexual Content' },
            'Iyashikei',
          ],
          genres: ['Hentai'],
        },
      },
    ]))
    expect(above(card)).toEqual(['Iyashikei'])
  })

  it('keeps an always-below tag off the below side only', async () => {
    const low = await cardOf(list(0, [{ count: 12, offset: -18, extra: { tags: ['Magic'] } }]))
    expect(below(low)).toEqual([])
    const high = await cardOf(list(0, [{ count: 12, offset: 18, extra: { tags: ['Magic'] } }]))
    expect(above(high)).toEqual(['Magic'])
  })

  it('shows no group on fewer than 8 Franchises, or within chance', async () => {
    const card = await cardOf(list(0, [
      { count: 7, offset: 25, extra: { tags: ['Rare'] } },
      { count: 12, offset: 1, extra: { tags: ['Plain'] } },
      { count: 12, offset: 18, extra: { tags: ['Iyashikei'] } },
    ]))
    expect(above(card)).toEqual(['Iyashikei'])
    expect(below(card)).toEqual([])
  })

  it('is left off when nothing stands out', async () => {
    const card = await cardOf(list(0, [{ count: 12, offset: 0, extra: { tags: ['Plain'] } }], { tags: ['Everywhere'] }))
    expect(card.taste).toBeNull()
  })
})

describe('Best fit', () => {
  it('names the format that clearly suits the user', async () => {
    const card = await cardOf(list(0, [{ count: 12, offset: 18, extra: { format: 'MOVIE' } }]))
    expect(card.bestFit).toMatchObject({ words: 'Movies', groups: [{ kind: 'format', value: 'MOVIE' }] })
  })

  it('names the best two, the second in lower case', async () => {
    const card = await cardOf(list(0, [
      { count: 12, offset: 18, extra: { format: 'MOVIE', source: 'MANGA' } },
      { count: 20, offset: 18, extra: { source: 'ORIGINAL' } },
    ]))
    expect(card.bestFit?.words).toBe('Originals & movies')
  })

  it('doesn’t count Specials, music videos or commercials', async () => {
    const card = await cardOf(list(0, [
      { count: 6, offset: 20, extra: { format: 'SPECIAL', source: 'ORIGINAL' } },
      { count: 6, offset: 20, extra: { format: 'MUSIC', source: 'ORIGINAL' } },
    ]))
    expect(card.bestFit).toBeNull()
  })

  it('has no skips side', async () => {
    const card = await cardOf(list(0, [{ count: 12, offset: -18, extra: { format: 'OVA' } }]))
    expect(card.bestFit?.groups.some((group) => group.value === 'OVA' || group.z < 0)).not.toBe(true)
  })

  it('is left off when nothing stands out', async () => {
    const card = await cardOf(list(0, [{ count: 12, offset: 0, extra: { format: 'MOVIE', source: 'ORIGINAL' } }]))
    expect(card.bestFit).toBeNull()
  })
})
