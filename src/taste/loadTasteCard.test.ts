import { describe, expect, it } from 'vitest'
import { loadTasteCard, type TasteCard, type TasteCardLoad } from './loadTasteCard.ts'
import { MIN_COUNTED } from './numbers.ts'

type Call = { init: RequestInit; body: { query: string; variables: Record<string, unknown> } }
type Canned = { status?: number; json: unknown }

// A fake `fetch` that records every request and answers from a queue of responses.
function fakeFetch(...responses: Canned[]) {
  const calls: Call[] = []
  const fetch = async (_url: string | URL | Request, init?: RequestInit) => {
    calls.push({ init: init ?? {}, body: JSON.parse(String(init?.body)) })
    const next = responses.shift()
    if (!next) throw new Error('unexpected request')
    return new Response(JSON.stringify(next.json), { status: next.status ?? 200, headers: { 'Content-Type': 'application/json' } })
  }
  return { fetch: fetch as typeof globalThis.fetch, calls }
}

type EntryOptions = { status?: string; repeat?: number; meanScore?: number | null }

// One entry the way AniList's MediaListCollection returns it with Taste Card's fields; `score` on the 10-point scale.
function entry(mediaId: number, score: number, options: EntryOptions = {}) {
  return {
    mediaId,
    status: options.status ?? 'COMPLETED',
    score,
    progress: 12,
    repeat: options.repeat ?? 0,
    media: {
      id: mediaId,
      title: { romaji: `Title ${mediaId}`, english: null, native: null },
      coverImage: { large: `https://img/${mediaId}.jpg`, color: '#e4a15d' },
      bannerImage: null,
      siteUrl: `https://anilist.co/anime/${mediaId}`,
      episodes: 12,
      duration: 24,
      meanScore: options.meanScore === undefined ? 70 : options.meanScore,
      popularity: 1000,
      genres: ['Drama'],
      tags: [{ name: 'Iyashikei', rank: 80, category: 'Theme-Slice of Life', isAdult: false, isMediaSpoiler: false, isGeneralSpoiler: false }],
      format: 'TV',
      source: 'MANGA',
      staff: { edges: [] },
    },
  }
}

function listChunk(hasNextChunk: boolean, entries: unknown[]): Canned {
  return { json: { data: { MediaListCollection: { hasNextChunk, lists: [{ entries }] } } } }
}

const AVATAR = 'https://s4.anilist.co/file/anilistcdn/user/avatar/large/zen.png'

function favouritesPage(hasNextPage: boolean, ids: number[], name = 'Zen'): Canned {
  const anime = { pageInfo: { hasNextPage }, nodes: ids.map((id) => ({ id })) }
  return { json: { data: { User: { name, avatar: { large: AVATAR }, favourites: { anime } } } } }
}

/** Twenty scored titles, ids 1 to 20, scores 5.0 to 6.9 so none outranks a title a test adds. */
const enough = () => Array.from({ length: 20 }, (_, i) => entry(i + 1, 5 + i / 10))

function card(loaded: TasteCardLoad): TasteCard {
  if (!loaded.ok) throw new Error(`expected a card, got ${loaded.failure.kind}`)
  return loaded.result
}

async function load(entries: unknown[], favourites: number[] = []): Promise<TasteCard> {
  const { fetch } = fakeFetch(listChunk(false, entries), favouritesPage(false, favourites))
  return card(await loadTasteCard({ fetch, token: null }, 'zen'))
}

const top3Ids = (result: TasteCard) => result.top3.map((title) => title.mediaId)

describe('loadTasteCard: the header', () => {
  it('gives the user’s name as AniList writes it and their avatar', async () => {
    const result = await load(enough())
    expect(result).toMatchObject({ userName: 'Zen', avatar: AVATAR })
  })
})

describe('loadTasteCard: the Top 3', () => {
  it('is the user’s favourites, in their order', async () => {
    expect(top3Ids(await load(enough(), [7, 3, 12, 4]))).toEqual([7, 3, 12])
  })

  it('fills up from the highest scores after the favourites', async () => {
    const list = [...enough(), entry(50, 9), entry(51, 8.5)]
    expect(top3Ids(await load(list, [7]))).toEqual([7, 50, 51])
  })

  it('breaks a tie in score by more rewatches', async () => {
    const list = [...enough(), entry(50, 9), entry(51, 9, { repeat: 2 }), entry(52, 9, { repeat: 1 })]
    expect(top3Ids(await load(list))).toEqual([51, 52, 50])
  })

  it('skips a favourite still on Planning, or not on the list', async () => {
    const list = [...enough(), entry(50, 0, { status: 'PLANNING' }), entry(51, 9)]
    expect(top3Ids(await load(list, [50, 999, 4]))).toEqual([4, 51, 20])
  })

  it('takes an unscored favourite but no unscored title to fill up', async () => {
    const list = [...enough(), entry(50, 0), entry(51, 0, { repeat: 5 })]
    expect(top3Ids(await load(list, [50]))).toEqual([50, 20, 19])
  })
})

describe('loadTasteCard: the counted titles', () => {
  it('counts watched titles with the user’s score and AniList’s', async () => {
    const list = [...enough(), entry(50, 8, { meanScore: null }), entry(51, 8, { status: 'PLANNING' }), entry(52, 0), entry(53, 7, { status: 'DROPPED' })]
    const result = await load(list)
    expect(result.counted.map((title) => title.mediaId)).toEqual([...enough().map((e) => e.mediaId), 53])
    expect(result.scoredCount).toBe(22) // the title AniList hasn't scored is still one the user scored
  })

  it(`needs at least ${MIN_COUNTED}`, async () => {
    const short = enough().slice(1)
    const { fetch } = fakeFetch(listChunk(false, [...short, entry(50, 8, { meanScore: null })]), favouritesPage(false, []))
    expect(await loadTasteCard({ fetch, token: null }, 'zen')).toEqual({ ok: false, failure: { kind: 'too-few-scored', scored: MIN_COUNTED - 1 } })
    expect((await load(enough())).counted).toHaveLength(MIN_COUNTED)
  })
})

describe('loadTasteCard: reading AniList', () => {
  it('follows list chunks and favourites pages to the end', async () => {
    const list = enough()
    const { fetch, calls } = fakeFetch(
      listChunk(true, list.slice(0, 10)),
      listChunk(false, list.slice(10)),
      favouritesPage(true, [3]),
      favouritesPage(false, [5]),
    )
    const result = card(await loadTasteCard({ fetch, token: null }, 'zen'))
    expect(result.counted).toHaveLength(20)
    expect(top3Ids(result)).toEqual([3, 5, 20])
    expect(calls).toHaveLength(4)
  })

  it('asks for what the insights read: AniList’s score, popularity, genres, tags, format, source and staff', async () => {
    const { fetch, calls } = fakeFetch(listChunk(false, enough()), favouritesPage(false, []))
    await loadTasteCard({ fetch, token: null }, 'zen')
    for (const field of ['meanScore', 'popularity', 'genres', 'tags { name rank category isAdult', 'format', 'source', 'staff(']) {
      expect(calls[0].body.query).toContain(field)
    }
    expect(calls[1].body.query).toContain('avatar')
  })

  it('reports how many titles it has read, then that it is on to the favourites', async () => {
    const progress: unknown[] = []
    const { fetch } = fakeFetch(listChunk(false, enough()), favouritesPage(false, []))
    await loadTasteCard({ fetch, token: null }, 'zen', (p) => progress.push(p))
    expect(progress).toEqual([
      { step: 'list', titles: 20 },
      { step: 'favourites', titles: 20 },
    ])
  })
})

describe('loadTasteCard: when it cannot make a card', () => {
  async function failure(...responses: Canned[]) {
    const { fetch } = fakeFetch(...responses)
    const loaded = await loadTasteCard({ fetch, token: null }, 'zen')
    if (loaded.ok) throw new Error('expected a failure')
    return loaded.failure
  }

  it('says when there is no such AniList user', async () => {
    const notFound = { status: 404, json: { data: { MediaListCollection: null }, errors: [{ message: 'User not found', status: 404 }] } }
    expect(await failure(notFound)).toEqual({ kind: 'no-such-user' })
  })

  it('says when the list is private', async () => {
    const privateUser = { status: 401, json: { data: { MediaListCollection: null }, errors: [{ message: 'Private User', status: 401 }] } }
    expect(await failure(privateUser)).toEqual({ kind: 'private-list' })
  })

  it('says when AniList is rate-limiting', async () => {
    expect(await failure({ status: 429, json: { errors: [{ message: 'Too Many Requests.', status: 429 }] } })).toMatchObject({ kind: 'rate-limited' })
  })

  it('says when AniList is unreachable', async () => {
    const fetch = (async () => {
      throw new TypeError('Failed to fetch')
    }) as typeof globalThis.fetch
    expect(await loadTasteCard({ fetch, token: null }, 'zen')).toEqual({ ok: false, failure: { kind: 'unreachable' } })
  })

  it('passes on any other AniList error', async () => {
    const broken = { status: 500, json: { data: null, errors: [{ message: 'Internal Server Error', status: 500 }] } }
    expect(await failure(broken)).toEqual({ kind: 'api', message: 'Internal Server Error' })
  })
})

describe('loadTasteCard: a token AniList refuses', () => {
  const refused = { status: 400, json: { data: null, errors: [{ message: 'Invalid token', status: 400 }] } }

  it('loads the list again without the token', async () => {
    const { fetch, calls } = fakeFetch(refused, listChunk(false, enough()), favouritesPage(false, [2]))
    const result = card(await loadTasteCard({ fetch, token: 'old' }, 'zen'))
    expect(top3Ids(result)).toEqual([2, 20, 19])
    expect(new Headers(calls[0].init.headers).get('Authorization')).toBe('Bearer old')
    expect(calls.slice(1).every((c) => !new Headers(c.init.headers).has('Authorization'))).toBe(true)
  })

  it('says the list is private when it can’t be read without the token either', async () => {
    const privateUser = { status: 401, json: { data: { MediaListCollection: null }, errors: [{ message: 'Private User', status: 401 }] } }
    const { fetch } = fakeFetch(refused, privateUser)
    expect(await loadTasteCard({ fetch, token: 'old' }, 'zen')).toEqual({ ok: false, failure: { kind: 'private-list' } })
  })
})
